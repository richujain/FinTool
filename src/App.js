import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AppProvider } from './context/AppContext';
import AuthGuard from './components/layout/AuthGuard';
import { AppLayout } from './components/layout/AppLayout';
import TransactionList from './components/features/TransactionList';
import Login from './pages/Login';
import Register from './pages/Register';
import './index.css';

// We extract the dashboard content so it can be easily routed to
function Dashboard() {
  return (
    <AppLayout>
      <div className="py-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Here's an overview of your finances.</p>
        </div>
        
        {/* Main content grid */}
        <div className="max-w-4xl space-y-6">
          <TransactionList />
        </div>
      </div>
    </AppLayout>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        {/* AppProvider is wrapped inside AuthProvider so it can potentially access currentUser later */}
        <AppProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            
            {/* Protected Routes */}
            <Route 
              path="/dashboard" 
              element={
                <AuthGuard>
                  <Dashboard />
                </AuthGuard>
              } 
            />
            
            {/* Fallback routing */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AppProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
