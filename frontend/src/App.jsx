// src/App.jsx
import { useState } from 'react';
import { WorkspaceProvider } from './context/WorkspaceContext';
import WorkspaceSelector from './components/WorkspaceSelector';
import TransactionList from './components/TransactionList';
import TransactionForm from './components/TransactionForm';

export default function App() {
  const [refreshKey, setRefreshKey] = useState(0);

  const handleTransactionCreated = () => {
    setRefreshKey((prev) => prev + 1);
  };

  return (
    <WorkspaceProvider>
      <main className="max-w-3xl mx-auto p-6 space-y-6">
        <h1 className="text-2xl font-bold">Quản lý tài chính</h1>
        <WorkspaceSelector />
        <TransactionList refreshKey={refreshKey} />
        <TransactionForm onCreated={handleTransactionCreated} />
      </main>
    </WorkspaceProvider>
  );
}