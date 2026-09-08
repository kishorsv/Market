import React from 'react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { MarketplaceNavbar } from './MarketplaceNavbar';
import { ExploreView } from './ExploreView';
import { ProductCatalogView } from './ProductCatalogView';
import { ProductDetailView } from './ProductDetailView';
import { CheckoutView } from './CheckoutView';
import { OrdersView } from './OrdersView';
import { OrderDetailView } from './OrderDetailView';
import { WishlistView } from './WishlistView';
import { SellerDashboardView } from './SellerDashboardView';
import { AdminDashboardView } from './AdminDashboardView';
import { CartDrawer } from './CartDrawer';
import { AiShoppingConcierge } from './AiShoppingConcierge';
import { Sparkles, MessageSquare } from 'lucide-react';

export const MarketplaceContainer: React.FC = () => {
  const { marketView, setIsAiConciergeOpen, toast } = useMarketplace();

  const renderMarketView = () => {
    switch (marketView) {
      case 'explore':
        return <ExploreView />;
      case 'catalog':
        return <ProductCatalogView />;
      case 'product':
        return <ProductDetailView />;
      case 'checkout':
        return <CheckoutView />;
      case 'orders':
        return <OrdersView />;
      case 'order-detail':
        return <OrderDetailView />;
      case 'wishlist':
        return <WishlistView />;
      case 'seller':
        return <SellerDashboardView />;
      case 'admin':
        return <AdminDashboardView />;
      default:
        return <ExploreView />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Marketplace Top Navigation */}
      <MarketplaceNavbar />

      {/* Active Marketplace Subview */}
      <div className="pt-2">{renderMarketView()}</div>

      {/* Cart Drawer Component (Available across all views) */}
      <CartDrawer />

      {/* AI Shopping Concierge Drawer */}
      <AiShoppingConcierge />

      {/* Floating AI Shopping Assistant Badge */}
      <button
        onClick={() => setIsAiConciergeOpen(true)}
        className="fixed bottom-6 left-6 z-40 bg-gradient-to-tr from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white px-4 py-3 rounded-full shadow-2xl flex items-center gap-2.5 font-bold text-xs group transition-all duration-300 hover:scale-105 border border-white/20"
      >
        <Sparkles className="w-4 h-4 group-hover:rotate-12 transition-transform" />
        <span className="hidden sm:inline">AI Shopping Concierge</span>
        <span className="sm:hidden">AI Assistant</span>
      </button>

      {/* Custom Context Toast Feedback */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-3 duration-200">
          <div
            className={`px-4 py-3 rounded-2xl shadow-2xl text-xs font-semibold text-white border flex items-center gap-2 ${
              toast.type === 'success'
                ? 'bg-emerald-950 border-emerald-800 text-emerald-200'
                : toast.type === 'error'
                ? 'bg-rose-950 border-rose-800 text-rose-200'
                : 'bg-neutral-900 border-neutral-750 text-neutral-200'
            }`}
          >
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
};
