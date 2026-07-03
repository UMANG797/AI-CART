"use client";

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Download, Package, Clock, CheckCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface OrderItem {
  productId: {
    _id: string;
    title: string;
    images: string[];
  };
  quantity: number;
  priceAtPurchase: number;
  _id: string;
}

interface Order {
  _id: string;
  sellerId: {
    _id: string;
    name: string;
    storeName: string;
    email: string;
  };
  items: OrderItem[];
  totalAmount: number;
  status: string;
  createdAt: string;
}

export default function MyOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          router.push('/login');
          return;
        }

        const res = await fetch('http://localhost:5000/api/orders/my-orders', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (!res.ok) throw new Error('Failed to fetch orders');
        
        const data = await res.json();
        setOrders(data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [router]);

  const handleDownloadInvoice = async (orderId: string) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5000/api/orders/${orderId}/invoice`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!res.ok) throw new Error('Failed to download invoice');

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${orderId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (error) {
      console.error(error);
      alert('Failed to download invoice');
    }
  };

  if (loading) {
    return <div className="flex h-[50vh] items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <h1 className="text-2xl font-bold tracking-tight mb-8 text-foreground">My Orders</h1>

      {orders.length === 0 ? (
        <div className="bg-white p-16 rounded-sm shadow-sm border border-border text-center max-w-2xl mx-auto">
          <Package className="w-16 h-16 mx-auto text-muted-foreground mb-4 opacity-50" />
          <h2 className="text-2xl font-bold mb-2">No orders found</h2>
          <p className="text-muted-foreground mb-6">You haven't placed any orders yet.</p>
          <Button className="rounded-sm bg-primary text-white hover:bg-primary/90 px-8" onClick={() => router.push('/home')}>Start Shopping</Button>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => (
            <Card key={order._id} className="overflow-hidden border border-border bg-white rounded-sm shadow-sm">
              <CardHeader className="bg-[#f1f3f6] pb-4 pt-4 border-b border-border flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-base font-bold text-foreground">Order #{order._id.slice(-8).toUpperCase()}</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1 font-medium">Placed on {new Date(order.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="flex items-center space-x-4">
                  <div className={`px-4 py-1.5 rounded-sm text-sm font-bold flex items-center ${
                    order.status === 'Pending' ? 'bg-yellow-100 text-yellow-700' :
                    order.status === 'Accepted' || order.status === 'Shipped' ? 'bg-green-100 text-[#388e3c]' :
                    'bg-red-100 text-destructive'
                  }`}>
                    {order.status === 'Pending' && <Clock className="w-4 h-4 mr-2" />}
                    {(order.status === 'Accepted' || order.status === 'Shipped') && <CheckCircle className="w-4 h-4 mr-2" />}
                    {order.status}
                  </div>
                  <Button variant="outline" size="sm" className="rounded-sm border-border bg-white hover:bg-muted" onClick={() => handleDownloadInvoice(order._id)}>
                    <Download className="w-4 h-4 mr-2" /> Invoice
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                <p className="text-sm font-bold mb-4 text-foreground">Seller: <span className="font-normal text-primary">{order.sellerId?.storeName || order.sellerId?.name || 'Unknown'}</span></p>
                <div className="space-y-6 divide-y divide-border">
                  {order.items.map((item) => (
                    <div key={item._id} className="flex gap-6 items-center pt-6 first:pt-0">
                      <div className="w-20 h-20 bg-white border border-border rounded-sm p-1 overflow-hidden shrink-0">
                        {item.productId?.images?.[0] ? (
                          <img src={item.productId.images[0]} alt={item.productId.title} className="w-full h-full object-contain" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-muted-foreground">No img</div>
                        )}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium text-base hover:text-primary cursor-pointer line-clamp-1">{item.productId?.title || 'Deleted Product'}</h4>
                        <p className="text-sm text-muted-foreground mt-1">Qty: {item.quantity} × <span className="font-medium">${item.priceAtPurchase.toFixed(2)}</span></p>
                      </div>
                      <div className="font-bold text-lg text-foreground">
                        ${(item.quantity * item.priceAtPurchase).toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
              <CardFooter className="bg-white border-t border-border justify-end py-4 px-6">
                <div className="text-right">
                  <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest mb-1">Order Total</p>
                  <p className="text-2xl font-bold text-foreground">${order.totalAmount.toFixed(2)}</p>
                </div>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
