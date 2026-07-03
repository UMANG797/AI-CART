"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ShoppingCart, User, Search, LogOut } from 'lucide-react';
import { useCartStore } from '@/store/cartStore';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export default function BuyerNav() {
  const { items, fetchCart } = useCartStore();
  const totalCount = items.reduce((acc, item) => acc + item.quantity, 0);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    fetchCart();
    setIsLoggedIn(!!localStorage.getItem('token'));
  }, [fetchCart]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    setIsLoggedIn(false);
    window.location.href = '/login?intent=buy';
  };

  return (
    <nav className="sticky top-0 z-50 w-full bg-primary text-primary-foreground shadow-sm">
      <div className="container flex h-16 items-center justify-between px-4 md:px-8 max-w-7xl mx-auto">
        <Link href="/home" className="flex items-center space-x-2 italic">
          <span className="font-bold text-2xl tracking-tight">AI-CART</span>
        </Link>
        
        <div className="hidden md:flex flex-1 items-center space-x-2 mx-12">
        </div>

        <div className="flex items-center space-x-6">
          

          <Link href="/my-orders" className="hidden md:flex items-center space-x-1 font-medium hover:text-white/80 transition-colors">
            <span>My Orders</span>
          </Link>

          <Link href="/cart">
            <Button variant="ghost" className="relative text-white hover:bg-white/10 hover:text-white font-medium flex items-center space-x-2 px-3">
              <ShoppingCart className="h-5 w-5" />
              <span className="hidden md:inline">Cart</span>
              {totalCount > 0 && (
                <span className="absolute top-1 left-7 md:left-8 flex h-4 w-4 items-center justify-center rounded-full bg-secondary text-[10px] font-bold text-white border border-primary">
                  {totalCount}
                </span>
              )}
            </Button>
          </Link>
          {isLoggedIn ? (
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/10 hover:text-white" onClick={handleLogout} title="Logout">
              <LogOut className="h-5 w-5" />
            </Button>
          ) : (
            <Link href="/login?intent=buy">
              <Button variant="ghost" size="icon" className="text-white hover:bg-white/10 hover:text-white" title="Login">
                <User className="h-5 w-5" />
              </Button>
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
