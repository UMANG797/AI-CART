"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Star,
  ShoppingCart,
  Search,
  Loader2,
  Sparkles,
  Zap,
  ArrowRight,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useCartStore } from "@/store/cartStore";
import { motion, AnimatePresence } from "framer-motion";

interface Product {
  _id: string;
  sellerId: string;
  title: string;
  description: string;
  basePrice: number;
  discountPercentage: number;
  finalPrice: number;
  images: string[];
  averageStarRating: number;
}

interface SearchResults {
  perfect: Product[];
  partial: Product[];
  none: Product[];
}

export default function DiscoveryPage() {
  const addItem = useCartStore((state) => state.addItem);

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Smart Search States
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResults | null>(
    null,
  );

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch("http://localhost:5000/api/products");
        if (!response.ok) throw new Error("Failed to fetch products");
        const data = await response.json();
        setProducts(data);
      } catch (error) {
        console.error("Failed to fetch products:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  const handleAddToCart = (product: Product, e: React.MouseEvent) => {
    e.preventDefault();
    addItem({
      productId: product._id,
      sellerId: product.sellerId,
      title: product.title,
      price: product.finalPrice,
      quantity: 1,
      image: product.images[0] || "https://via.placeholder.com/500",
    });
  };

  const handleSmartSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setSearchResults(null);
      return;
    }

    setIsSearching(true);
    setSearchResults(null);

    try {
      const response = await fetch(
        "http://localhost:5000/api/products/search",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: searchQuery }),
        },
      );
      if (!response.ok) throw new Error("Search failed");
      const data = await response.json();
      setSearchResults(data);
    } catch (error) {
      console.error("Search error:", error);
      setSearchResults(null);
    } finally {
      setIsSearching(false);
    }
  };

  const clearSearch = () => {
    setSearchQuery("");
    setSearchResults(null);
  };

  if (loading) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center">
        <Loader2 className="w-12 h-12 animate-spin text-primary mb-4" />
        <p className="text-lg font-medium gradient-text">
          Loading the future of shopping...
        </p>
      </div>
    );
  }

  const renderProductGrid = (items: Product[]) => {
    if (items.length === 0)
      return (
        <p className="text-muted-foreground italic mb-8 p-4 bg-white rounded-sm shadow-sm">
          No products found in this category.
        </p>
      );

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-12">
        {items.map((product, index) => (
          <div key={product._id}>
            <Link href={`/product/${product._id}`}>
              <Card className="bg-white border-0 shadow-sm hover:shadow-md transition-shadow duration-200 rounded-sm overflow-hidden h-full flex flex-col group cursor-pointer">
                <div className="relative aspect-square overflow-hidden bg-white p-4">
                  <img
                    src={product.images[0] || "https://via.placeholder.com/500"}
                    alt={product.title}
                    className="object-contain w-full h-full hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <CardHeader className="p-4 flex-1">
                  <h3 className="font-medium text-sm line-clamp-2 leading-tight text-foreground hover:text-primary transition-colors">
                    {product.title}
                  </h3>
                  <div className="flex items-center space-x-1 mt-2">
                    <span className="bg-[#388e3c] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-sm flex items-center gap-1">
                      {product.averageStarRating || 5.0}{" "}
                      <Star className="w-2.5 h-2.5 fill-current" />
                    </span>
                  </div>
                </CardHeader>
                <CardFooter className="p-4 pt-0 flex flex-col items-start gap-3">
                  <div className="flex items-center space-x-2">
                    <span className="text-lg font-bold text-foreground">
                      $
                      {product.finalPrice?.toFixed(2) ||
                        product.basePrice?.toFixed(2)}
                    </span>
                    {product.discountPercentage > 0 && (
                      <>
                        <span className="text-xs text-muted-foreground line-through">
                          ${product.basePrice?.toFixed(2)}
                        </span>
                        <span className="text-xs font-semibold text-[#388e3c]">
                          {product.discountPercentage}% off
                        </span>
                      </>
                    )}
                  </div>
                  <Button
                    className="w-full bg-secondary hover:bg-secondary/90 text-white border-0 font-bold text-sm h-9 shadow-none rounded-sm"
                    onClick={(e) => handleAddToCart(product, e)}
                  >
                    <ShoppingCart className="w-4 h-4 mr-2" />
                    Add to Cart
                  </Button>
                </CardFooter>
              </Card>
            </Link>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="container mx-auto px-4 py-12 relative z-10">
      {/* Hero Section */}
      <div className="text-center mb-16 space-y-6 pt-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <Badge
            variant="outline"
            className="mb-4 px-4 py-1 rounded-full border-primary/30 bg-primary/5 text-primary text-sm backdrop-blur-md"
          >
            <Sparkles className="w-4 h-4 mr-2 inline" /> Next Generation AI
            Marketplace
          </Badge>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-4">
            Discover the <span className="gradient-text">Extraordinary</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Experience shopping enhanced by artificial intelligence. Find
            exactly what you need, instantly.
          </p>
        </motion.div>

        {/* Smart Search Bar */}
        <div className="max-w-4xl mx-auto mb-16 relative z-10">
          <form
            onSubmit={handleSmartSearch}
            className="relative flex items-center bg-white shadow-sm p-2 rounded-sm border border-border"
          >
            <Search className="absolute left-6 text-muted-foreground w-6 h-6" />
            <Input
              type="text"
              placeholder="Search for products, brands and more..."
              className="w-full h-14 pl-14 pr-32 text-lg bg-transparent border-none focus-visible:ring-0 shadow-none text-foreground placeholder:text-muted-foreground"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <Button
              type="submit"
              className="absolute right-2 h-10 px-8 rounded-sm text-sm font-bold bg-primary hover:bg-primary/90 text-white"
              disabled={isSearching}
            >
              {isSearching ? (
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
              ) : (
                <Search className="w-5 h-5 mr-2" />
              )}
              <span className="font-semibold text-lg">Search</span>
            </Button>
            {searchResults && (
              <Button
                type="button"
                variant="ghost"
                className="ml-2 h-14 hover:bg-destructive/10 hover:text-destructive transition-colors"
                onClick={clearSearch}
              >
                Clear
              </Button>
            )}
          </form>
        </div>
      </div>

      {isSearching && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-20"
        >
          <div className="relative">
            <Loader2 className="w-16 h-16 animate-spin text-primary relative z-10" />
          </div>
          <p className="text-xl font-medium mt-6 text-primary">Searching...</p>
        </motion.div>
      )}

      {/* Render Results */}
      {!isSearching && !searchResults && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold tracking-tight">Trending Now</h2>
            <Button
              variant="ghost"
              className="group text-primary hover:text-primary/80"
            >
              View All{" "}
              <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </div>
          {products.length === 0 ? (
            <div className="bg-white shadow-sm p-16 text-center rounded-sm border border-border">
              <p className="text-lg text-muted-foreground">
                No products found. Be the first to add one!
              </p>
            </div>
          ) : (
            renderProductGrid(products)
          )}
        </motion.div>
      )}

      {/* Render AI Categorized Results */}
      <AnimatePresence>
        {!isSearching && searchResults && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-12"
          >
            <div className="glass-panel border-primary/30 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
              <div className="relative z-10">
                <h2 className="text-3xl font-extrabold text-primary flex items-center mb-2 drop-shadow-md">
                  <Star className="w-8 h-8 mr-3 fill-primary animate-pulse" />
                  Perfect Matches
                </h2>
                <p className="text-lg text-primary/80 mb-8 font-medium">
                  Exactly what you're looking for.
                </p>
                {renderProductGrid(searchResults.perfect)}
              </div>
            </div>

            <div className="glass-panel border-secondary/30 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-secondary/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
              <div className="relative z-10">
                <h2 className="text-3xl font-extrabold text-secondary flex items-center mb-2">
                  <Zap className="w-8 h-8 mr-3 text-secondary" />
                  Related Items
                </h2>
                <p className="text-lg text-secondary/80 mb-8 font-medium">
                  These products partially match your query and might interest
                  you.
                </p>
                {renderProductGrid(searchResults.partial)}
              </div>
            </div>

            <div className="glass-panel border-white/5 opacity-80 hover:opacity-100 transition-opacity">
              <h2 className="text-2xl font-bold mb-2">Explore Others</h2>
              <p className="text-muted-foreground mb-8">
                Other items in our catalog.
              </p>
              {renderProductGrid(searchResults.none)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
// Needs Badge import
