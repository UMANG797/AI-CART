"use client";

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PlusCircle, Trash2, BrainCircuit, Loader2, Package } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface Product {
  _id: string;
  title: string;
  basePrice: number;
  discountPercentage: number;
  finalPrice: number;
  stock: number;
  images: string[];
  isApprovedByAI: boolean;
  aiRejectionReason?: string;
}

export default function ProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchProducts = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login?intent=sell');
        return;
      }

      const res = await fetch('http://localhost:5000/api/products/seller', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (res.status === 401 || res.status === 403) {
        localStorage.removeItem('token');
        router.push('/login?intent=sell');
        return;
      }

      if (!res.ok) throw new Error('Failed to fetch products');
      const data = await res.json();
      setProducts(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [router]);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return;
    setDeletingId(id);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5000/api/products/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!res.ok) throw new Error('Failed to delete product');
      setProducts(products.filter(p => p._id !== id));
    } catch (err: any) {
      alert(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Your Products</h1>
          <p className="text-muted-foreground mt-1">Manage and track your AI-verified storefront items.</p>
        </div>
        <Link href="/dashboard/products/new">
          <Button className="flex items-center gap-2">
            <PlusCircle className="w-4 h-4" /> Add Product
          </Button>
        </Link>
      </div>

      {error && (
        <div className="p-4 bg-destructive/10 text-destructive rounded-lg border border-destructive/20">
          Error: {error}
        </div>
      )}

      {products.length === 0 ? (
        <Card className="bg-card border-border/50 p-12 text-center flex flex-col items-center justify-center space-y-4">
          <Package className="w-12 h-12 text-muted-foreground" />
          <h3 className="text-xl font-bold">No Products Yet</h3>
          <p className="text-muted-foreground max-w-sm">Create your first product. It will be verified instantly using our local Ollama AI model.</p>
          <Link href="/dashboard/products/new">
            <Button>Create Product</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <Card key={product._id} className="bg-card border-border/50 overflow-hidden flex flex-col justify-between">
              <div>
                <div className="aspect-video w-full bg-muted relative overflow-hidden flex items-center justify-center">
                  {product.images && product.images.length > 0 ? (
                    <img src={product.images[0]} alt={product.title} className="object-cover w-full h-full" />
                  ) : (
                    <Package className="w-10 h-10 text-muted-foreground" />
                  )}
                  <div className="absolute top-2 right-2">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1 ${
                      product.isApprovedByAI 
                        ? 'bg-green-500/10 text-green-500 border border-green-500/20' 
                        : 'bg-destructive/10 text-destructive border border-destructive/20'
                    }`}>
                      <BrainCircuit className="w-3.5 h-3.5" />
                      {product.isApprovedByAI ? 'Approved' : 'Rejected'}
                    </span>
                  </div>
                </div>
                
                <CardHeader className="pb-2">
                  <CardTitle className="line-clamp-1 text-lg">{product.title}</CardTitle>
                  <CardDescription className="flex items-center gap-2 mt-1">
                    <span className="text-foreground font-semibold">${product.finalPrice.toFixed(2)}</span>
                    {product.discountPercentage > 0 && (
                      <span className="line-through text-xs text-muted-foreground">${product.basePrice.toFixed(2)}</span>
                    )}
                  </CardDescription>
                </CardHeader>

                <CardContent className="pb-4 text-sm text-muted-foreground">
                  <div>Stock: <span className="text-foreground font-medium">{product.stock} units</span></div>
                  {!product.isApprovedByAI && product.aiRejectionReason && (
                    <p className="text-xs text-destructive mt-2 bg-destructive/10 p-2 rounded border border-destructive/20">
                      Reason: {product.aiRejectionReason}
                    </p>
                  )}
                </CardContent>
              </div>

              <div className="p-4 pt-0 border-t border-border/20 flex gap-2 justify-end">
                <Link href={`/dashboard/products/${product._id}/edit`}>
                  <Button variant="outline" size="sm" className="flex items-center gap-1">
                    Edit
                  </Button>
                </Link>
                <Button 
                  variant="destructive" 
                  size="sm" 
                  className="flex items-center gap-1"
                  disabled={deletingId === product._id}
                  onClick={() => handleDelete(product._id)}
                >
                  {deletingId === product._id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                  Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
