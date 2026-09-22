import React from 'react';
import { useApp } from '../../context/AppContext';
import { useRealtimeMarket } from '../../context/RealtimeMarketContext';
import {
  Bell,
  Check,
  Trash2,
  ExternalLink,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Info,
  Clock,
  X,
} from 'lucide-react';

interface NotificationsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationsPanel: React.FC<NotificationsPanelProps> = ({ isOpen, onClose }) => {
  const { alerts, alertHistory, clearTriggeredAlerts, setSelectedSymbol, setActivePage } = useApp();
  const {
    notifications: liveNotifications,
    unreadCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
  } = useRealtimeMarket();

  if (!isOpen) return null;

  // Combine alert triggers and live system notifications
  const combinedItems = [
    ...liveNotifications.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      time: n.created_at,
      read: n.is_read === 1 || n.read === 1,
      type: n.type || 'SYSTEM',
      symbol: n.related_symbol,
      link: n.link,
    })),
    ...alertHistory.map((h) => ({
      id: h.id,
      title: `${h.symbol} Alert Triggered`,
      message: `${h.symbol} crossed target price of $${Number(h.targetPrice ?? 0).toFixed(2)} (executed at $${Number(h.triggeredPrice ?? 0).toFixed(2)})`,
      time: h.triggeredAt,
      read: false,
      type: 'ALERT',
      symbol: h.symbol,
      link: null,
    })),
  ].sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());

  const formatTimeAgo = (isoString: string) => {
    try {
      const diffSec = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
      if (diffSec < 60) return `${Math.max(1, diffSec)}s ago`;
      const diffMin = Math.floor(diffSec / 60);
      if (diffMin < 60) return `${diffMin}m ago`;
      const diffHrs = Math.floor(diffMin / 60);
      if (diffHrs < 24) return `${diffHrs}h ago`;
      return `${Math.floor(diffHrs / 24)}d ago`;
    } catch {
      return 'just now';
    }
  };

  const handleItemClick = (item: any) => {
    if (item.symbol) {
      setSelectedSymbol(item.symbol);
      setActivePage('predictor');
      onClose();
    }
    if (item.id && !item.read) {
      markNotificationAsRead(item.id);
    }
  };

  return (
    <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-[#12141d] border border-[#242838] rounded-xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#242838] bg-[#161924]">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-blue-400" />
          <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-200">
            Notifications
          </h4>
          {unreadCount > 0 && (
            <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
              {unreadCount} new
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              onClick={markAllNotificationsAsRead}
              className="text-[11px] text-neutral-400 hover:text-white flex items-center gap-1 transition-colors"
              title="Mark all as read"
            >
              <Check className="w-3 h-3" />
              <span>Mark read</span>
            </button>
          )}
          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-white p-1 rounded hover:bg-neutral-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="max-h-[380px] overflow-y-auto divide-y divide-[#1e2230]">
        {combinedItems.length === 0 ? (
          <div className="py-12 px-4 text-center">
            <Bell className="w-8 h-8 text-neutral-600 mx-auto mb-2 opacity-40" />
            <p className="text-xs font-medium text-neutral-400">All caught up</p>
            <p className="text-[11px] text-neutral-500 mt-0.5">
              Price alerts and real-time order executions will appear here.
            </p>
          </div>
        ) : (
          combinedItems.map((item) => (
            <div
              key={item.id}
              onClick={() => handleItemClick(item)}
              className={`p-3.5 hover:bg-[#191d2b] transition-colors cursor-pointer flex items-start gap-3 ${
                !item.read ? 'bg-[#151926]/60' : ''
              }`}
            >
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${
                  item.type === 'ALERT'
                    ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                    : item.type === 'TRADE'
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                }`}
              >
                {item.type === 'ALERT' ? (
                  <AlertTriangle className="w-3.5 h-3.5" />
                ) : item.type === 'TRADE' ? (
                  <TrendingUp className="w-3.5 h-3.5" />
                ) : (
                  <Info className="w-3.5 h-3.5" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1 mb-0.5">
                  <span className="text-xs font-semibold text-neutral-200 truncate">
                    {item.title}
                  </span>
                  <span className="text-[10px] text-neutral-500 whitespace-nowrap font-mono">
                    {formatTimeAgo(item.time)}
                  </span>
                </div>
                <p className="text-[11px] text-neutral-400 leading-relaxed line-clamp-2">
                  {item.message}
                </p>
              </div>
              {!item.read && (
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0 mt-1.5" />
              )}
            </div>
          ))
        )}
      </div>

      {alertHistory.length > 0 && (
        <div className="p-2 border-t border-[#242838] bg-[#141722] text-center">
          <button
            onClick={clearTriggeredAlerts}
            className="text-[11px] text-neutral-400 hover:text-rose-400 flex items-center justify-center gap-1.5 mx-auto transition-colors"
          >
            <Trash2 className="w-3 h-3" />
            <span>Clear alert history</span>
          </button>
        </div>
      )}
    </div>
  );
};
