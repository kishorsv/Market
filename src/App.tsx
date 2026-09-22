import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AppProvider, useApp, AppPage } from './context/AppContext';
import { Header } from './components/common/Header';
import { Footer } from './components/common/Footer';
import { StockSearchModal } from './components/search/StockSearchModal';
import { LandingPage } from './components/landing/LandingPage';
import { StockIntelligenceDashboard } from './components/dashboard/StockIntelligenceDashboard';
import { BacktestingLab } from './components/backtesting/BacktestingLab';
import { ModelPerformanceCenter } from './components/models/ModelPerformanceCenter';
import { TechnicalAnalysisStudio } from './components/technicals/TechnicalAnalysisStudio';
import { StockComparison } from './components/compare/StockComparison';
import { MarketOverviewPage } from './components/market/MarketOverviewPage';
import { WatchlistPage } from './components/watchlist/WatchlistPage';
import { PortfolioPage } from './components/portfolio/PortfolioPage';
import { AlertsPage } from './components/alerts/AlertsPage';
import { NEXORAAnalystChat } from './components/chat/NEXORAAnalystChat';
import { AIReportGenerator } from './components/reports/AIReportGenerator';
import { AboutMethodologyPage } from './components/about/AboutMethodologyPage';
import { PriceAlertModal } from './components/alerts/PriceAlertModal';
import { TradeModal } from './components/dashboard/TradeModal';
import { MarketplaceProvider } from './context/MarketplaceContext';
import { RealtimeMarketProvider } from './context/RealtimeMarketContext';
import { MarketplaceContainer } from './components/marketplace/MarketplaceContainer';
import { OptionChainStudio } from './components/options/OptionChainStudio';
import { FuturesMarketStudio } from './components/derivatives/FuturesMarketStudio';
import { InstitutionalScreener } from './components/screener/InstitutionalScreener';
import { CheckCircle, AlertTriangle, Info, X } from 'lucide-react';

const AppContent: React.FC = () => {
  const {
    activePage,
    isDayTrader,
    notifications,
    removeNotification,
    isAlertModalOpen,
    closeAlertModal,
    alertModalTargetSymbol,
  } = useApp();

  const renderActivePage = () => {
    switch (activePage) {
      case 'landing':
        return <LandingPage />;
      case 'dashboard':
      case 'predictor':
        return <StockIntelligenceDashboard />;
      case 'technicals':
        return <TechnicalAnalysisStudio />;
      case 'models':
        return <ModelPerformanceCenter />;
      case 'backtest':
        return <BacktestingLab />;
      case 'compare':
        return <StockComparison />;
      case 'market':
        return <MarketOverviewPage />;
      case 'options':
        return <OptionChainStudio />;
      case 'futures':
        return <FuturesMarketStudio />;
      case 'screener':
        return <InstitutionalScreener />;
      case 'watchlist':
        return <WatchlistPage />;
      case 'portfolio':
        return <PortfolioPage />;
      case 'alerts':
        return <AlertsPage />;
      case 'news':
      case 'reports':
        return <AIReportGenerator />;
      case 'about':
        return <AboutMethodologyPage />;
      case 'marketplace':
        return <MarketplaceContainer />;
      default:
        return <StockIntelligenceDashboard />;
    }
  };

  return (
    <div className={`min-h-screen ${isDayTrader ? 'bg-[#f1f5f9] text-slate-900' : 'bg-neutral-950 text-neutral-100'} flex flex-col selection:bg-blue-600 selection:text-white font-sans transition-colors duration-200`}>
      <Header />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={activePage}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            {renderActivePage()}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
      <StockSearchModal />
      <PriceAlertModal
        isOpen={isAlertModalOpen}
        onClose={closeAlertModal}
        targetSymbol={alertModalTargetSymbol}
      />
      <TradeModal />

      {/* Toast Notification Container */}
      <div className="fixed bottom-4 right-4 z-50 space-y-2 pointer-events-none">
        {notifications.map((n) => {
          return (
            <div
              key={n.id}
              className="pointer-events-auto bg-neutral-900 border border-neutral-750 text-white p-3.5 rounded-xl shadow-2xl flex items-start gap-3 max-w-sm animate-in slide-in-from-bottom-2 duration-150"
            >
              {n.type === 'success' ? (
                <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
              ) : n.type === 'error' ? (
                <AlertTriangle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
              ) : (
                <Info className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5 flex-1">
                <h5 className="font-bold text-xs">{n.title}</h5>
                <p className="text-[11px] text-neutral-300 leading-snug">{n.message}</p>
              </div>
              <button
                onClick={() => removeNotification(n.id)}
                className="text-neutral-400 hover:text-white p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <RealtimeMarketProvider>
        <MarketplaceProvider>
          <AppContent />
        </MarketplaceProvider>
      </RealtimeMarketProvider>
    </AppProvider>
  );
}
