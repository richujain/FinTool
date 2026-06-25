import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import AddTransactionPanel from '../features/AddTransactionPanel';

export const AppLayout = ({ children }) => {
  const [isAddOpen, setIsAddOpen] = useState(false);

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      <Sidebar onAddClick={() => setIsAddOpen(true)} />
      
      <main className="flex-1 overflow-y-auto pb-20 md:pb-0">
        <div className="container mx-auto p-4 max-w-5xl h-full">
          {children}
        </div>
      </main>

      <BottomNav onAddClick={() => setIsAddOpen(true)} />
      
      <AddTransactionPanel open={isAddOpen} onOpenChange={setIsAddOpen} />
    </div>
  );
};
