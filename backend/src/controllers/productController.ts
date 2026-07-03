import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product';
import { productGuardrailApp } from '../ai/productValidator';
import { uploadImageBuffer } from '../utils/cloudinary';
import { AuthenticatedRequest } from '../middleware/auth';
import { analyzeProductsForSearch } from '../ai/smartSearch';
import { extractFeaturesFromDescription } from '../ai/featureExtractor';

export const searchProducts = async (req: Request, res: Response) => {
  try {
    const { query } = req.body;
    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Search query is required' });
    }

    // Fetch all approved products
    const products = await Product.find({ isApprovedByAI: true });

    // Map to the shape expected by AI search
    const searchDtos = products.map(p => ({
      id: p._id.toString(),
      title: p.title,
      description: p.description,
      price: p.finalPrice,
    }));

    // Run AI analysis
    const categorization = await analyzeProductsForSearch(query, searchDtos);

    // Group products based on AI results
    const perfectMatches = products.filter(p => categorization.perfect.includes(p._id.toString()));
    const partialMatches = products.filter(p => categorization.partial.includes(p._id.toString()));
    const noneMatches = products.filter(p => categorization.none.includes(p._id.toString()));

    res.json({
      perfect: perfectMatches,
      partial: partialMatches,
      none: noneMatches,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getSellerProducts = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const sellerId = req.user?.id;
    if (!sellerId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const products = await Product.find({ sellerId: new mongoose.Types.ObjectId(sellerId) });
    res.json(products);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteProduct = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const sellerId = req.user?.id;
    const { id } = req.params;
    if (!sellerId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const product = await Product.findOneAndDelete({
      _id: new mongoose.Types.ObjectId(id),
      sellerId: new mongoose.Types.ObjectId(sellerId),
    });
    if (!product) {
      return res.status(404).json({ error: 'Product not found or not owned by seller' });
    }
    res.json({ message: 'Product successfully deleted' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getAllProducts = async (req: Request, res: Response) => {
  try {
    const products = await Product.find({ isApprovedByAI: true });
    res.json(products);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const createProduct = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const {
      sellerId,
      title,
      description,
      basePrice,
      discountPercentage,
      stock,
      colors,
      sizes,
      specs,
    } = req.body;

    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'At least one product image is required.' });
    }

    // Convert buffers to base64 for Ollama vision
    const imagesBase64 = files.map(f => f.buffer.toString('base64'));

    // 1. Run AI Guardrails (LangGraph)
    const verificationResult = await productGuardrailApp.invoke({
      title,
      description,
      imagesBase64,
    });

    if (!verificationResult.approved) {
      return res.status(400).json({
        approved: false,
        reason: verificationResult.reason,
      });
    }

    const finalSellerId = req.user?.id || sellerId;
    if (!finalSellerId) {
      return res.status(400).json({ error: 'Seller ID is required' });
    }

    // 2. Extract features using AI
    const aiExtractedFeatures = await extractFeaturesFromDescription(title, description);

    // 3. Upload images to Cloudinary since they are approved
    const uploadPromises = files.map(f => uploadImageBuffer(f.buffer));
    const imageUrls = await Promise.all(uploadPromises);

    // 4. Save Product
    const newProduct = new Product({
      sellerId: new mongoose.Types.ObjectId(finalSellerId),
      title,
      description,
      basePrice,
      discountPercentage,
      stock,
      colors,
      sizes,
      specs,
      images: imageUrls,
      isApprovedByAI: true,
      aiExtractedFeatures,
    });

    await newProduct.save();

    res.status(201).json({
      approved: true,
      message: 'Product successfully created and approved.',
      product: newProduct,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getProductById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(product);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateProduct = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const sellerId = req.user?.id;
    
    if (!sellerId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const existingProduct = await Product.findOne({ _id: id, sellerId });
    if (!existingProduct) {
      return res.status(404).json({ error: 'Product not found or unauthorized' });
    }

    const {
      title,
      description,
      basePrice,
      discountPercentage,
      stock,
      colors,
      sizes,
      specs,
      existingImages
    } = req.body;

    const files = req.files as Express.Multer.File[];
    const parsedExistingImages = existingImages ? JSON.parse(existingImages) : [];
    
    if (parsedExistingImages.length === 0 && (!files || files.length === 0)) {
        return res.status(400).json({ error: 'At least one product image is required.' });
    }

    // Convert new buffers to base64 for Ollama vision
    const newImagesBase64 = files ? files.map(f => f.buffer.toString('base64')) : [];
    
    // We ideally should send all images (old and new) to AI. 
    // For simplicity, we just send new ones if they exist, or just text if no new images.
    // If we wanted to fetch old images to base64, we'd need to download them from Cloudinary which is slow.
    // So we just validate the text + new images.

    const verificationResult = await productGuardrailApp.invoke({
      title,
      description,
      imagesBase64: newImagesBase64,
    });

    if (!verificationResult.approved) {
      return res.status(400).json({
        approved: false,
        reason: verificationResult.reason,
      });
    }

    const aiExtractedFeatures = await extractFeaturesFromDescription(title, description);

    let imageUrls = [...parsedExistingImages];
    if (files && files.length > 0) {
        const uploadPromises = files.map(f => uploadImageBuffer(f.buffer));
        const newImageUrls = await Promise.all(uploadPromises);
        imageUrls = [...imageUrls, ...newImageUrls];
    }

    existingProduct.title = title;
    existingProduct.description = description;
    existingProduct.basePrice = basePrice;
    existingProduct.discountPercentage = discountPercentage;
    existingProduct.stock = stock;
    existingProduct.colors = colors ? JSON.parse(colors) : [];
    existingProduct.sizes = sizes ? JSON.parse(sizes) : [];
    existingProduct.specs = specs ? JSON.parse(specs) : {};
    existingProduct.images = imageUrls;
    existingProduct.isApprovedByAI = true;
    existingProduct.aiExtractedFeatures = aiExtractedFeatures;
    
    // Force recalculate final price since it uses pre-validate hook
    existingProduct.markModified('basePrice');
    existingProduct.markModified('discountPercentage');

    await existingProduct.save();

    res.status(200).json({
      approved: true,
      message: 'Product successfully updated and verified.',
      product: existingProduct,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getProductRecommendations = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const currentProduct = await Product.findById(id);
        if (!currentProduct) {
            return res.status(404).json({ error: 'Product not found' });
        }

        // Basic Non-AI Recommendation Logic:
        // Match words in the title or similar aiExtractedFeatures (like category).
        const allProducts = await Product.find({ 
            _id: { $ne: currentProduct._id },
            isApprovedByAI: true 
        });

        // 1. If aiExtractedFeatures has 'category', find products with same category
        const category = currentProduct.aiExtractedFeatures?.get('category')?.toLowerCase();
        
        // 2. Extract significant words from title (more than 3 chars)
        const titleWords = currentProduct.title.toLowerCase().split(/\s+/).filter(w => w.length > 3);

        const scoredProducts = allProducts.map(product => {
            let score = 0;
            
            // Score by category match
            const pCategory = product.aiExtractedFeatures?.get('category')?.toLowerCase();
            if (category && pCategory && category === pCategory) {
                score += 10; 
            }

            // Score by title word overlap
            const pTitleLower = product.title.toLowerCase();
            titleWords.forEach(word => {
                if (pTitleLower.includes(word)) {
                    score += 5;
                }
            });

            return { product, score };
        });

        // Sort by score descending and take top 4
        const recommendations = scoredProducts
            .filter(item => item.score > 0)
            .sort((a, b) => b.score - a.score)
            .map(item => item.product)
            .slice(0, 4);

        // If no recommendations found via scoring, just return 4 random products (or latest) as fallback
        if (recommendations.length === 0) {
            const fallback = await Product.find({ 
                _id: { $ne: currentProduct._id },
                isApprovedByAI: true 
            }).limit(4);
            return res.json(fallback);
        }

        res.json(recommendations);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
};

import { ChatOllama } from '@langchain/ollama';
import { HumanMessage } from '@langchain/core/messages';

const ollamaModel = new ChatOllama({
  model: process.env.OLLAMA_MODEL || 'gemma4:e4b-ollama',
  baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
  temperature: 0.2, // slightly higher temperature for creative descriptions
});

export const analyzeProductImage = async (req: AuthenticatedRequest, res: Response) => {
    try {
        const files = req.files as Express.Multer.File[];
        if (!files || files.length === 0) {
            return res.status(400).json({ error: 'No image provided for analysis.' });
        }

        const imageBase64 = files[0].buffer.toString('base64');
        const prompt = `Analyze this product image and act as an expert e-commerce copywriter.
You need to generate a catchy Title and 3-5 descriptive bullet points (pros/features) about the product to help a seller write their listing.
Respond strictly in valid JSON format:
{
  "title": "A catchy short title for the product",
  "description": "• Point 1\\n• Point 2\\n• Point 3"
}`;

        const messageContent: any[] = [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } }
        ];

        const response = await ollamaModel.invoke([new HumanMessage({ content: messageContent })]);
        const responseText = response.content as string;

        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error("Could not parse JSON from model output");
        }

        const result = JSON.parse(jsonMatch[0]);
        res.json(result);
    } catch (error: any) {
        console.error('AI Image Analysis Error:', error);
        res.status(500).json({ error: error.message || 'Failed to analyze image' });
    }
};

