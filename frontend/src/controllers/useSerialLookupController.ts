import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { InventoryModel } from '../models';

export function useSerialLookupController() {
  const { canViewProfit } = useAuth();
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [showScanner, setShowScanner] = useState(false);

  const handleSearch = async (serial?: string) => {
    const searchQuery = (serial ?? query).trim();
    if (!searchQuery) return;

    setLoading(true);
    setNotFound(false);
    setResult(null);
    setSearched(true);

    try {
      const data = await InventoryModel.serialLookup(searchQuery);
      setResult(data);
      setNotFound(false);
    } catch (error: any) {
      if (error?.response?.status === 404) {
        setNotFound(true);
      }
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const handleScanResult = (code: string) => {
    setQuery(code);
    setShowScanner(false);
    handleSearch(code);
  };

  return {
    canViewProfit,
    query,
    setQuery,
    result,
    loading,
    searched,
    notFound,
    showScanner,
    setShowScanner,
    handleSearch,
    handleKeyDown,
    handleScanResult,
  };
}

export type SerialLookupController = ReturnType<typeof useSerialLookupController>;
