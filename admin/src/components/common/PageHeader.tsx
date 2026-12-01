import type { BreadcrumbItem } from '@/types/common.types';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  className?: string;
}

/**
 * PageHeader component for consistent page headers across the admin panel
 */
export function PageHeader({ title, description, actions, breadcrumbs, className }: PageHeaderProps) {
  return (
    <div className={`flex items-start justify-between gap-4 ${className || ''}`}>
      <div className="space-y-1">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav className="flex items-center gap-2 text-sm text-muted-foreground">
            {breadcrumbs.map((breadcrumb, index) => (
              <span key={index} className="flex items-center gap-2">
                {breadcrumb.href ? (
                  <a href={breadcrumb.href} className="hover:text-foreground transition-colors">
                    {breadcrumb.label}
                  </a>
                ) : (
                  <span className="text-foreground font-medium">{breadcrumb.label}</span>
                )}
                {index < breadcrumbs.length - 1 && <span>/</span>}
              </span>
            ))}
          </nav>
        )}
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
