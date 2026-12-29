import { useState } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { Navbar } from './components/Navbar';
import { isOperatorRole } from './utils/roles';
import { GovernmentAdapterBadge } from './components/GovernmentAdapterBadge';
import { LoginModal, type AppRole } from './components/LoginModal';
import { TokenScannerModal } from './components/TokenScannerModal';
import { LandingPage } from './pages/LandingPage';
import { FarmerDashboard } from './pages/FarmerDashboard';
import { OperatorDashboard } from './pages/OperatorDashboard';
import { Home, Ticket, CreditCard, FileText, ShieldCheck } from 'lucide-react';

interface UserSession {
  email: string;
  name: string;
  role: AppRole;
  token: string;
}

export function App() {
  const [currentView, setCurrentView] = useState<'LANDING' | 'FARMER' | 'OPERATOR'>('LANDING');
  const [farmerTab, setFarmerTab] = useState<'TOKEN' | 'BOOK' | 'PAYMENT' | 'RECEIPT' | 'CENTRES' | 'PROFILE'>('TOKEN');
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [activeScannedToken, setActiveScannedToken] = useState<string>('A124');
  const [requestedLoginRole, setRequestedLoginRole] = useState<'FARMER' | 'CENTRE_OPERATOR'>('CENTRE_OPERATOR');

  const handleOpenLogin = (role: 'FARMER' | 'CENTRE_OPERATOR' = 'CENTRE_OPERATOR') => {
    setRequestedLoginRole(role);
    setIsLoginOpen(true);
  };

  const handleNavigate = (view: 'LANDING' | 'FARMER' | 'OPERATOR') => {
    if (view === 'OPERATOR' && !isOperatorRole(currentUser?.role)) {
      handleOpenLogin('CENTRE_OPERATOR');
      return;
    }
    setCurrentView(view);
  };

  const handleLoginSuccess = (user: UserSession) => {
    setCurrentUser(user);
    if (isOperatorRole(user.role)) {
      setCurrentView('OPERATOR');
    } else {
      setCurrentView('FARMER');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentView('LANDING');
  };

  return (
    <ThemeProvider>
      <div className="min-h-screen bg-slate-50 dark:bg-[#0b0f19] text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
        <Navbar
          currentView={currentView}
          currentUser={currentUser}
          onNavigate={handleNavigate}
          onOpenLogin={handleOpenLogin}
          onLogout={handleLogout}
          onOpenScanner={() => setIsScannerOpen(true)}
          onNavigateToToken={() => {
            setCurrentView('FARMER');
            setFarmerTab('TOKEN');
          }}
        />

        <GovernmentAdapterBadge />

        <main className="flex-1 p-3 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full pb-20 sm:pb-8">
          {currentView === 'LANDING' && (
            <LandingPage
              onOpenFarmer={() => setCurrentView('FARMER')}
              onOpenOperator={() => handleNavigate('OPERATOR')}
              onOpenScanner={() => setIsScannerOpen(true)}
            />
          )}

          {currentView === 'FARMER' && (
            <FarmerDashboard
              initialTab={farmerTab}
              initialToken={activeScannedToken}
              currentUser={currentUser?.role === 'FARMER' ? currentUser : null}
            />
          )}

          {currentView === 'OPERATOR' && (
            isOperatorRole(currentUser?.role) ? (
              <OperatorDashboard
                operatorName={currentUser?.name}
                externalToken={activeScannedToken}
              />
            ) : (
              <div className="text-center space-y-4 py-16 bg-white dark:bg-[#131b2e] rounded-2xl p-8 max-w-md mx-auto border border-amber-300 dark:border-amber-700/60 shadow-md">
                <h2 className="text-xl font-bold text-amber-600 dark:text-amber-400 font-mono">
                  OPERATOR LOGIN REQUIRED
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  One operator account unlocks all tasks: scanner, queue, quality check, weighbridge, receipts, district map, and simulator.
                </p>
                <button
                  type="button"
                  onClick={() => handleOpenLogin('CENTRE_OPERATOR')}
                  className="bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-xs cursor-pointer"
                >
                  Sign In as Operator
                </button>
              </div>
            )
          )}
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0f1626]/95 backdrop-blur-md border-t border-slate-200 dark:border-[#26334d] sm:hidden px-1 py-1 shadow-lg print:hidden">
          <div className="grid grid-cols-5 items-center text-center">
            <button
              type="button"
              onClick={() => setCurrentView('LANDING')}
              className={`flex flex-col items-center justify-center min-h-[48px] py-1 px-1 rounded-xl text-[10px] transition-all cursor-pointer ${
                currentView === 'LANDING'
                  ? 'text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/60'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium'
              }`}
            >
              <Home className="w-4 h-4 mb-0.5" />
              <span>Home</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCurrentView('FARMER');
                setFarmerTab('TOKEN');
              }}
              className={`flex flex-col items-center justify-center min-h-[48px] py-1 px-1 rounded-xl text-[10px] transition-all cursor-pointer ${
                currentView === 'FARMER' && (farmerTab === 'TOKEN' || farmerTab === 'BOOK')
                  ? 'text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/60'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium'
              }`}
            >
              <Ticket className="w-4 h-4 mb-0.5" />
              <span>Token</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCurrentView('FARMER');
                setFarmerTab('PAYMENT');
              }}
              className={`flex flex-col items-center justify-center min-h-[48px] py-1 px-1 rounded-xl text-[10px] transition-all cursor-pointer ${
                currentView === 'FARMER' && farmerTab === 'PAYMENT'
                  ? 'text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/60'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium'
              }`}
            >
              <CreditCard className="w-4 h-4 mb-0.5" />
              <span>Payment</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCurrentView('FARMER');
                setFarmerTab('RECEIPT');
              }}
              className={`flex flex-col items-center justify-center min-h-[48px] py-1 px-1 rounded-xl text-[10px] transition-all cursor-pointer ${
                currentView === 'FARMER' && farmerTab === 'RECEIPT'
                  ? 'text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/60'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium'
              }`}
            >
              <FileText className="w-4 h-4 mb-0.5" />
              <span>Receipt</span>
            </button>

            <button
              type="button"
              onClick={() => handleNavigate('OPERATOR')}
              className={`flex flex-col items-center justify-center min-h-[48px] py-1 px-1 rounded-xl text-[10px] transition-all cursor-pointer ${
                currentView === 'OPERATOR'
                  ? 'text-amber-700 dark:text-amber-400 font-bold bg-amber-50 dark:bg-amber-950/60'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium'
              }`}
            >
              <ShieldCheck className="w-4 h-4 mb-0.5" />
              <span>Operator</span>
            </button>
          </div>
        </div>

        {/* Global Login Modal */}
        <LoginModal
          key={`${isLoginOpen ? 'open' : 'closed'}-${requestedLoginRole}`}
          isOpen={isLoginOpen}
          onClose={() => setIsLoginOpen(false)}
          onLoginSuccess={handleLoginSuccess}
          initialRole={requestedLoginRole}
        />

        {/* Global Token Camera Scanner Modal */}
        <TokenScannerModal
          isOpen={isScannerOpen}
          onClose={() => setIsScannerOpen(false)}
          onSelectToken={(verifiedData) => {
            setActiveScannedToken(verifiedData.tokenNumber);
            if (currentView !== 'OPERATOR') {
              setCurrentView('FARMER');
              setFarmerTab('TOKEN');
            }
          }}
        />

        <footer className="border-t border-slate-200 dark:border-[#26334d] py-6 text-center text-xs text-slate-500 dark:text-slate-400 font-mono print:hidden">
          AGRI-FLOW — Smart Agricultural Procurement Flow Optimization Platform (SIH 26032)
        </footer>
      </div>
    </ThemeProvider>
  );
}

export default App;
