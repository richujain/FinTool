import React, { useState } from 'react';
import { useVault } from '../../../context/VaultContext';
import { useAuth } from '../../../context/AuthContext';
import { Card, CardContent } from '../../ui/card';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '../../ui/sheet';
import { FileText, Plus, MoreVertical, Trash2, Edit2, AlertTriangle } from 'lucide-react';
import { ConfirmModal } from '../../ui/confirm-modal';

export default function LegacyNotesList() {
  const { legacyNotes, loading, addLegacyNote, updateLegacyNote, deleteLegacyNote } = useVault();
  const { isReadOnly } = useAuth();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [noteToDelete, setNoteToDelete] = useState(null);

  const [formData, setFormData] = useState({
    title: '',
    content: ''
  });

  const handleOpenEdit = (note) => {
    setEditingNote(note);
    setFormData({
      title: note.title,
      content: note.content
    });
    setIsSheetOpen(true);
  };

  const handleOpenAdd = () => {
    setEditingNote(null);
    setFormData({ title: '', content: '' });
    setIsSheetOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (editingNote) {
      await updateLegacyNote(editingNote.id, formData);
    } else {
      await addLegacyNote(formData);
    }
    setIsSheetOpen(false);
  };

  const handleDeleteClick = (note) => {
    setNoteToDelete(note);
    setIsConfirmOpen(true);
  };

  const confirmDelete = async () => {
    if (noteToDelete) {
      await deleteLegacyNote(noteToDelete.id);
      setNoteToDelete(null);
      setIsConfirmOpen(false);
    }
  };

  if (loading) return <div className="p-4 text-center">Loading notes...</div>;

  return (
    <div className="space-y-4">
      <div className="bg-amber-50 dark:bg-amber-500/10 border-l-4 border-amber-500 p-4 rounded-md mb-6">
        <div className="flex items-start">
          <AlertTriangle className="text-amber-500 mt-0.5 mr-3 shrink-0" size={20} />
          <div>
            <h4 className="text-sm font-semibold text-amber-800 dark:text-amber-400">Security Warning</h4>
            <p className="text-sm text-amber-700 dark:text-amber-500 mt-1">
              Do not store plaintext bank passwords, cryptocurrency seed phrases, or Social Security Numbers here. Use a dedicated password manager and store instructions on how to access it instead.
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <FileText className="text-indigo-500" size={20} />
          Secure Notes & Instructions
        </h3>
        
        <Button onClick={handleOpenAdd} size="sm" className={`gap-2 ${isReadOnly ? 'hidden' : ''}`}>
          <Plus size={16} /> Add Note
        </Button>
        <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
          <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
              <SheetHeader>
                <SheetTitle>{editingNote ? 'Edit Note' : 'Add Secure Note'}</SheetTitle>
              </SheetHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-6">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input 
                  id="title"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  placeholder="e.g. Will & Trust Location, Lawyer Info"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="content">Instructions</Label>
                <textarea
                  id="content"
                  required
                  rows={8}
                  className="flex w-full rounded-md border border-slate-300 bg-transparent px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-50 dark:focus:ring-slate-400 dark:focus:ring-offset-slate-900"
                  value={formData.content}
                  onChange={(e) => setFormData({...formData, content: e.target.value})}
                  placeholder="Write your secure instructions here..."
                />
              </div>

              <div className="pt-4">
                <Button type="submit" className="w-full">
                  {editingNote ? 'Update Note' : 'Save Note'}
                </Button>
              </div>
            </form>
          </SheetContent>
        </Sheet>
      </div>

      {legacyNotes.length === 0 ? (
        <Card className="bg-slate-50/50 dark:bg-slate-800/50 border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-10">
            <p className="text-slate-500 text-sm font-medium">No secure notes added yet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {legacyNotes.map(note => (
            <Card key={note.id} className="group relative overflow-hidden">
              <CardContent className="p-5">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-semibold text-lg">{note.title}</h4>
                  <div className="flex opacity-0 group-hover:opacity-100 transition-opacity">
                    {!isReadOnly && (
                      <>
                        <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(note)}>
                          <Edit2 size={16} className="text-slate-500" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteClick(note)}>
                          <Trash2 size={16} className="text-red-500" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
                <p className="text-slate-600 dark:text-slate-300 text-sm whitespace-pre-wrap mt-2">
                  {note.content}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={confirmDelete}
        title="Delete Note"
        message={`Are you sure you want to delete "${noteToDelete?.title}"? This cannot be undone.`}
        confirmText="Delete Note"
      />
    </div>
  );
}
