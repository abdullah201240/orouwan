/**
 * DataTable Component
 * Advanced data table with sorting, filtering, and selection
 * Replaces inline table implementations across all pages
 */

"use client";

import { useState } from 'react';
import { ArrowUp, ArrowDown, ArrowUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Column, SortConfig } from '@/types/common.types';

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  sortConfig?: SortConfig;
  onSort?: (key: keyof T) => void;
  isLoading?: boolean;
  emptyMessage?: string;
  className?: string;
  rowKey?: keyof T;
  onRowClick?: (row: T) => void;
}

export function DataTable<T extends Record<string, unknown>>({
  data,
  columns,
  sortConfig,
  onSort,
  isLoading = false,
  emptyMessage = 'No data available',
  className,
  rowKey = 'id' as keyof T,
  onRowClick,
}: DataTableProps<T>) {
  const [hoveredRow, setHoveredRow] = useState<string | null>(null);

  const renderSortIcon = (column: Column<T>) => {
    if (!column.sortable) return null;

    const isActive = sortConfig?.key === column.key;
    const isAsc = sortConfig?.order === 'asc';

    if (!isActive) {
      return <ArrowUpDown className="h-4 w-4 ml-1" />;
    }

    return isAsc ? (
      <ArrowUp className="h-4 w-4 ml-1" />
    ) : (
      <ArrowDown className="h-4 w-4 ml-1" />
    );
  };

  const handleSort = (column: Column<T>) => {
    if (column.sortable && onSort) {
      onSort(column.key);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center gap-2 text-muted-foreground">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <span>Loading data...</span>
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="h-12 w-12 text-muted-foreground/50 mb-2">📊</div>
        <p className="text-sm text-muted-foreground">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={cn('overflow-x-auto', className)}>
      <table className="w-full">
        <thead className="bg-muted/50">
          <tr>
            {columns.map((column) => (
              <th
                key={String(column.key)}
                className={cn(
                  'text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider',
                  column.sortable && 'cursor-pointer hover:bg-muted/70 transition-colors',
                  column.hidden && 'hidden',
                  column.className
                )}
                onClick={() => handleSort(column)}
              >
                <div className="flex items-center">
                  {column.header}
                  {renderSortIcon(column)}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, rowIndex) => {
            const rowKeyValue = String(row[rowKey] ?? rowIndex);
            return (
              <tr
                key={rowKeyValue}
                className={cn(
                  'border-t transition-colors',
                  onRowClick && 'cursor-pointer',
                  hoveredRow === rowKeyValue ? 'bg-muted/30' : 'hover:bg-muted/20'
                )}
                onClick={() => onRowClick?.(row)}
                onMouseEnter={() => setHoveredRow(rowKeyValue)}
                onMouseLeave={() => setHoveredRow(null)}
              >
                {columns.map((column) => (
                  <td
                    key={String(column.key)}
                    className={cn(
                      'py-3 px-4',
                      column.hidden && 'hidden',
                      column.cellClassName
                    )}
                  >
                    {column.render
                      ? column.render(row)
                      : String(row[column.key] ?? '')}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
