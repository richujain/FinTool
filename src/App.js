import React from 'react';
import { AppProvider } from './context/AppContext';
import { AppLayout } from './components/layout/AppLayout';
import TransactionList from './components/features/TransactionList';
import './index.css';

function App() {
  return (
    <AppProvider>
      <AppLayout>
        <div className="py-6">
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Dashboard</h1>
            <p className="text-muted-foreground mt-1">Here's an overview of your finances.</p>
          </div>
          
          {/* Main content grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="col-span-1 lg:col-span-2 space-y-6">
              {/* Future dashboard cards could go here */}
              <TransactionList />
            </div>
            
            <div className="col-span-1 space-y-6">
              {/* Sidebar/widgets could go here */}
              <div className="bg-card rounded-xl p-6 border border-border shadow-sm">
                <h3 className="font-semibold text-lg mb-2">Quick Stats</h3>
                <p className="text-sm text-muted-foreground">More stats coming soon...</p>
              </div>
            </div>
          </div>
        </div>
      </AppLayout>
    </AppProvider>
  );
}

export default App;
