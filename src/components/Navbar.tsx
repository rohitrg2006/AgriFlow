import React, { useState } from 'react';
import {
  Activity,
  Smartphone,
  ShieldCheck,
  Lock,
  LogOut,
  Bell,
  QrCode,
  Menu,
  X
} from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { NotificationPopover } from './NotificationPopover';
import { isOperatorRole } from '../utils/roles';

interface UserSession {
  email: string;
  name: string;
  role: 'FARMER' | 'CENTRE_OPERATOR' | 'DISTRICT_ADMIN' | 'SUPER_ADMIN';
  token: string;
}

interface NavbarProps {
  currentView: 'LANDING' | 'FARMER' | 'OPERATOR';
  currentUser: UserSession | null;
  onNavigate: (view: 'LANDING' | 'FARMER' | 'OPERATOR') => void;
  onOpenLogin: (requestedRole?: 'FARMER' | 'CENTRE_OPERATOR') => void;
  onLogout: () => void;
  onOpenScanner?: () => void;
  onNavigateToToken?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  currentUser,
  onNavigate,
  onOpenLogin,
  onLogout,
  onOpenScanner,
  onNavigateToToken,
}) => {
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(2);

  return (
    <header className="bg-white/95 dark:bg-[#0f1626]/90 backdrop-blur-md border-b border-slate-200 dark:border-[#26334d] sticky top-0 z-40 px-4 lg:px-8 py-3 transition-colors shadow-2xs">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">

        {/* Brand */}
        <button
          type="button"
          onClick={() => onNavigate('LANDING')}
          className="flex items-center gap-3 text-left cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-800 flex items-center justify-center shadow-sm text-white shrink-0">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white font-mono">
                AGRI<span className="text-emerald-600 dark:text-emerald-400">-FLOW</span>
              </h1>
              <span className="bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 text-[10px] px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800 font-bold uppercase font-mono">
                SIH 26032
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium hidden sm:block">
              Smart Mandi Procurement &amp; Queue Portal
            </p>
          </div>
        </button>

        {/* Simple 2-Portal Switcher */}
        <div className="hidden md:flex items-center gap-1 bg-slate-100 dark:bg-[#0b0f19] p-1 rounded-xl border border-slate-200 dark:border-[#26334d]">
          <button
            type="button"
            onClick={() => onNavigate('FARMER')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              currentView === 'FARMER'
                ? 'bg-emerald-600 text-white shadow-xs font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            Farmer
          </button>

          <button
            type="button"
            onClick={() => onNavigate('OPERATOR')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              currentView === 'OPERATOR'
                ? 'bg-amber-600 text-white shadow-xs font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Operator
            {!isOperatorRole(currentUser?.role) && (
              <Lock className="w-3 h-3 text-amber-500 ml-0.5" />
            )}
          </button>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {onOpenScanner && (
            <button
              type="button"
              onClick={onOpenScanner}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/80 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 shadow-2xs transition-all cursor-pointer"
              title="Scan Farmer Token QR"
            >
              <QrCode className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden sm:inline">Scan Token</span>
            </button>
          )}

          <ThemeToggle />

          {/* Notification Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
              className="relative p-2 rounded-xl border border-slate-200 dark:border-[#26334d] bg-slate-100 hover:bg-slate-200 dark:bg-[#0b0f19] dark:hover:bg-[#1e293b] text-slate-700 dark:text-slate-200 transition-all cursor-pointer"
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 text-white font-mono text-[9px] font-bold rounded-full flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            <NotificationPopover
              isOpen={isNotificationsOpen}
              onClose={() => setIsNotificationsOpen(false)}
              onNavigateToToken={onNavigateToToken}
              onUnreadCountChange={setUnreadCount}
            />
          </div>

          {/* Login / Active User */}
          {currentUser ? (
            <div className="hidden sm:flex items-center gap-2 bg-slate-100 dark:bg-[#0b0f19] px-3 py-1 rounded-xl border border-slate-200 dark:border-[#26334d] text-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <div>
                <span className="font-bold text-slate-900 dark:text-white block truncate max-w-[130px]">
                  {currentUser.name}
                </span>
                <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-mono font-bold uppercase">
                  {isOperatorRole(currentUser.role) ? 'OPERATOR' : 'FARMER'}
                </span>
              </div>
              <button
                type="button"
                onClick={onLogout}
                title="Logout"
                aria-label="Logout"
                className="p-1 hover:bg-slate-200 dark:hover:bg-[#1e293b] text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-white rounded ml-1 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onOpenLogin('CENTRE_OPERATOR')}
              className="hidden sm:flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Login</span>
            </button>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2 rounded-xl border border-slate-200 dark:border-[#26334d] bg-slate-100 dark:bg-[#0b0f19] text-slate-700 dark:text-slate-200 cursor-pointer"
            aria-label="Toggle mobile menu"
          >
            {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden mt-3 pt-3 border-t border-slate-200 dark:border-[#26334d] space-y-2">
          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-[#0b0f19] p-1 rounded-xl border border-slate-200 dark:border-[#26334d]">
            <button
              type="button"
              onClick={() => {
                onNavigate('FARMER');
                setIsMobileMenuOpen(false);
              }}
              className={`py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                currentView === 'FARMER' ? 'bg-emerald-600 text-white font-bold' : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              Farmer
            </button>
            <button
              type="button"
              onClick={() => {
                onNavigate('OPERATOR');
                setIsMobileMenuOpen(false);
              }}
              className={`py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                currentView === 'OPERATOR' ? 'bg-amber-600 text-white font-bold' : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              Operator (All Tasks)
            </button>
          </div>

          {currentUser ? (
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-100 dark:bg-[#0b0f19] border border-slate-200 dark:border-[#26334d] text-xs">
              <span className="font-semibold text-slate-800 dark:text-white">
                {currentUser.name} ({isOperatorRole(currentUser.role) ? 'OPERATOR' : 'FARMER'})
              </span>
              <button type="button" onClick={onLogout} className="text-red-600 dark:text-red-400 font-bold cursor-pointer">
                Logout
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                onOpenLogin('CENTRE_OPERATOR');
                setIsMobileMenuOpen(false);
              }}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl cursor-pointer"
            >
              Operator Login
            </button>
          )}
        </div>
      )}
    </header>
  );
};
