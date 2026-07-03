"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { LayoutDashboard, Package, PlusCircle, Inbox, MessageSquare, Loader2, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function SellerLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [profile, setProfile] = useState<{ email: string; storeName?: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const handleLogout = () => {
    localStorage.removeItem('token');
    router.push('/login?intent=sell');
  };

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          router.push('/login?intent=sell');
          return;
        }

        const res = await fetch('http://localhost:5000/api/auth/me', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (res.status === 401 || res.status === 403) {
          localStorage.removeItem('token');
          router.push('/login?intent=sell');
          return;
        }

        if (res.ok) {
          const user = await res.json();
          setProfile(user);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [router]);

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border/40 bg-card hidden md:block">
        <div className="flex h-16 items-center px-6 border-b border-border/40">
          <Link href="/dashboard" className="font-bold text-xl tracking-tight text-primary">SELLER_HUB</Link>
        </div>
        <nav className="p-4 space-y-2">
          <Link href="/dashboard" className="flex items-center space-x-3 px-3 py-2 rounded-md hover:bg-muted text-sm font-medium">
            <LayoutDashboard className="w-5 h-5" /> <span>Analytics</span>
          </Link>
          <Link href="/dashboard/products" className="flex items-center space-x-3 px-3 py-2 rounded-md hover:bg-muted text-sm font-medium">
            <Package className="w-5 h-5" /> <span>Products</span>
          </Link>
          <Link href="/dashboard/products/new" className="flex items-center space-x-3 px-3 py-2 rounded-md hover:bg-muted text-sm font-medium">
            <PlusCircle className="w-5 h-5" /> <span>Add Product</span>
          </Link>
          <Link href="/dashboard/orders" className="flex items-center space-x-3 px-3 py-2 rounded-md hover:bg-muted text-sm font-medium">
            <Inbox className="w-5 h-5" /> <span>Orders</span>
          </Link>
          <Link href="/dashboard/messages" className="flex items-center space-x-3 px-3 py-2 rounded-md hover:bg-muted text-sm font-medium">
            <MessageSquare className="w-5 h-5" /> <span>Messages</span>
          </Link>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-screen overflow-hidden">
        <header className="h-16 border-b border-border/40 bg-background/95 flex items-center px-6 justify-between shrink-0">
          <div className="md:hidden font-bold text-lg text-primary">SELLER_HUB</div>
          <div className="flex items-center space-x-4 ml-auto">
            <Link href="/home">
              <span className="text-sm font-medium hover:underline text-muted-foreground cursor-pointer">Switch to Buying</span>
            </Link>
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
            ) : (
              <div className="flex items-center space-x-3">
                <span className="text-sm font-medium bg-secondary text-secondary-foreground px-3 py-1 rounded-full">
                  {profile?.storeName || profile?.email || 'Seller'}
                </span>
                <button 
                  onClick={handleLogout}
                  className="p-2 text-muted-foreground hover:bg-muted rounded-full transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </header>
        <div className="flex-1 overflow-auto p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
