import { useState, useCallback } from 'react';

interface UseFiltersProps<T> {
  initialFilters: Partial<T>;
  onFilterChange?: (filters: T) => void;
}

interface UseFiltersReturn<T> {
  filters: Partial<T>;
  setFilter: <K extends keyof T>(key: K, value: T[K]) => void;
  setFilters: (newFilters: Partial<T>) => void;
  resetFilters: () => void;
  activeFilterCount: number;
}

/**
 * Custom hook for managing filter state
 * Provides type-safe filter management with callback support
 */
export function useFilters<T>({
  initialFilters,
  onFilterChange,
}: UseFiltersProps<T>): UseFiltersReturn<T> {
  const [filters, setFiltersState] = useState<Partial<T>>(initialFilters);

  const setFilter = useCallback(<K extends keyof T>(key: K, value: T[K]) => {
    setFiltersState(prev => {
      const newFilters = { ...prev, [key]: value };
      onFilterChange?.(newFilters as T);
      return newFilters;
    });
  }, [onFilterChange]);

  const setFilters = useCallback((newFilters: Partial<T>) => {
    setFiltersState(prev => {
      const merged = { ...prev, ...newFilters };
      onFilterChange?.(merged as T);
      return merged;
    });
  }, [onFilterChange]);

  const resetFilters = useCallback(() => {
    setFiltersState(initialFilters);
    onFilterChange?.(initialFilters as T);
  }, [initialFilters, onFilterChange]);

  const activeFilterCount = Object.values(filters).filter(
    value => value !== undefined && value !== '' && value !== 'all'
  ).length;

  return {
    filters,
    setFilter,
    setFilters,
    resetFilters,
    activeFilterCount,
  };
}
