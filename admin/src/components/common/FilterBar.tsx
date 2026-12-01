/**
 * FilterBar Component
 * Advanced filter UI with chips and clear all functionality
 */

"use client";

import { X, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface FilterChip {
  label: string;
  value: string;
  onRemove: () => void;
}

interface FilterBarProps {
  chips: FilterChip[];
  onClearAll?: () => void;
  className?: string;
  children?: React.ReactNode;
}

export function FilterBar({
  chips,
  onClearAll,
  className,
  children,
}: FilterBarProps) {
  if (chips.length === 0 && !children) {
    return null;
  }

  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      <div className="flex items-center gap-1 text-sm text-muted-foreground">
        <Filter className="h-4 w-4" />
        <span>Filters:</span>
      </div>

      {children}

      {chips.map((chip, index) => (
        <Badge
          key={index}
          variant="secondary"
          className="flex items-center gap-1 px-2 py-1"
        >
          <span className="text-xs">{chip.label}</span>
          <button
            onClick={chip.onRemove}
            className="ml-1 hover:text-destructive transition-colors"
            aria-label={`Remove filter: ${chip.label}`}
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      ))}

      {chips.length > 1 && onClearAll && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onClearAll}
          className="text-xs h-7 px-2"
        >
          Clear All
        </Button>
      )}
    </div>
  );
}
