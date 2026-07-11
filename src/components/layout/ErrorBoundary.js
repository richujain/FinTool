import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';
import { Button } from '../ui/button';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // Matches this codebase's universal convention: log first, then safe fallback.
    // No error-reporting/telemetry service exists in this app — nothing further to wire up.
    console.error('Uncaught render error', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="min-h-screen flex flex-col items-center justify-center px-4 text-center bg-white dark:bg-slate-950"
        >
          <div className="w-16 h-16 mb-4 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
            <AlertTriangle size={32} className="text-slate-400 dark:text-slate-500" />
          </div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
            Something went sideways
          </h1>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 max-w-sm mb-8">
            This page hit a snag. Reloading usually fixes it — your data is safe.
          </p>
          <Button variant="default" size="lg" onClick={() => window.location.reload()}>
            Reload page
          </Button>
        </motion.div>
      );
    }

    return this.props.children;
  }
}
