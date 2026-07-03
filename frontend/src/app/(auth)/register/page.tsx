"use client";

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const intent = searchParams.get('intent') || 'buy';

  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [gstNo, setGstNo] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [storeName, setStoreName] = useState('');
  const [emailOtp, setEmailOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const role = intent === 'sell' ? 'Seller' : 'Buyer';
      const res = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, storeName, role, name, address, gstNo }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to register');
      setStep(2);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('http://localhost:5000/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, emailOtp }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Verification failed');
      
      if (typeof window !== 'undefined') {
        localStorage.setItem('token', data.token);
      }

      if (intent === 'sell') {
        router.push('/dashboard');
      } else {
        router.push('/home');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md backdrop-blur-md bg-card/80 border-primary/50 shadow-xl overflow-y-auto max-h-[90vh]">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-bold tracking-tight text-primary">Create an Account</CardTitle>
        <CardDescription>
          {step === 1 ? 'One account to buy and sell. Enter your details below.' : 'Verify your email with the OTP sent.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {error && <div className="mb-4 p-3 bg-destructive/10 text-destructive text-sm rounded-md">{error}</div>}
        {step === 1 ? (
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input id="name" type="text" placeholder="John Doe" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="m@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Input id="address" type="text" placeholder="123 Main St" value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
            {intent === 'sell' && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="gstNo">GST Number (Required for Sellers)</Label>
                  <Input id="gstNo" type="text" placeholder="22AAAAA0000A1Z5" value={gstNo} onChange={(e) => setGstNo(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="storeName">Store Name (Optional)</Label>
                  <Input id="storeName" type="text" placeholder="Your awesome store" value={storeName} onChange={(e) => setStoreName(e.target.value)} />
                </div>
              </>
            )}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Processing...' : 'Register'}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleVerify} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="emailOtp">Email OTP</Label>
              <Input id="emailOtp" type="text" placeholder="6-digit code" value={emailOtp} onChange={(e) => setEmailOtp(e.target.value)} required />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Verifying...' : 'Verify & Complete Registration'}
            </Button>
          </form>
        )}
      </CardContent>
      <CardFooter className="flex justify-center">
        <p className="text-sm text-muted-foreground">
          Already have an account? <Button variant="link" className="p-0 text-primary" onClick={() => router.push(`/login?intent=${intent}`)}>Sign In</Button>
        </p>
      </CardFooter>
    </Card>
  );
}

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-4 bg-background">
      <Suspense fallback={<p>Loading...</p>}>
        <RegisterContent />
      </Suspense>
    </div>
  );
}
