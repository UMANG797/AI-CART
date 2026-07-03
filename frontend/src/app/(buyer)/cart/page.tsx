"use client";

import { useCartStore } from '@/store/cartStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Trash2, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react';

export default function CartPage() {
  const { items, removeItem, getGroupedItems, clearCart } = useCartStore();
  const groupedItems = getGroupedItems();
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [checkoutSuccess, setCheckoutSuccess] = useState(false);

  useEffect(() => {
    const loadScript = () => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      document.body.appendChild(script);
    };
    loadScript();
  }, []);

  const totalAmount = items.reduce((acc, item) => acc + (item.price * item.quantity), 0);

  const handleCheckout = async () => {
    try {
      setIsCheckingOut(true);
      
      const token = localStorage.getItem('token');
      if (!token) {
        alert('Please login to place an order.');
        return;
      }

      // Format cart items for the backend
      const cartItemsPayload = items.map(item => ({
        productId: item.productId,
        quantity: item.quantity
      }));

      // 1. Create order on backend (Razorpay)
      const orderRes = await fetch('http://localhost:5000/api/orders/create-razorpay-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ amount: totalAmount })
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok) throw new Error(orderData.error || 'Failed to initialize payment');

      // 2. Open Razorpay Checkout Modal
      const options = {
        key: orderData.key_id, // Fetch from backend response
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'AI-CART',
        description: 'Order Payment',
        order_id: orderData.id,
        handler: async function (response: any) {
          // 3. Verify Payment
          const verifyRes = await fetch('http://localhost:5000/api/orders/verify-payment', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              cartItems: cartItemsPayload,
              shippingAddress: 'Buyer Standard Address'
            })
          });
          
          if (verifyRes.ok) {
            setCheckoutSuccess(true);
            clearCart();
          } else {
            alert('Payment verification failed.');
            setIsCheckingOut(false);
          }
        },
        modal: {
          ondismiss: function() {
            setIsCheckingOut(false);
          }
        },
        theme: {
          color: '#3399cc'
        }
      };

      const rzp1 = new (window as any).Razorpay(options);
      rzp1.on('payment.failed', function (response: any){
        alert('Payment Failed: ' + response.error.description);
        setIsCheckingOut(false);
      });
      rzp1.open();

    } catch (error: any) {
      console.error('Checkout error:', error);
      alert('Error during checkout: ' + error.message);
      setIsCheckingOut(false);
    }
  };

  if (checkoutSuccess) {
    return (
      <div className="container mx-auto px-4 py-16 text-center max-w-lg">
        <div className="w-24 h-24 bg-green-100 text-[#388e3c] rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
        </div>
        <h1 className="text-3xl font-bold mb-4 text-foreground">Orders Placed Successfully!</h1>
        <p className="text-muted-foreground mb-8">
          Your cart items have been automatically split and routed to their respective sellers. You will receive updates shortly.
        </p>
        <Link href="/home">
          <Button size="lg" className="rounded-sm bg-primary text-white hover:bg-primary/90">Continue Shopping</Button>
        </Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <div className="bg-white p-16 rounded-sm shadow-sm border border-border max-w-2xl mx-auto">
          <img src="https://rukminim2.flixcart.com/www/800/800/promos/16/05/2019/d438a32e-765a-4d8b-b4a6-520b560971e8.png?q=90" alt="Empty Cart" className="w-48 mx-auto mb-6 opacity-80" />
          <h1 className="text-2xl font-bold mb-2">Your Cart is Empty!</h1>
          <p className="text-muted-foreground mb-6">Add items to it now.</p>
          <Link href="/home">
            <Button className="rounded-sm bg-primary text-white hover:bg-primary/90 px-12 py-6 text-lg shadow-sm">Shop Now</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <h1 className="text-2xl font-semibold mb-6 text-foreground">My Cart ({items.length})</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {Object.entries(groupedItems).map(([sellerId, sellerItems]) => (
            <Card key={sellerId} className="overflow-hidden border border-border bg-white rounded-sm shadow-sm">
              <CardHeader className="bg-[#f1f3f6] pb-3 pt-4 border-b border-border">
                <CardTitle className="text-sm font-semibold text-foreground">Seller: {sellerId}</CardTitle>
              </CardHeader>
              <CardContent className="pt-0 divide-y divide-border">
                {sellerItems.map((item) => (
                  <div key={item.productId} className="py-6 flex gap-6">
                    <div className="w-32 h-32 bg-white rounded-sm overflow-hidden shrink-0 border border-border p-2">
                      <img src={item.image} alt={item.title} className="w-full h-full object-contain" />
                    </div>
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="font-medium text-lg leading-tight mb-2 hover:text-primary cursor-pointer">{item.title}</h3>
                        <div className="flex items-end gap-3 mb-2">
                          <p className="text-foreground font-bold text-2xl">${item.price.toFixed(2)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-6 mt-4">
                        <div className="flex items-center border border-border rounded-sm h-8 bg-white">
                          <button className="w-8 h-full flex items-center justify-center font-bold text-lg hover:bg-muted">-</button>
                          <div className="w-10 h-full flex items-center justify-center border-x border-border font-semibold text-sm">{item.quantity}</div>
                          <button className="w-8 h-full flex items-center justify-center font-bold text-lg hover:bg-muted">+</button>
                        </div>
                        <button className="text-base font-bold text-foreground hover:text-primary uppercase tracking-wide" onClick={() => removeItem(item.productId)}>
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="lg:col-span-1">
          <Card className="sticky top-24 shadow-sm border border-border bg-white rounded-sm">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-base font-bold text-muted-foreground uppercase tracking-widest">Price Details</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div className="flex justify-between text-base">
                <span className="text-foreground">Price ({items.length} items)</span>
                <span className="font-medium">${totalAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-base">
                <span className="text-foreground">Delivery Charges</span>
                <span className="text-[#388e3c] font-medium">Free</span>
              </div>
              <div className="border-t border-dashed border-border pt-4 mt-4 flex justify-between font-bold text-xl">
                <span>Total Amount</span>
                <span>${totalAmount.toFixed(2)}</span>
              </div>
            </CardContent>
            <CardFooter className="bg-white border-t border-border p-4 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">
              <Button 
                className="w-full h-14 text-lg bg-accent hover:bg-accent/90 text-white font-bold uppercase rounded-sm shadow-sm" 
                onClick={handleCheckout}
                disabled={isCheckingOut}
              >
                {isCheckingOut ? 'Processing...' : 'Place Order'}
              </Button>
            </CardFooter>
            <div className="px-6 pb-6 text-xs flex items-center justify-center text-muted-foreground gap-2 font-medium bg-[#f1f3f6] py-3 mt-4">
              <svg className="w-5 h-5 text-gray-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg>
              Safe and Secure Payments.
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
