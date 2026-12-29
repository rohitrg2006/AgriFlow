import React, { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  AlertTriangle,
  Clock,
  CreditCard,
  PhoneCall,
  X,
  CheckCheck,
  Calendar
} from 'lucide-react';

export interface NotificationItem {
  id: string;
  type: 'SLOT_CONFIRMED' | 'QUEUE_ALERT' | 'TURN_APPROACHING' | 'FARMER_CALLED' | 'PROCUREMENT_COMPLETE' | 'PAYMENT_COMPLETE';
  title: string;
  message: string;
  time: string;
  read: boolean;
  tokenNumber?: string;
}

interface NotificationPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToToken?: () => void;
  onUnreadCountChange?: (count: number) => void;
}

export const NotificationPopover: React.FC<NotificationPopoverProps> = ({
  isOpen,
  onClose,
  onNavigateToToken,
  onUnreadCountChange,
}) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 'n1',
      type: 'TURN_APPROACHING',
      title: 'Farmer Turn Approaching (Queue #7)',
      message: 'Queue moving rapidly at Kembhavi Centre. Please ensure vehicle scale positioning within 20 mins.',
      time: 'Just now',
      read: false,
      tokenNumber: 'A124'
    },
    {
      id: 'n2',
      type: 'QUEUE_ALERT',
      title: 'Leave-Home Advisory Active',
      message: 'Recommended departure time is 10:12 AM. Optimal travel duration: 25 mins by bike.',
      time: '15 mins ago',
      read: false,
      tokenNumber: 'A124'
    },
    {
      id: 'n3',
      type: 'SLOT_CONFIRMED',
      title: 'Token A124 Generated & Confirmed',
      message: 'Capacity-Aware slot booked for Wheat (35.0 qtl) in 10:00 AM – 11:00 AM window.',
      time: '08:15 AM',
      read: true,
      tokenNumber: 'A124'
    },
    {
      id: 'n4',
      type: 'PAYMENT_COMPLETE',
      title: 'DBT Payout Transferred for Previous Batch',
      message: 'Direct Benefit Transfer of ₹40,950 credited to Canara Bank Account (Ref: DBT-BANK-ACC-9021).',
      time: 'Yesterday',
      read: true,
    }
  ]);

  const markAllAsRead = () => {
    const next = notifications.map((n) => ({ ...n, read: true }));
    setNotifications(next);
    onUnreadCountChange?.(0);
  };

  const clearNotification = (id: string) => {
    const next = notifications.filter((n) => n.id !== id);
    setNotifications(next);
    onUnreadCountChange?.(next.filter((n) => !n.read).length);
  };

  const getNotificationIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'TURN_APPROACHING':
        return <AlertTriangle className="w-4 h-4 text-amber-500 animate-bounce" />;
      case 'FARMER_CALLED':
        return <PhoneCall className="w-4 h-4 text-red-500 animate-pulse" />;
      case 'SLOT_CONFIRMED':
        return <Calendar className="w-4 h-4 text-emerald-500" />;
      case 'QUEUE_ALERT':
        return <Clock className="w-4 h-4 text-sky-500" />;
      case 'PAYMENT_COMPLETE':
        return <CreditCard className="w-4 h-4 text-emerald-600" />;
      case 'PROCUREMENT_COMPLETE':
      default:
        return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white dark:bg-[#131b2e] rounded-2xl border border-slate-200 dark:border-[#26334d] shadow-2xl z-50 overflow-hidden text-xs">
      {/* Header */}
      <div className="p-3.5 border-b border-slate-200 dark:border-[#26334d] flex items-center justify-between bg-slate-50 dark:bg-[#0b0f19]">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <h3 className="font-bold text-slate-900 dark:text-white font-mono">
            NOTIFICATIONS ({notifications.filter((n) => !n.read).length} NEW)
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={markAllAsRead}
            className="text-[11px] text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
            title="Mark all as read"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Mark Read
          </button>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Notifications List */}
      <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-[#26334d]">
        {notifications.length === 0 ? (
          <div className="py-8 text-center text-slate-400 dark:text-slate-400 font-mono">
            No notifications at this time
          </div>
        ) : (
          notifications.map((item) => (
            <div
              key={item.id}
              className={`p-3 transition-all flex items-start gap-2.5 ${
                !item.read
                  ? 'bg-emerald-50/50 dark:bg-[#1e293b]/70'
                  : 'hover:bg-slate-50 dark:hover:bg-[#1e293b]/40'
              }`}
            >
              <div className="w-8 h-8 rounded-xl bg-white dark:bg-[#0b0f19] border border-slate-200 dark:border-[#26334d] flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                {getNotificationIcon(item.type)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className={`font-bold truncate ${!item.read ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'}`}>
                    {item.title}
                  </span>
                  <span className="text-[10px] text-slate-400 dark:text-slate-400 font-mono shrink-0">
                    {item.time}
                  </span>
                </div>

                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                  {item.message}
                </p>

                {item.tokenNumber && onNavigateToToken && (
                  <button
                    onClick={() => {
                      onNavigateToToken();
                      onClose();
                    }}
                    className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline mt-1 inline-block font-mono"
                  >
                    View Token {item.tokenNumber} →
                  </button>
                )}
              </div>

              <button
                onClick={() => clearNotification(item.id)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 shrink-0"
                title="Dismiss"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      <div className="p-2 text-center bg-slate-50 dark:bg-[#0b0f19] border-t border-slate-200 dark:border-[#26334d]">
        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
          SMS notifications delivered to +91 98765 43210
        </span>
      </div>
    </div>
  );
};
