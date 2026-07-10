import React from 'react';
import { Card, CardContent } from '../ui/card';
import { Lock } from 'lucide-react';

export default function AccessRestricted({ message }) {
  return (
    <Card className="bg-slate-50/50 dark:bg-slate-800/50 border-dashed">
      <CardContent className="flex flex-col items-center justify-center py-10 text-center">
        <Lock size={32} className="text-slate-400 mb-2" />
        <p className="text-slate-700 dark:text-slate-200 text-base font-semibold mb-1">Access Restricted</p>
        <p className="text-slate-500 dark:text-slate-400 text-sm font-medium max-w-xs">
          {message || "The account owner hasn't shared this page with you. Ask them to update your access in Family Access."}
        </p>
      </CardContent>
    </Card>
  );
}
