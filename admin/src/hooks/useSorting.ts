import { useState, useCallback } from 'react';

interface UseSortingProps<T = string> {
  initialSortBy?: keyof T | string;
  initialOrder?: 'asc' | 'desc';
}

interface UseSortingReturn<T> {
  sortBy: keyof T | string;
  sortOrder: 'asc' | 'desc';
  handleSort: (column: keyof T | string) => void;
  clearSort: () => void;
  isSorted: (column: keyof T | string) => boolean;
  getSortDirection: (column: keyof T | string) => 'asc' | 'desc' | null;
}

/**
 * Custom hook for managing sort state
 * Provides column sorting with toggle between asc/desc
 */
export function useSorting<T = string>({
  initialSortBy,
  initialOrder = 'asc',
}: UseSortingProps<T> = {}): UseSortingReturn<T> {
  const [sortBy, setSortBy] = useState<keyof T | string>(initialSortBy || ('' as keyof T));
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>(initialOrder);

  const handleSort = useCallback((column: keyof T | string) => {
    if (sortBy === column) {
      // Toggle order if same column
      setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      // Set new column with ascending order
      setSortBy(column);
      setSortOrder('asc');
    }
  }, [sortBy]);

  const clearSort = useCallback(() => {
    setSortBy('' as keyof T);
    setSortOrder('asc');
  }, []);

  const isSorted = useCallback((column: keyof T | string) => {
    return sortBy === column;
  }, [sortBy]);

  const getSortDirection = useCallback((column: keyof T | string) => {
    return sortBy === column ? sortOrder : null;
  }, [sortBy, sortOrder]);

  return {
    sortBy,
    sortOrder,
    handleSort,
    clearSort,
    isSorted,
    getSortDirection,
  };
}
