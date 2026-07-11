import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useVault } from '../../../context/VaultContext';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { PERMISSION_KEYS, PAGE_LABELS, mergePermissions } from '../../../lib/permissions';
import { Card, CardContent } from '../../ui/card';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { Switch } from '../../ui/switch';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '../../ui/sheet';
import { ConfirmModal } from '../../ui/confirm-modal';
import { Users, Plus, Trash2, Mail, Clock, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';

export default function FamilyAccessList() {
  const { familyMembers, loading, inviteDependent, removeDependent, updatePermissions } = useVault();
  const { isReadOnly } = useAuth();
  const { addToast } = useToast();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [invitePermissions, setInvitePermissions] = useState(mergePermissions());
  const [memberToDelete, setMemberToDelete] = useState(null);
  const [isRemoving, setIsRemoving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (email) {
      await inviteDependent(email, invitePermissions);
      setEmail('');
      setInvitePermissions(mergePermissions());
      setIsSheetOpen(false);
    }
  };

  const confirmRemoveMember = async () => {
    setIsRemoving(true);
    try {
      await removeDependent(memberToDelete.dependentEmail);
      addToast({ message: 'Family member removed.', duration: 3000 });
      setMemberToDelete(null);
    } catch (err) {
      addToast({ message: "Couldn't remove family member — please try again.", duration: 4000 });
    } finally {
      setIsRemoving(false);
    }
  };

  if (loading) return <div className="p-4 text-center">Loading family access...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <Users className="text-indigo-500" size={20} />
          Family Access {isReadOnly ? '(READ ONLY)' : ''}
        </h3>
        
        {!isReadOnly && (
          <Button onClick={() => setIsSheetOpen(true)} size="sm" className="gap-2">
            <Plus size={16} /> Invite Member
          </Button>
        )}
        <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
          <SheetContent side="right" className="w-full sm:max-w-md">
            <SheetHeader>
              <SheetTitle>Invite Family Member</SheetTitle>
            </SheetHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-6">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input 
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="dependent@example.com"
                />
                <p className="text-xs text-slate-500">
                  They will be able to view your Vault by signing in with this email.
                </p>
              </div>

              <div className="space-y-2">
                <Label>Page Access</Label>
                <p className="text-xs text-slate-500">
                  Choose what they can see. You can change this anytime, before or after they accept.
                </p>
                <div className="bg-slate-50/50 dark:bg-slate-800/50 rounded-lg p-3 space-y-2">
                  {PERMISSION_KEYS.map(key => (
                    <div key={key} className="flex items-center justify-between">
                      <p className="text-sm font-medium">{PAGE_LABELS[key]}</p>
                      <Switch
                        checked={invitePermissions[key]}
                        onCheckedChange={(checked) =>
                          setInvitePermissions(prev => ({ ...prev, [key]: Boolean(checked) }))
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4">
                <Button type="submit" className="w-full">
                  Send Invite
                </Button>
              </div>
            </form>
          </SheetContent>
        </Sheet>
      </div>

      {familyMembers.length === 0 ? (
        <Card className="bg-slate-50/50 dark:bg-slate-800/50 border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-10">
            <Mail className="text-slate-400 mb-2" size={32} />
            <p className="text-slate-500 text-sm font-medium">No family members invited yet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 items-start">
          {familyMembers.map(member => (
            <Card key={member.id} className="group relative overflow-hidden self-start">
              <div className={`absolute top-0 left-0 w-1 h-full ${member.status === 'accepted' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              <CardContent className="p-5">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-semibold text-base">{member.dependentEmail}</h4>
                    <div className="flex items-center gap-1.5 mt-1">
                      {member.status === 'accepted' ? (
                        <>
                          <CheckCircle2 size={14} className="text-emerald-500" />
                          <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Accepted</span>
                        </>
                      ) : (
                        <>
                          <Clock size={14} className="text-amber-500" />
                          <span className="text-xs font-medium text-amber-600 dark:text-amber-400">Pending</span>
                        </>
                      )}
                    </div>
                  </div>
                  {!isReadOnly && (
                    <div className="flex items-center">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setExpandedId(expandedId === member.id ? null : member.id)}
                      >
                        {expandedId === member.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setMemberToDelete(member)} className="opacity-0 group-hover:opacity-100 transition-opacity">
                        <Trash2 size={16} className="text-red-500" />
                      </Button>
                    </div>
                  )}
                </div>

                <AnimatePresence>
                  {expandedId === member.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="bg-slate-50/50 dark:bg-slate-800/50 rounded-lg p-3 mt-3 space-y-2"
                    >
                      {PERMISSION_KEYS.map(key => {
                        const currentPermissions = mergePermissions(member.permissions);
                        const isEnabled = currentPermissions[key];
                        return (
                          <div key={key} className="flex items-center justify-between">
                            <div>
                              <p className="text-sm font-medium">{PAGE_LABELS[key]}</p>
                              {!isEnabled && (
                                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                  Hidden from {member.dependentEmail}'s menu
                                </p>
                              )}
                            </div>
                            <Switch
                              checked={isEnabled}
                              onCheckedChange={async (checked) => {
                                try {
                                  await updatePermissions(member.id, { ...mergePermissions(member.permissions), [key]: Boolean(checked) });
                                } catch (err) {
                                  addToast({ message: "Couldn't update access — please try again." });
                                }
                              }}
                            />
                          </div>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmModal
        isOpen={!!memberToDelete}
        onClose={() => setMemberToDelete(null)}
        onConfirm={confirmRemoveMember}
        title="Remove Family Member"
        message={`Are you sure you want to remove ${memberToDelete?.dependentEmail}? They will lose access to your Vault immediately.`}
        confirmText="Remove"
        isDestructive={true}
        isLoading={isRemoving}
      />
    </div>
  );
}
