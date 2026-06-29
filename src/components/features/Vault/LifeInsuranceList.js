import React, { useState } from 'react';
import { useVault } from '../../../context/VaultContext';
import { useAuth } from '../../../context/AuthContext';
import { Card, CardContent } from '../../ui/card';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '../../ui/sheet';
import { Shield, Plus, MoreVertical, Trash2, Edit2, AlertCircle } from 'lucide-react';
import { ConfirmModal } from '../../ui/confirm-modal';

export default function LifeInsuranceList() {
  const { policies, loading, addPolicy, updatePolicy, deletePolicy } = useVault();
  const { isReadOnly } = useAuth();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [policyToDelete, setPolicyToDelete] = useState(null);

  const [formData, setFormData] = useState({
    provider: '',
    policyNumber: '',
    coverageAmount: '',
    premium: '',
    beneficiary: '',
    type: 'Term'
  });

  const handleOpenEdit = (policy) => {
    setEditingPolicy(policy);
    setFormData({
      provider: policy.provider,
      policyNumber: policy.policyNumber,
      coverageAmount: policy.coverageAmount,
      premium: policy.premium,
      beneficiary: policy.beneficiary,
      type: policy.type || 'Term'
    });
    setIsSheetOpen(true);
  };

  const handleOpenAdd = () => {
    setEditingPolicy(null);
    setFormData({
      provider: '',
      policyNumber: '',
      coverageAmount: '',
      premium: '',
      beneficiary: '',
      type: 'Term'
    });
    setIsSheetOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (editingPolicy) {
      await updatePolicy(editingPolicy.id, formData);
    } else {
      await addPolicy(formData);
    }
    setIsSheetOpen(false);
  };

  const handleDeleteClick = (policy) => {
    setPolicyToDelete(policy);
    setIsConfirmOpen(true);
  };

  const confirmDelete = async () => {
    if (policyToDelete) {
      await deletePolicy(policyToDelete.id);
      setPolicyToDelete(null);
      setIsConfirmOpen(false);
    }
  };

  if (loading) return <div className="p-4 text-center">Loading policies...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <Shield className="text-indigo-500" size={20} />
          Life Insurance {isReadOnly ? '(READ ONLY)' : ''}
        </h3>
        
        <Button onClick={handleOpenAdd} size="sm" className={`gap-2 ${isReadOnly ? 'hidden' : ''}`}>
          <Plus size={16} /> Add Policy
        </Button>
        <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
          <SheetContent side="right" className="w-full sm:max-w-md">
              <SheetHeader>
                <SheetTitle>{editingPolicy ? 'Edit Policy' : 'Add Policy'}</SheetTitle>
              </SheetHeader>
              <form onSubmit={handleSubmit} className="space-y-4 mt-6">
                <div className="space-y-2">
                <Label htmlFor="provider">Provider</Label>
                <Input 
                  id="provider"
                  required
                  value={formData.provider}
                  onChange={(e) => setFormData({...formData, provider: e.target.value})}
                  placeholder="e.g. State Farm, MetLife"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="policyNumber">Policy Number</Label>
                <Input 
                  id="policyNumber"
                  required
                  value={formData.policyNumber}
                  onChange={(e) => setFormData({...formData, policyNumber: e.target.value})}
                  placeholder="Policy ID"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="coverageAmount">Coverage ($)</Label>
                  <Input 
                    id="coverageAmount"
                    type="number"
                    required
                    value={formData.coverageAmount}
                    onChange={(e) => setFormData({...formData, coverageAmount: e.target.value})}
                    placeholder="500000"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="premium">Premium ($)</Label>
                  <Input 
                    id="premium"
                    type="number"
                    required
                    value={formData.premium}
                    onChange={(e) => setFormData({...formData, premium: e.target.value})}
                    placeholder="150"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="type">Policy Type</Label>
                <select
                  id="type"
                  className="flex h-10 w-full rounded-md border border-slate-300 bg-transparent px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-50 dark:focus:ring-slate-400 dark:focus:ring-offset-slate-900"
                  value={formData.type}
                  onChange={(e) => setFormData({...formData, type: e.target.value})}
                >
                  <option value="Term">Term Life</option>
                  <option value="Whole">Whole Life</option>
                  <option value="Universal">Universal Life</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="beneficiary">Beneficiary</Label>
                <Input 
                  id="beneficiary"
                  required
                  value={formData.beneficiary}
                  onChange={(e) => setFormData({...formData, beneficiary: e.target.value})}
                  placeholder="e.g. John Doe (100%)"
                />
              </div>

              <div className="pt-4">
                <Button type="submit" className="w-full">
                  {editingPolicy ? 'Update Policy' : 'Save Policy'}
                </Button>
              </div>
            </form>
          </SheetContent>
        </Sheet>
      </div>

      {policies.length === 0 ? (
        <Card className="bg-slate-50/50 dark:bg-slate-800/50 border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-10">
            <AlertCircle className="text-slate-400 mb-2" size={32} />
            <p className="text-slate-500 text-sm font-medium">No life insurance policies added yet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {policies.map(policy => (
            <Card key={policy.id} className="group relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500" />
              <CardContent className="p-5">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-semibold text-lg">{policy.provider}</h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{policy.type} Life • #{policy.policyNumber}</p>
                  </div>
                  <div className="flex opacity-0 group-hover:opacity-100 transition-opacity">
                    {!isReadOnly && (
                      <>
                        <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(policy)}>
                          <Edit2 size={16} className="text-slate-500" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteClick(policy)}>
                          <Trash2 size={16} className="text-red-500" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
                
                <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <p className="text-slate-500 dark:text-slate-400 text-xs">Coverage</p>
                    <p className="font-medium text-emerald-600 dark:text-emerald-400">${Number(policy.coverageAmount).toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400 text-xs">Premium</p>
                    <p className="font-medium">${Number(policy.premium).toLocaleString()}</p>
                  </div>
                  <div className="col-span-2 mt-2">
                    <p className="text-slate-500 dark:text-slate-400 text-xs">Beneficiary</p>
                    <p className="font-medium">{policy.beneficiary}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={confirmDelete}
        title="Delete Policy"
        message={`Are you sure you want to delete the policy from ${policyToDelete?.provider}? This cannot be undone.`}
        confirmText="Delete Policy"
      />
    </div>
  );
}
