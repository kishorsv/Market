import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AppProvider, useApp, AppPage } from './context/AppContext';
import { Sidebar } from './components/common/Sidebar';
import { TopNavbar } from './components/common/TopNavbar';
import { MobileBottomNav } from './components/common/MobileBottomNav';
import { MarketLiveStatusBar } from './components/common/MarketLiveStatusBar';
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
import { CustomCursor } from './components/common/CustomCursor';
import { MarketNewsFeed } from './components/news/MarketNewsFeed';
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

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);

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
      case 'analyst':
        return <NEXORAAnalystChat />;
      case 'news':
        return (
          <div className="space-y-8">
            <MarketNewsFeed />
            <AIReportGenerator />
          </div>
        );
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
    <div
      id="app-root-shell"
      className={`min-h-screen ${
        isDayTrader ? 'bg-[#F8FAFC] text-slate-900' : 'bg-[#07090E] text-[#F8FAFC]'
      } flex flex-col selection:bg-[#3B82F6] selection:text-white font-sans transition-colors duration-200`}
    >
      {/* Desktop Custom Glowing Cursor */}
      <CustomCursor />

      {/* 1. Dark Premium Sidebar */}
      <Sidebar
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        setMobileOpen={setMobileSidebarOpen}
      />

      {/* 2. Clean Floating Top Navigation */}
      <TopNavbar
        onToggleMobileMenu={() => setMobileSidebarOpen(true)}
        collapsed={sidebarCollapsed}
      />

      {/* 3. Live Market Status & Telemetry Strip */}
      <div className={`transition-all duration-200 ${sidebarCollapsed ? 'lg:pl-18' : 'lg:pl-64'}`}>
        <MarketLiveStatusBar />
      </div>

      {/* 4. Main Viewport Content Area */}
      <main
        id="main-content-viewport"
        className={`flex-1 w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 transition-all duration-200 pb-20 lg:pb-8
          ${sidebarCollapsed ? 'lg:pl-22' : 'lg:pl-70'}
        `}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activePage}
            initial={{ opacity: 0, y: 8, filter: 'blur(3px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -8, filter: 'blur(3px)' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-7xl mx-auto"
          >
            {renderActivePage()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* 5. Mobile Bottom Navigation */}
      <MobileBottomNav />

      {/* 6. Modals & Dialogs */}
      <StockSearchModal />
      <PriceAlertModal
        isOpen={isAlertModalOpen}
        onClose={closeAlertModal}
        targetSymbol={alertModalTargetSymbol}
      />
      <TradeModal />

      {/* 7. Toast Notification Container */}
      <div className="fixed bottom-16 lg:bottom-4 right-4 z-50 space-y-2 pointer-events-none">
        {notifications.map((n) => {
          return (
            <div
              key={n.id}
              className="pointer-events-auto bg-[#0F1420]/95 backdrop-blur-xl border border-white/[0.1] text-white p-3.5 rounded-2xl shadow-2xl flex items-start gap-3 max-w-sm animate-in slide-in-from-bottom-2 duration-150"
            >
              {n.type === 'success' ? (
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : n.type === 'error' ? (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              ) : (
                <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5 flex-1 text-xs">
                <h5 className="font-bold text-white">{n.title}</h5>
                <p className="text-[11px] text-slate-300 leading-snug">{n.message}</p>
              </div>
              <button
                onClick={() => removeNotification(n.id)}
                className="text-slate-400 hover:text-white p-0.5 cursor-pointer transition-colors"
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
