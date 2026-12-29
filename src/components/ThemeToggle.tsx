import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/useTheme';

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className = '', showLabel = false }) => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      onClick={toggleTheme}
      type="button"
      className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer select-none active:scale-95 border ${
        isDark
          ? 'bg-[#131b2e] hover:bg-[#1a243d] text-amber-300 border-[#26334d] shadow-sm'
          : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200 shadow-xs'
      } ${className}`}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
    >
      <div className="flex items-center gap-1.5">
        <span
          className={`flex items-center justify-center w-5 h-5 rounded-full transition-transform duration-200 ${
            isDark ? 'bg-amber-400/20 text-amber-300' : 'bg-amber-100 text-amber-700'
          }`}
        >
          {isDark ? (
            <Sun className="w-3.5 h-3.5 text-amber-300 transition-transform" />
          ) : (
            <Moon className="w-3.5 h-3.5 text-slate-700 transition-transform" />
          )}
        </span>
        <span className="text-[11px] font-medium hidden sm:inline">
          {showLabel ? (isDark ? 'Light Mode' : 'Dark Mode') : (isDark ? 'Light' : 'Dark')}
        </span>
      </div>
    </button>
  );
};
