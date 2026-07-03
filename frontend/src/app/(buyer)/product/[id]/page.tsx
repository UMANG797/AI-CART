"use client";

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Star, Truck, ShieldCheck, ArrowLeft, Loader2, Sparkles, ChevronLeft, CheckCircle2, XCircle, MessageSquare, BrainCircuit, ShoppingCart } from 'lucide-react';
import { useCartStore } from '@/store/cartStore';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

interface Product {
  _id: string;
  sellerId: string;
  title: string;
  description: string;
  basePrice: number;
  discountPercentage: number;
  finalPrice: number;
  stock: number;
  images: string[];
  specs?: Record<string, string>;
  aiExtractedFeatures?: Record<string, string>;
  averageStarRating?: number;
  pros?: string[];
  cons?: string[];
}

interface Review {
  _id: string;
  userId: { _id: string, name: string };
  comment: string;
  translatedComment?: string;
  sentimentScore: number;
  createdAt: string;
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [activeImage, setActiveImage] = useState('');
  const [quantity, setQuantity] = useState(1);
  const addItem = useCartStore(state => state.addItem);

  // Review states
  const [reviews, setReviews] = useState<Review[]>([]);
  const [showReviews, setShowReviews] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  const fetchProduct = async () => {
    try {
      const response = await fetch(`http://localhost:5000/api/products/${id}`);
      if (!response.ok) throw new Error('Product not found');
      const data = await response.json();
      setProduct(data);
      setActiveImage(data.images[0] || 'https://via.placeholder.com/500');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const [recommendations, setRecommendations] = useState<Product[]>([]);

  const fetchRecommendations = async () => {
    try {
      const res = await fetch(`http://localhost:5000/api/products/${id}/recommendations`);
      if (res.ok) {
        const data = await res.json();
        setRecommendations(data);
      }
    } catch (err) {
      console.error("Failed to fetch recommendations", err);
    }
  };

  const fetchReviews = async () => {
      try {
          const res = await fetch(`http://localhost:5000/api/products/${id}/reviews`);
          if (res.ok) {
              const data = await res.json();
              setReviews(data);
          }
      } catch (err) {
          console.error("Failed to fetch reviews", err);
      }
  };

  useEffect(() => {
    if (id) {
      fetchProduct();
      fetchReviews();
      fetchRecommendations();
    }
  }, [id]);

  const handleAddToCart = () => {
    if (!product) return;
    addItem({
      productId: product._id,
      sellerId: product.sellerId,
      title: product.title,
      price: product.finalPrice,
      quantity,
      image: product.images[0] || 'https://via.placeholder.com/500',
    });
  };

  const handlePostReview = async (e: React.FormEvent) => {
      e.preventDefault();
      const token = localStorage.getItem('token');
      if (!token) {
          alert('You must be logged in to post a review');
          router.push('/login');
          return;
      }
      if (!newComment.trim()) return;

      setIsSubmittingReview(true);
      try {
          const res = await fetch(`http://localhost:5000/api/products/${id}/reviews`, {
              method: 'POST',
              headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({ comment: newComment })
          });
          const data = await res.json();
          if (!res.ok) {
              alert(data.reason || data.message || 'Failed to post review');
          } else {
              setNewComment('');
              fetchReviews();
              fetchProduct(); // Refresh product for updated star rating and potentially pros/cons
              alert('Review posted successfully and approved by AI!');
          }
      } catch (err) {
          console.error(err);
          alert('Error posting review');
      } finally {
          setIsSubmittingReview(false);
      }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center relative z-10 bg-[#f1f3f6]">
        <Loader2 className="w-16 h-16 animate-spin text-primary mb-6" />
        <h2 className="text-2xl font-bold text-foreground">Loading...</h2>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container mx-auto px-4 py-32 flex flex-col items-center relative z-10 bg-[#f1f3f6]">
        <h2 className="text-4xl font-extrabold mb-4 text-foreground">Oops!</h2>
        <p className="text-xl text-muted-foreground mb-8">{error || 'Product not found'}</p>
        <Link href="/home">
          <Button size="lg" className="rounded-sm bg-primary text-white hover:bg-primary/90"><ArrowLeft className="w-4 h-4 mr-2"/> Back to Marketplace</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 relative z-10">
      <Link href="/home" className="inline-block mb-6 group">
        <Button variant="ghost" className="text-muted-foreground hover:text-primary transition-all">
          <ChevronLeft className="mr-1 h-5 w-5" /> 
          <span className="text-sm font-medium">Back</span>
        </Button>
      </Link>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 bg-white p-6 rounded-sm shadow-sm">
        {/* Left: Images */}
        <div className="flex flex-col-reverse md:flex-row gap-4 h-[500px]">
          <div className="flex md:flex-col gap-2 overflow-x-auto md:overflow-y-auto w-full md:w-24 shrink-0 no-scrollbar py-1">
            {product.images.map((img, idx) => (
              <button 
                key={idx} 
                onClick={() => setActiveImage(img)}
                className={`relative w-20 h-20 rounded-sm overflow-hidden border-2 transition-all shrink-0 ${activeImage === img ? 'border-primary' : 'border-border hover:border-primary/50'}`}
              >
                <img src={img} alt={`Thumbnail ${idx}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
          <div className="relative flex-1 rounded-sm overflow-hidden flex items-center justify-center p-4 border border-border">
            <AnimatePresence mode="wait">
              <motion.img 
                key={activeImage}
                src={activeImage} 
                alt={product.title}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="w-full h-full object-contain"
              />
            </AnimatePresence>
            
            {/* Discount Badge on Image */}
            {product.discountPercentage > 0 && (
              <div className="absolute top-4 left-4 bg-[#388e3c] text-white font-bold px-3 py-1 text-sm rounded-sm z-20">
                {product.discountPercentage}% OFF
              </div>
            )}
          </div>
        </div>

        {/* Right: Details */}
        <div className="flex flex-col">
          <div>
            <h1 className="text-2xl font-normal text-foreground mb-2 leading-snug">{product.title}</h1>
            
            <div className="flex items-center space-x-4 mb-4">
              <div className="flex items-center space-x-1 bg-[#388e3c] text-white px-2 py-0.5 rounded-sm">
                <span className="text-sm font-bold">{product.averageStarRating || 5.0}</span>
                <Star className="w-3 h-3 fill-current" />
              </div>
            </div>
          </div>
          
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="mb-8 p-6 glass rounded-3xl"
          >
            <div className="flex flex-wrap items-end gap-3 mb-2">
              <span className="text-3xl font-bold text-foreground">${product.finalPrice.toFixed(2)}</span>
              {product.discountPercentage > 0 && (
                <span className="text-xl font-medium text-muted-foreground line-through mb-1">${product.basePrice.toFixed(2)}</span>
              )}
            </div>
            <p className="text-sm text-[#388e3c] font-medium">Inclusive of all taxes</p>
          </motion.div>

          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-foreground mb-8 leading-relaxed text-base whitespace-pre-wrap mt-6"
          >
            {product.description}
          </motion.p>

          {/* AI Extracted Features Section */}
          <AnimatePresence>
            {product.aiExtractedFeatures && Object.keys(product.aiExtractedFeatures).length > 0 && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                transition={{ delay: 0.5 }}
                className="mb-8"
              >
                <div className="bg-[#f1f3f6] rounded-sm p-4 border border-border">
                  <h3 className="text-sm font-bold text-foreground flex items-center mb-4 uppercase tracking-widest">
                    <Sparkles className="w-4 h-4 mr-2 text-primary" /> Key Features
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(product.aiExtractedFeatures).map(([key, value], idx) => (
                      <Badge key={key} variant="secondary" className="px-3 py-1.5 text-xs bg-white border border-border text-foreground hover:bg-muted shadow-sm">
                        <span className="text-muted-foreground uppercase font-bold tracking-wider mr-2">{key}</span> 
                        <span className="font-semibold capitalize">{value}</span>
                      </Badge>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* AI Pros & Cons Section */}
          <AnimatePresence>
            {product.pros && product.cons && (product.pros.length > 0 || product.cons.length > 0) && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                transition={{ delay: 0.55 }}
                className="mb-10 grid grid-cols-1 md:grid-cols-2 gap-4"
              >
                  <div className="bg-green-50 rounded-sm p-4 border border-green-200">
                      <h3 className="text-sm font-bold text-green-700 flex items-center mb-3 uppercase tracking-wider">
                          <CheckCircle2 className="w-4 h-4 mr-2" /> Pros
                      </h3>
                      <ul className="space-y-2">
                          {product.pros.map((pro, i) => (
                              <li key={i} className="text-sm flex items-start gap-2 text-foreground">
                                  <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                                  <span>{pro}</span>
                              </li>
                          ))}
                      </ul>
                  </div>
                  <div className="bg-red-50 rounded-sm p-4 border border-red-200">
                      <h3 className="text-sm font-bold text-red-700 flex items-center mb-3 uppercase tracking-wider">
                          <XCircle className="w-4 h-4 mr-2" /> Cons
                      </h3>
                      <ul className="space-y-2">
                          {product.cons.map((con, i) => (
                              <li key={i} className="text-sm flex items-start gap-2 text-foreground">
                                  <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                                  <span>{con}</span>
                              </li>
                          ))}
                      </ul>
                  </div>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
          >
            <div className="flex items-center gap-6 mb-8 mt-2">
              <div className="flex items-center border border-border rounded-sm overflow-hidden h-10">
                <button 
                  className="w-10 h-full flex items-center justify-center text-xl bg-white hover:bg-muted text-foreground transition-colors"
                  onClick={() => setQuantity(q => Math.max(1, q - 1))}
                >-</button>
                <div className="w-12 h-full flex items-center justify-center font-bold text-base border-x border-border bg-white">{quantity}</div>
                <button 
                  className="w-10 h-full flex items-center justify-center text-xl bg-white hover:bg-muted text-foreground transition-colors"
                  onClick={() => setQuantity(q => Math.min(product.stock, q + 1))}
                >+</button>
              </div>
              <div className="flex flex-col">
                <span className={`text-sm font-bold ${product.stock > 0 ? 'text-[#388e3c]' : 'text-destructive'}`}>
                  {product.stock > 0 ? 'In Stock' : 'Out of Stock'}
                </span>
                <span className="text-xs text-muted-foreground">Only {product.stock} items remaining</span>
              </div>
            </div>

            <div className="flex gap-4 mb-6">
              <Button 
                size="lg" 
                className="flex-1 text-base h-14 rounded-sm bg-secondary hover:bg-secondary/90 text-white font-bold uppercase shadow-sm" 
                onClick={handleAddToCart} 
                disabled={product.stock === 0}
              >
                <ShoppingCart className="w-5 h-5 mr-2" />
                {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
              </Button>
              <Button 
                size="lg" 
                className="flex-1 text-base h-14 rounded-sm bg-accent hover:bg-accent/90 text-white font-bold uppercase shadow-sm" 
                disabled={product.stock === 0}
              >
                Buy Now
              </Button>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Reviews Section */}
      <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-12 bg-white rounded-sm border border-border p-6 lg:p-10 shadow-sm"
      >
          <div className="flex items-center justify-between mb-8 border-b border-border pb-4">
              <h2 className="text-2xl font-bold flex items-center">
                  Community Reviews
              </h2>
              <Button variant="outline" className="rounded-sm" onClick={() => setShowReviews(!showReviews)}>
                  {showReviews ? 'Hide Comments' : 'Read Comments'}
              </Button>
          </div>

          {/* Leave a review */}
          <form onSubmit={handlePostReview} className="mb-10 p-6 bg-[#f1f3f6] rounded-sm border border-border">
              <h4 className="text-base font-bold mb-4 flex items-center">
                  Leave a Review
              </h4>
              <div className="flex gap-4">
                  <Input 
                      placeholder="Share your thoughts about this product..."
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      disabled={isSubmittingReview}
                      className="h-12 bg-white border-border focus-visible:ring-primary text-sm shadow-sm"
                  />
                  <Button type="submit" disabled={isSubmittingReview || !newComment.trim()} className="h-12 px-8 bg-primary hover:bg-primary/90 text-white font-semibold rounded-sm">
                      {isSubmittingReview ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Post Review'}
                  </Button>
              </div>
          </form>

          {/* Comments List */}
          <AnimatePresence>
              {showReviews && (
                  <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="space-y-4 overflow-hidden"
                  >
                      {reviews.length === 0 ? (
                          <p className="text-muted-foreground italic text-center py-8">No reviews yet. Be the first to share your experience!</p>
                      ) : (
                          reviews.map(review => {
                              // Convert 0-1 sentiment to 1-5 stars
                              const starScore = Math.max(1, Math.round(review.sentimentScore * 5));
                              return (
                                  <div key={review._id} className="p-5 bg-white rounded-sm border border-border hover:shadow-sm transition-shadow">
                                      <div className="flex items-center justify-between mb-4">
                                          <div className="flex items-center gap-3">
                                              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                                                  {review.userId?.name?.charAt(0) || 'U'}
                                              </div>
                                              <div>
                                                  <span className="block font-bold text-foreground">{review.userId?.name || 'Anonymous User'}</span>
                                                  <span className="text-xs text-muted-foreground">{new Date(review.createdAt).toLocaleDateString()}</span>
                                              </div>
                                          </div>
                                          <div className="flex text-[#388e3c]">
                                              {[...Array(5)].map((_, i) => (
                                                  <Star key={i} className={`w-4 h-4 ${i < starScore ? 'fill-current' : 'text-gray-300'}`} />
                                              ))}
                                          </div>
                                      </div>
                                      
                                      <ReviewCommentBox review={review} />
                                  </div>
                              );
                          })
                      )}
                  </motion.div>
              )}
          </AnimatePresence>
      </motion.div>

      {/* Recommendations Section */}
      {recommendations.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-12 mb-20"
        >
          <div className="flex items-center justify-between mb-6 border-b border-border pb-4">
            <h2 className="text-2xl font-bold">Similar Products</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {recommendations.map((rec) => (
              <Link href={`/product/${rec._id}`} key={rec._id}>
                <div className="bg-white rounded-sm overflow-hidden hover:shadow-md transition-shadow duration-300 h-full flex flex-col cursor-pointer border border-border group">
                  <div className="h-48 overflow-hidden relative p-4 flex items-center justify-center">
                    <img src={rec.images[0]} alt={rec.title} className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300" />
                  </div>
                  <div className="p-4 flex-1 flex flex-col border-t border-border">
                    <h3 className="font-medium text-sm mb-2 line-clamp-2 hover:text-primary transition-colors text-foreground">{rec.title}</h3>
                    <p className="font-bold text-lg mt-auto text-foreground">${rec.finalPrice.toFixed(2)}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}

function ReviewCommentBox({ review }: { review: Review }) {
    const [showTranslation, setShowTranslation] = useState(false);
    const [translatedText, setTranslatedText] = useState(review.translatedComment);
    const [isTranslating, setIsTranslating] = useState(false);
    const { id: productId } = useParams();

    const handleTranslate = async () => {
        if (showTranslation) {
            setShowTranslation(false);
            return;
        }

        if (translatedText) {
            setShowTranslation(true);
            return;
        }

        setIsTranslating(true);
        try {
            const res = await fetch(`http://localhost:5000/api/products/${productId}/reviews/${review._id}/translate`, {
                method: 'POST'
            });
            const data = await res.json();
            if (data.translatedComment) {
                setTranslatedText(data.translatedComment);
                setShowTranslation(true);
            }
        } catch (error) {
            console.error("Translation failed", error);
        } finally {
            setIsTranslating(false);
        }
    };

    return (
        <div>
            <p className="text-foreground/90 whitespace-pre-wrap">
                {showTranslation && translatedText ? translatedText : review.comment}
            </p>
            <button 
                onClick={handleTranslate}
                disabled={isTranslating}
                className="text-xs text-primary mt-2 hover:underline flex items-center gap-1"
            >
                {isTranslating ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                    <Sparkles className="w-3 h-3" />
                )}
                {showTranslation ? 'Show Original' : 'Translate to English (AI)'}
            </button>
        </div>
    );
}
