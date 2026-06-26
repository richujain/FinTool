import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { useAuth } from '../../context/AuthContext';
import { addAssetPriceHistory, updateAsset } from '../../lib/db';
import { Loader2 } from 'lucide-react';

export function UpdatePriceModal({ 
  isOpen, 
  onClose,
  asset
}) {
  const { currentUser: user } = useAuth();
  
  const [currentValue, setCurrentValue] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  React.useEffect(() => {
    if (isOpen) {
      setCurrentValue('');
      setDate(new Date().toISOString().split('T')[0]);
      setError(null);
    }
  }, [isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentValue || !date || !asset) return;

    setLoading(true);
    setError(null);

    try {
      // 1. Log the new price history
      await addAssetPriceHistory(asset.id, currentValue, date, user.uid);
      
      // 2. Update the asset's current value cache if this is the most recent date
      // For simplicity, we just update it. A more robust system would check if `date` is the latest.
      await updateAsset(asset.id, {
        currentValue: Number(currentValue)
      });
      
      onClose();
    } catch (err) {
      console.error("Failed to update price", err);
      setError("Failed to update price: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={!loading ? onClose : undefined}
            className="absolute inset-0 bg-slate-900/40 dark:bg-slate-900/80 backdrop-blur-sm"
          />
          
          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: "spring", duration: 0.3, bounce: 0 }}
            className="relative w-full max-w-sm overflow-hidden bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200/60 dark:border-slate-800/60"
          >
            <div className="p-6 pb-2">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Update Price</h2>
              <p className="text-slate-500 dark:text-slate-400 text-sm">
                Log a new valuation for {asset?.name} {asset?.ticker ? `(${asset.ticker})` : ''}.
              </p>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="p-6 space-y-4">
                {error && (
                  <div className="p-3 text-sm text-red-600 bg-red-50 dark:bg-red-500/10 dark:text-red-400 rounded-lg">
                    {error}
                  </div>
                )}
                
                <div className="space-y-2">
                  <Label htmlFor="update-value">New Value</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-500 font-medium">$</span>
                    <Input 
                      id="update-value" 
                      type="number"
                      step="0.01"
                      required
                      value={currentValue} 
                      onChange={e => setCurrentValue(e.target.value)} 
                      className="pl-8 text-lg font-medium"
                      placeholder="0.00" 
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="update-date">Date</Label>
                  <Input 
                    id="update-date" 
                    type="date"
                    required
                    value={date} 
                    onChange={e => setDate(e.target.value)} 
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 bg-slate-50/50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-800/60">
                <Button type="button" variant="outline" onClick={onClose} disabled={loading} className="rounded-xl">
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  variant="default" 
                  disabled={loading || !currentValue}
                  className="rounded-xl"
                >
                  {loading ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</>
                  ) : 'Update Price'}
                </Button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
