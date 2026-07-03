"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { BrainCircuit, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { useRouter, useParams } from 'next/navigation';

export default function EditProductPage() {
  const router = useRouter();
  const { id } = useParams();
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [basePrice, setBasePrice] = useState('');
  const [discount, setDiscount] = useState('');
  const [stock, setStock] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [validationState, setValidationState] = useState<'idle' | 'validating' | 'success' | 'failed'>('idle');
  const [validationReason, setValidationReason] = useState('');

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/products/${id}`);
        if (!res.ok) throw new Error('Product not found');
        const data = await res.json();
        setTitle(data.title);
        setDescription(data.description);
        setBasePrice(data.basePrice.toString());
        setDiscount(data.discountPercentage.toString());
        setStock(data.stock.toString());
        setExistingImages(data.images || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    if (id) {
        fetchProduct();
    }
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationState('validating');
    setValidationReason('');

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login?intent=sell');
        return;
      }

      if (images.length === 0 && existingImages.length === 0) {
        setValidationState('failed');
        setValidationReason('At least one product image is required.');
        return;
      }

      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('basePrice', basePrice);
      formData.append('discountPercentage', discount || '0');
      formData.append('stock', stock);
      formData.append('existingImages', JSON.stringify(existingImages));
      
      // Append images
      images.forEach((image) => {
        formData.append('images', image);
      });

      const res = await fetch(`http://localhost:5000/api/products/${id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await res.json();

      if (!res.ok) {
        setValidationState('failed');
        setValidationReason(data.reason || data.error || 'Validation failed.');
        return;
      }

      setValidationState('success');
      setValidationReason('Approved by AI Guardrails and updated successfully.');
      setTimeout(() => router.push('/dashboard/products'), 1500);
    } catch (err: any) {
      setValidationState('failed');
      setValidationReason(err.message || 'Connection error.');
    }
  };

  const handleRemoveExistingImage = (index: number) => {
      setExistingImages(existingImages.filter((_, i) => i !== index));
  };

  if (loading) {
      return <div className="flex h-[60vh] justify-center items-center"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Edit Product</h1>
      
      <Card className="bg-card border-border/50">
        <CardHeader>
          <CardTitle>Product Details</CardTitle>
          <CardDescription>All edits are subject to automated AI guardrail review.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" placeholder="E.g. Wireless Headphones" value={title} onChange={(e) => setTitle(e.target.value)} required disabled={validationState === 'validating'} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="desc">Description</Label>
              <textarea 
                id="desc" 
                className="flex min-h-[120px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50" 
                placeholder="Product description..."
                value={description} 
                onChange={(e) => setDescription(e.target.value)} 
                required 
                disabled={validationState === 'validating'}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="price">Base Price ($)</Label>
                <Input id="price" type="number" min="0" step="0.01" value={basePrice} onChange={(e) => setBasePrice(e.target.value)} required disabled={validationState === 'validating'} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="discount">Discount (%)</Label>
                <Input id="discount" type="number" min="0" max="100" value={discount} onChange={(e) => setDiscount(e.target.value)} disabled={validationState === 'validating'} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="stock">Available Stock</Label>
              <Input id="stock" type="number" min="0" value={stock} onChange={(e) => setStock(e.target.value)} required disabled={validationState === 'validating'} />
            </div>

            <div className="space-y-4">
              <Label>Existing Images</Label>
              {existingImages.length > 0 ? (
                  <div className="flex gap-2 flex-wrap">
                      {existingImages.map((img, idx) => (
                          <div key={idx} className="relative w-24 h-24 border rounded overflow-hidden">
                              <img src={img} alt={`existing ${idx}`} className="w-full h-full object-cover" />
                              <button type="button" onClick={() => handleRemoveExistingImage(idx)} className="absolute top-1 right-1 bg-destructive text-white rounded-full p-1" disabled={validationState === 'validating'}>
                                  <XCircle className="w-4 h-4" />
                              </button>
                          </div>
                      ))}
                  </div>
              ) : (
                  <p className="text-sm text-muted-foreground">No existing images.</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="images">Add New Images</Label>
              <Input id="images" type="file" multiple accept="image/*" disabled={validationState === 'validating'} onChange={(e) => setImages(Array.from(e.target.files || []))} />
              <p className="text-xs text-muted-foreground">New images will be analyzed by our multi-modal AI for safety and relevance.</p>
            </div>

            {validationState !== 'idle' && (
              <div className={`p-4 rounded-lg border flex items-start space-x-3 ${
                validationState === 'validating' ? 'bg-primary/10 border-primary/20 text-primary' : 
                validationState === 'success' ? 'bg-green-500/10 border-green-500/20 text-green-500' : 
                'bg-destructive/10 border-destructive/20 text-destructive'
              }`}>
                {validationState === 'validating' && <Loader2 className="w-5 h-5 animate-spin mt-0.5" />}
                {validationState === 'success' && <CheckCircle className="w-5 h-5 mt-0.5" />}
                {validationState === 'failed' && <XCircle className="w-5 h-5 mt-0.5" />}
                
                <div className="flex-1">
                  <h4 className="font-semibold flex items-center gap-2">
                    <BrainCircuit className="w-4 h-4" /> 
                    {validationState === 'validating' ? 'AI Guardrail Review & Uploading...' : 
                     validationState === 'success' ? 'Validation Passed' : 'Validation Failed'}
                  </h4>
                  {validationReason && <p className="text-sm mt-1">{validationReason}</p>}
                </div>
              </div>
            )}

            <Button type="submit" className="w-full" disabled={validationState === 'validating' || validationState === 'success'}>
              Update Product
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
