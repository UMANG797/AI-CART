"use client";

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ShoppingBag, Store } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-4 relative overflow-hidden">
      {/* Background abstract gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-primary/20 rounded-full blur-[100px] pointer-events-none animate-pulse"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-secondary/20 rounded-full blur-[100px] pointer-events-none animate-pulse" style={{ animationDelay: '2s' }}></div>
      
      <div className="max-w-4xl w-full z-10 animate-in fade-in slide-in-from-bottom-8 duration-1000">
        <div className="text-center mb-16">
          <h1 className="text-6xl md:text-7xl font-extrabold tracking-tight mb-6 gradient-text animate-float">AI-CART</h1>
          <p className="text-xl md:text-2xl text-muted-foreground font-light max-w-2xl mx-auto">The premier Multi-Vendor E-Commerce Platform built for the future.</p>
        </div>
        
        <div className="grid md:grid-cols-2 gap-8 relative">
          <Card className="flex flex-col glass-card hover:-translate-y-2 transition-transform duration-300">
            <CardHeader className="text-center pt-10">
              <div className="mx-auto bg-primary/20 p-5 rounded-full w-24 h-24 flex items-center justify-center mb-6 shadow-[0_0_15px_rgba(var(--primary),0.5)]">
                <ShoppingBag className="w-12 h-12 text-primary drop-shadow-md" />
              </div>
              <CardTitle className="text-3xl">Buyer Portal</CardTitle>
              <CardDescription className="text-base mt-2">Discover and purchase premium products from top sellers.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 mt-auto pb-8">
              <Link href="/login?intent=buy" className="w-full">
                <Button className="w-full h-12 text-lg">Start Shopping</Button>
              </Link>
              <Link href="/register?intent=buy" className="w-full">
                <Button variant="outline" className="w-full h-12 text-lg">Register</Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="flex flex-col glass-card hover:-translate-y-2 transition-transform duration-300">
            <CardHeader className="text-center pt-10">
              <div className="mx-auto bg-secondary/20 p-5 rounded-full w-24 h-24 flex items-center justify-center mb-6 shadow-[0_0_15px_rgba(var(--secondary),0.5)]">
                <Store className="w-12 h-12 text-secondary drop-shadow-md" />
              </div>
              <CardTitle className="text-3xl">Seller Portal</CardTitle>
              <CardDescription className="text-base mt-2">Manage your inventory, process orders, and view analytics.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 mt-auto pb-8">
              <Link href="/login?intent=sell" className="w-full">
                <Button variant="secondary" className="w-full h-12 text-lg">Start Selling</Button>
              </Link>
              <Link href="/register?intent=sell" className="w-full">
                <Button variant="outline" className="w-full h-12 text-lg">Apply as Seller</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
