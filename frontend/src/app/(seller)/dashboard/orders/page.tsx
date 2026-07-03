"use client";

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Check, X, Loader2, Inbox, MapPin, User, Calendar } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface ProductInfo {
  _id: string;
  title: string;
  images: string[];
}

interface OrderItem {
  productId: ProductInfo;
  quantity: number;
  priceAtPurchase: number;
  _id: string;
}

interface Order {
  _id: string;
  buyerId: {
    email: string;
    aliasId: string;
  };
  items: OrderItem[];
  totalAmount: number;
  shippingAddress: string;
  status: 'Pending' | 'Accepted' | 'Declined' | 'Shipped';
  createdAt: string;
}

export default function OrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchOrders = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login?intent=sell');
        return;
      }

      const res = await fetch('http://localhost:5000/api/orders/seller', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (res.status === 401 || res.status === 403) {
        localStorage.removeItem('token');
        router.push('/login?intent=sell');
        return;
      }

      if (!res.ok) throw new Error('Failed to fetch orders');
      const data = await res.json();
      setOrders(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [router]);

  const updateStatus = async (orderId: string, status: 'Accepted' | 'Declined') => {
    setUpdatingId(orderId);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5000/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });

      if (!res.ok) throw new Error('Failed to update order status');
      
      setOrders(orders.map(order => 
        order._id === orderId ? { ...order, status } : order
      ));
    } catch (err: any) {
      alert(err.message);
    } finally {
      setUpdatingId(null);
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
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Orders</h1>
        <p className="text-muted-foreground mt-1">Accept, ship, or review incoming purchases.</p>
      </div>

      {error && (
        <div className="p-4 bg-destructive/10 text-destructive rounded-lg border border-destructive/20">
          Error: {error}
        </div>
      )}

      {orders.length === 0 ? (
        <Card className="bg-card border-border/50 p-12 text-center flex flex-col items-center justify-center space-y-4">
          <Inbox className="w-12 h-12 text-muted-foreground" />
          <h3 className="text-xl font-bold">No Orders Yet</h3>
          <p className="text-muted-foreground max-w-sm">When customers buy your products, their orders will appear here for processing.</p>
        </Card>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => (
            <Card key={order._id} className="bg-card border-border/50 overflow-hidden">
              <div className="p-6 flex flex-col md:flex-row md:items-center justify-between border-b border-border/20 gap-4">
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-primary">Order ID: {order._id}</div>
                  <div className="flex items-center text-xs text-muted-foreground gap-4">
                    <span className="flex items-center gap-1">
                      <User className="w-3 h-3" /> {order.buyerId?.email || 'Unknown'}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> {new Date(order.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-xs text-muted-foreground">Total Payout</div>
                    <div className="text-lg font-bold">${order.totalAmount.toFixed(2)}</div>
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                    order.status === 'Pending' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                    order.status === 'Accepted' ? 'bg-green-500/10 text-green-500 border-green-500/20' :
                    order.status === 'Declined' ? 'bg-destructive/10 text-destructive border-destructive/20' :
                    'bg-blue-500/10 text-blue-500 border-blue-500/20'
                  }`}>
                    {order.status}
                  </span>
                </div>
              </div>

              <CardContent className="p-6 space-y-4">
                <div className="flex items-start gap-2 text-sm">
                  <MapPin className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-medium">Shipping Address: </span>
                    <span className="text-muted-foreground">{order.shippingAddress}</span>
                  </div>
                </div>

                <div className="border border-border/20 rounded-md overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-muted text-muted-foreground font-medium">
                      <tr>
                        <th className="p-3 text-left">Product</th>
                        <th className="p-3 text-center">Qty</th>
                        <th className="p-3 text-right">Price</th>
                        <th className="p-3 text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {order.items.map((item) => (
                        <tr key={item._id}>
                          <td className="p-3 font-medium flex items-center gap-3">
                            {item.productId?.images && item.productId.images.length > 0 ? (
                              <img src={item.productId.images[0]} alt={item.productId.title} className="w-10 h-10 object-cover rounded" />
                            ) : (
                              <div className="w-10 h-10 bg-muted flex items-center justify-center rounded">
                                <Inbox className="w-4 h-4 text-muted-foreground" />
                              </div>
                            )}
                            {item.productId?.title || 'Deleted Product'}
                          </td>
                          <td className="p-3 text-center text-muted-foreground">{item.quantity}</td>
                          <td className="p-3 text-right text-muted-foreground">${item.priceAtPurchase.toFixed(2)}</td>
                          <td className="p-3 text-right font-medium">${(item.priceAtPurchase * item.quantity).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {order.status === 'Pending' && (
                  <div className="flex justify-end gap-3 pt-2">
                    <Button 
                      variant="outline" 
                      className="border-destructive/20 text-destructive hover:bg-destructive/10"
                      disabled={updatingId === order._id}
                      onClick={() => updateStatus(order._id, 'Declined')}
                    >
                      <X className="w-4 h-4 mr-1" /> Decline
                    </Button>
                    <Button 
                      disabled={updatingId === order._id}
                      onClick={() => updateStatus(order._id, 'Accepted')}
                      className="flex items-center"
                    >
                      {updatingId === order._id ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-1" />
                      ) : (
                        <Check className="w-4 h-4 mr-1" />
                      )}
                      Accept Order
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
