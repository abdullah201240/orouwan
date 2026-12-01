import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { clsx } from 'clsx';
import { ArrowUpRight, ArrowDownRight, Minus, type LucideIcon } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: string | number;
  change?: string;
  trend?: 'up' | 'down' | 'neutral';
  icon?: LucideIcon;
  description?: string;
  className?: string;
  prefix?: string;
  suffix?: string;
  isLoading?: boolean;
}

export default function KPICard({
  title,
  value,
  change,
  trend = 'neutral',
  icon: Icon,
  description,
  className,
  prefix,
  suffix,
  isLoading = false,
}: KPICardProps) {
  const TrendIcon = {
    up: ArrowUpRight,
    down: ArrowDownRight,
    neutral: Minus,
  }[trend];

  const trendColors = {
    up: 'text-green-600 dark:text-green-400',
    down: 'text-red-600 dark:text-red-400',
    neutral: 'text-muted-foreground',
  };

  const trendBgColors = {
    up: 'bg-green-50 dark:bg-green-950/20',
    down: 'bg-red-50 dark:bg-red-950/20',
    neutral: 'bg-muted/50',
  };

  return (
    <div 
      className={clsx(
        'rounded-lg bg-muted/30 p-3 transition-all duration-200 hover:bg-muted/50',
        'border-0 shadow-none ring-0',
        '[&>div]:border-0 [&>div]:shadow-none',
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium tracking-wide text-muted-foreground mb-1.5">{title}</p>
          <div className="flex items-baseline gap-1">
            {prefix && <span className="text-[11px] font-medium text-muted-foreground">{prefix}</span>}
            <span className="text-xl font-bold tracking-tight leading-none">{value}</span>
            {suffix && <span className="text-[11px] font-medium text-muted-foreground">{suffix}</span>}
          </div>
          {(change || description) && (
            <div className="mt-1 flex items-center gap-1">
              {change && (
                <div className="flex items-center gap-0.5">
                  <TrendIcon className={clsx('h-3 w-3', trendColors[trend])} />
                  <span className={clsx('text-[10px] font-semibold', trendColors[trend])}>
                    {change}
                  </span>
                </div>
              )}
              {description && (
                <span className="text-[10px] text-muted-foreground">{description}</span>
              )}
            </div>
          )}
        </div>
        {Icon && (
          <div className={clsx('flex h-7 w-7 shrink-0 items-center justify-center rounded-md', trendBgColors[trend])}>
            <Icon className="h-3.5 w-3.5 text-muted-foreground" />
          </div>
        )}
      </div>
    </div>
  );
}
