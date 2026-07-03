import { Request, Response } from 'express';
import Review from '../models/Review';
import Product from '../models/Product';
import { validateAndScoreReview, generateProsAndCons } from '../ai/reviewAnalyzer';

export const createReview = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id: productId } = req.params;
    const { comment } = req.body;
    const userId = (req as any).user.id;

    if (!comment) {
      res.status(400).json({ message: 'Comment is required' });
      return;
    }

    // Check if product exists
    const product = await Product.findById(productId);
    if (!product) {
      res.status(404).json({ message: 'Product not found' });
      return;
    }

    // AI Validation and Scoring
    const aiResult = await validateAndScoreReview(comment);

    if (!aiResult.approved) {
      res.status(400).json({ 
        message: 'Review rejected by AI moderator', 
        reason: aiResult.reason 
      });
      return;
    }

    // Save approved review
    const newReview = new Review({
      productId,
      userId,
      comment,
      translatedComment: aiResult.translatedComment,
      sentimentScore: aiResult.score,
      isApprovedByAI: true
    });

    await newReview.save();

    // Recalculate average star rating
    const allReviews = await Review.find({ productId, isApprovedByAI: true });
    let totalScore = 0;
    allReviews.forEach(r => { totalScore += r.sentimentScore; });
    const avgScore = allReviews.length > 0 ? totalScore / allReviews.length : 0;
    
    // Scale 0-1 score to 1-5 stars
    const starRating = Math.max(1, Math.round(avgScore * 5 * 10) / 10);
    
    product.averageStarRating = starRating;
    await product.save();

    // Trigger background generation of Pros & Cons
    generateProsAndCons(allReviews.map(r => r.comment)).then(async (prosCons) => {
        if (prosCons.pros.length > 0 || prosCons.cons.length > 0) {
            product.pros = prosCons.pros;
            product.cons = prosCons.cons;
            await product.save();
            console.log(`Updated Pros and Cons for product ${product._id}`);
        }
    });

    res.status(201).json({ 
        message: 'Review submitted successfully', 
        review: newReview,
        newAverageStarRating: starRating
    });
  } catch (error) {
    console.error('Error creating review:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getReviews = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id: productId } = req.params;
    
    const reviews = await Review.find({ productId, isApprovedByAI: true })
      .populate('userId', 'name')
      .sort({ createdAt: -1 });

    res.status(200).json(reviews);
  } catch (error) {
    console.error('Error fetching reviews:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const translateReview = async (req: Request, res: Response): Promise<void> => {
    try {
        const { reviewId } = req.params;
        const review = await Review.findById(reviewId);
        if (!review) {
            res.status(404).json({ message: 'Review not found' });
            return;
        }

        if (review.translatedComment) {
            res.status(200).json({ translatedComment: review.translatedComment });
            return;
        }

        const { translateReviewText } = await import('../ai/reviewAnalyzer');
        const translated = await translateReviewText(review.comment);
        
        if (translated && translated !== review.comment) {
            review.translatedComment = translated;
            await review.save();
        }

        res.status(200).json({ translatedComment: translated });
    } catch (error) {
        console.error('Error translating review:', error);
        res.status(500).json({ message: 'Server error' });
    }
};
