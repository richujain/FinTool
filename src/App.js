import { AppProvider } from './context/AppContext';
import { AppLayout } from './components/layout/AppLayout';
import './App.css';

function App() {
  return (
    <AppProvider>
      <AppLayout>
        <div className="flex flex-col items-center justify-center h-full space-y-4">
          <h1 className="text-4xl font-bold text-center">Ready to track your money?</h1>
          <p className="text-muted-foreground text-center">
            Add your first transaction to see your dashboard come to life.
          </p>
        </div>
      </AppLayout>
    </AppProvider>
  );
}

export default App;
