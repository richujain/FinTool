// Utility to export transactions to a CSV file

export function generateCSV(transactions, categories, accounts, fileName = 'transactions.csv') {
  if (!transactions || transactions.length === 0) return;

  // CSV Headers
  const headers = ['Date', 'Type', 'Amount', 'Category', 'Account', 'Description', 'Receipt URL'];

  // Map data to rows
  const rows = transactions.map(tx => {
    const category = categories.find(c => c.id === tx.categoryId)?.name || 'Unknown';
    const account = accounts.find(a => a.id === tx.accountId)?.name || 'Unknown';
    
    return [
      tx.date,
      tx.type,
      tx.type === 'expense' ? `-${tx.amount}` : tx.amount,
      `"${category}"`, // Quote strings that might contain commas
      `"${account}"`,
      `"${tx.description || ''}"`,
      `"${tx.receiptUrl || ''}"`
    ];
  });

  // Combine headers and rows
  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.join(','))
  ].join('\n');

  // Create a Blob and trigger download
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', fileName);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
