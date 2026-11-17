import { useEffect } from 'react';

export function usePageTitle(title: string) {
  useEffect(() => {
    const rawName = localStorage.getItem('shaheen_store_name');
    const storeName = (!rawName || rawName.toLowerCase().includes('shaheen')) ? 'Distributor Management System' : rawName;
    document.title = `${title} | ${storeName}`;
  }, [title]);
}
