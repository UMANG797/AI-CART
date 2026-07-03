import BuyerNav from '@/components/BuyerNav';

export default function BuyerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col min-h-screen">
      <BuyerNav />
      <main className="flex-1 bg-background">
        {children}
      </main>
    </div>
  );
}
