import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import { AppProvider } from './context/AppContext';
import { FinanceProvider } from './context/FinanceContext';
import { VaultProvider } from './context/VaultContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';
import AuthGuard from './components/layout/AuthGuard';
import { AppLayout } from './components/layout/AppLayout';
import ErrorBoundary from './components/layout/ErrorBoundary';
import TransactionList from './components/features/TransactionList';
import CategoryManager from './components/features/CategoryManager';
import AccountManager from './components/features/AccountManager';
import TransactionFlyout from './components/features/TransactionFlyout';
import Login from './pages/Login';
import Register from './pages/Register';
import { Activity } from 'lucide-react';
import './index.css';

import Dashboard from './pages/Dashboard';
import Portfolio from './pages/Portfolio';
import Reports from './pages/Reports';
import Bills from './pages/Bills';
import Vault from './pages/Vault';
import Settings from './pages/Settings';

const PageWrapper = ({ children }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
    >
      {children}
    </motion.div>
  );
};

const AnimatedRoutes = () => {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/login" element={<PageWrapper><Login /></PageWrapper>} />
        <Route path="/register" element={<PageWrapper><Register /></PageWrapper>} />
        
        {/* Protected Routes */}
        <Route
          path="/dashboard"
          element={
            <AuthGuard>
              <FinanceProvider>
                <VaultProvider>
                  <PageWrapper><Dashboard /></PageWrapper>
                </VaultProvider>
              </FinanceProvider>
            </AuthGuard>
          }
        />
        <Route 
          path="/portfolio" 
          element={
            <AuthGuard>
              <FinanceProvider>
                <AppLayout>
                  <PageWrapper><Portfolio /></PageWrapper>
                </AppLayout>
              </FinanceProvider>
            </AuthGuard>
          } 
        />
        <Route 
          path="/reports" 
          element={
            <AuthGuard>
              <FinanceProvider>
                <AppLayout>
                  <PageWrapper><Reports /></PageWrapper>
                </AppLayout>
              </FinanceProvider>
            </AuthGuard>
          } 
        />
        <Route 
          path="/bills" 
          element={
            <AuthGuard>
              <FinanceProvider>
                <AppLayout>
                  <PageWrapper><Bills /></PageWrapper>
                </AppLayout>
              </FinanceProvider>
            </AuthGuard>
          } 
        />
        <Route 
          path="/vault" 
          element={
            <AuthGuard>
              <FinanceProvider>
                <VaultProvider>
                  <AppLayout>
                    <PageWrapper><Vault /></PageWrapper>
                  </AppLayout>
                </VaultProvider>
              </FinanceProvider>
            </AuthGuard>
          } 
        />
        
        <Route 
          path="/settings" 
          element={
            <AuthGuard>
              <VaultProvider>
                <AppLayout>
                  <PageWrapper><Settings /></PageWrapper>
                </AppLayout>
              </VaultProvider>
            </AuthGuard>
          } 
        />
        
        {/* Fallback routing */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AnimatePresence>
  );
};

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
        {/* AppProvider is wrapped inside AuthProvider so it can potentially access currentUser later */}
        <AppProvider>
          <ToastProvider>
            <ErrorBoundary>
              <AnimatedRoutes />
            </ErrorBoundary>
          </ToastProvider>
        </AppProvider>
      </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
