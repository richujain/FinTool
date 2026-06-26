import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useFinance } from '../../context/FinanceContext';
import { addAsset, addAssetPriceHistory, updateAsset, updateAssetHistory } from '../../lib/db';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetClose } from '../ui/sheet';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../ui/select';
import { Plus, Loader2 } from 'lucide-react';

const ASSET_CATEGORIES = [
  'Stocks',
  'Bonds',
  'Crypto',
  'Real Estate',
  'Recurring Deposits',
  'Other'
];

export default function AddAssetFlyout({ initialAsset = null, open = undefined, onOpenChange = undefined }) {
  const { currentUser: user } = useAuth();
  const [localIsOpen, setLocalIsOpen] = useState(false);
  
  const isOpen = open !== undefined ? open : localIsOpen;
  const setIsOpen = onOpenChange !== undefined ? onOpenChange : setLocalIsOpen;
  const [isInitialized, setIsInitialized] = useState(false);
  
  const [name, setName] = useState('');
  const [ticker, setTicker] = useState('');
  const [category, setCategory] = useState(ASSET_CATEGORIES[0]);
  const [initialValue, setInitialValue] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);
  const [currentValue, setCurrentValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const { assetHistory } = useFinance();
  const [initialHistoryId, setInitialHistoryId] = useState(null);

  React.useEffect(() => {
    if (!isOpen) {
      setIsInitialized(false);
      return;
    }

    if (isOpen && !isInitialized) {
      if (initialAsset) {
        setName(initialAsset.name || '');
        setTicker(initialAsset.ticker || '');
        setCategory(initialAsset.category || ASSET_CATEGORIES[0]);
        
        // Find history for this asset
        const history = assetHistory.filter(h => h.assetId === initialAsset.id);
        if (history.length > 0) {
          const firstEntry = history[0];
          setInitialHistoryId(firstEntry.id);
          setInitialValue(firstEntry.value.toString());
          setPurchaseDate(firstEntry.date);
          
          const lastEntry = history[history.length - 1];
          if (lastEntry.value !== firstEntry.value) {
            setCurrentValue(lastEntry.value.toString());
          } else if (initialAsset.currentValue && initialAsset.currentValue !== firstEntry.value) {
            setCurrentValue(initialAsset.currentValue.toString());
          } else {
            setCurrentValue('');
          }
        }
      } else {
        setName('');
        setTicker('');
        setCategory(ASSET_CATEGORIES[0]);
        setInitialValue('');
        setPurchaseDate(new Date().toISOString().split('T')[0]);
        setCurrentValue('');
        setInitialHistoryId(null);
      }
      setIsInitialized(true);
    }
  }, [isOpen, initialAsset, isInitialized, assetHistory]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !category) return;
    if (!initialAsset && (!initialValue || !purchaseDate)) return;
    
    setLoading(true);
    setError(null);
    try {
      if (initialAsset) {
        // Updating details and potentially history
        await updateAsset(initialAsset.id, {
          name: name.trim(),
          ticker: ticker.trim().toUpperCase(),
          category,
          currentValue: currentValue ? Number(currentValue) : Number(initialValue)
        });

        if (initialHistoryId) {
          await updateAssetHistory(initialHistoryId, {
            value: Number(initialValue),
            date: purchaseDate
          });
        }
        
        // If current value is provided and different from the initial value and the last recorded value
        if (currentValue) {
          const todayStr = new Date().toISOString().split('T')[0];
          // We can just log a new entry for today, representing the latest updated value
          const history = assetHistory.filter(h => h.assetId === initialAsset.id);
          const lastEntry = history.length > 0 ? history[history.length - 1] : null;
          
          if (!lastEntry || lastEntry.value !== Number(currentValue) || lastEntry.date !== todayStr) {
            await addAssetPriceHistory(initialAsset.id, currentValue, todayStr, user.uid);
          }
        }

      } else {
        // Creating new asset
        const assetId = await addAsset({
          uid: user.uid,
          name: name.trim(),
          ticker: ticker.trim().toUpperCase(),
          category
        });
        // Log the initial price
        await addAssetPriceHistory(assetId, initialValue, purchaseDate, user.uid);

        // If a different current value is provided, log it today
        if (currentValue && Number(currentValue) !== Number(initialValue)) {
          const todayStr = new Date().toISOString().split('T')[0];
          // Log the new price today (even if it's the same date as purchase, so we have a timeline)
          await addAssetPriceHistory(assetId, currentValue, todayStr, user.uid);
          
          await updateAsset(assetId, {
            currentValue: Number(currentValue)
          });
        } else {
          // If no current value provided or it's the same, the current value is the initial value
          await updateAsset(assetId, {
            currentValue: Number(initialValue)
          });
        }
      }
      
      setIsOpen(false);
    } catch (err) {
      console.error("Failed to save asset", err);
      setError("Failed to save asset: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {open === undefined && (
        <Button onClick={() => setIsOpen(true)} className="flex items-center">
          <Plus className="w-4 h-4 sm:mr-2" /> 
          <span className="hidden sm:inline">Add Asset</span>
        </Button>
      )}
      
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetContent>
          <SheetClose onOpenChange={setIsOpen} />
          <SheetHeader>
            <SheetTitle>{initialAsset ? 'Edit Asset' : 'Add New Investment'}</SheetTitle>
            <SheetDescription>{initialAsset ? 'Update asset details.' : 'Track a new stock, bond, or other asset.'}</SheetDescription>
          </SheetHeader>
          
          <div className="mt-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              
              {error && (
                <div className="p-3 text-sm text-red-600 bg-red-50 dark:bg-red-500/10 dark:text-red-400 rounded-lg">
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="category">Asset Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category">
                      {category}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {ASSET_CATEGORIES.map(cat => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Asset Name</Label>
                <Input 
                  id="name" 
                  type="text"
                  required
                  value={name} 
                  onChange={e => setName(e.target.value)} 
                  placeholder="e.g. Apple Inc. or Fixed Deposit" 
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="ticker">Ticker / Symbol (Optional)</Label>
                <Input 
                  id="ticker" 
                  type="text"
                  value={ticker} 
                  onChange={e => setTicker(e.target.value)} 
                  placeholder="e.g. AAPL" 
                  className="uppercase"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="initialValue">Initial Bought Price</Label>
                <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-500 font-medium">$</span>
                      <Input 
                        id="initialValue" 
                        type="number"
                        step="0.01"
                        required
                        value={initialValue} 
                        onChange={e => setInitialValue(e.target.value)} 
                        className="pl-8 text-lg font-medium"
                        placeholder="0.00" 
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="purchaseDate">Date Purchased</Label>
                    <Input 
                      id="purchaseDate" 
                      type="date"
                      required
                      value={purchaseDate} 
                      onChange={e => setPurchaseDate(e.target.value)} 
                    />
                    <p className="text-xs text-slate-500">Backdate this to chart historical performance.</p>
                  </div>

                  <div className="space-y-2 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <Label htmlFor="currentValue">Current Value (Optional)</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-500 font-medium">$</span>
                      <Input 
                        id="currentValue" 
                        type="number"
                        step="0.01"
                        value={currentValue} 
                        onChange={e => setCurrentValue(e.target.value)} 
                        className="pl-8 text-lg font-medium"
                        placeholder="Leave blank if same as bought price" 
                      />
                    </div>
                    <p className="text-xs text-slate-500">If it has grown or shrunk since purchase, enter the value today.</p>
                  </div>

              <Button type="submit" className="w-full mt-4" disabled={loading || !name}>
                {loading ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</>
                ) : (
                  <>{initialAsset ? 'Update Asset' : 'Save Asset'}</>
                )}
              </Button>
            </form>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
