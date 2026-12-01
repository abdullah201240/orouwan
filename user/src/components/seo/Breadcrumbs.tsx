'use client';

/**
 * Breadcrumbs Component with JSON-LD Schema
 * Renders visual breadcrumbs and structured data for SEO
 * Tracks breadcrumb clicks for analytics
 */

import Link from 'next/link';
import { ChevronRight, Home } from 'lucide-react';
import { generateBreadcrumbSchema } from '@/lib/seo-schema';
import { trackBreadcrumbClick } from '@/components/seo/DataLayer';

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
}

export default function Breadcrumbs({ items, className = '' }: BreadcrumbsProps) {
  // Add Home as first item
  const allItems = [
    { label: 'Home', href: '/' },
    ...items,
  ];

  // Generate JSON-LD schema
  const schema = generateBreadcrumbSchema(
    allItems.map((item) => ({
      name: item.label,
      url: item.href ? `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001'}${item.href}` : '',
    }))
  );

  // Handle breadcrumb click tracking
  const handleBreadcrumbClick = () => {
    // Convert to tracking format (href -> url)
    const trackingPath = allItems
      .filter(item => item.href) // Only track items with URLs
      .map(item => ({
        label: item.label,
        url: item.href!,
      }));
    
    trackBreadcrumbClick(trackingPath);
  };

  return (
    <>
      {/* JSON-LD Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema),
        }}
      />

      {/* Visual Breadcrumbs */}
      <nav aria-label="Breadcrumb" className={`flex items-center gap-1 text-sm ${className}`}>
        {allItems.map((item, index) => {
          const isLast = index === allItems.length - 1;

          return (
            <div key={item.href || item.label} className="flex items-center gap-1">
              {/* Separator */}
              {index > 0 && (
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              )}

              {/* Item */}
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  onClick={handleBreadcrumbClick}
                  className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {index === 0 && <Home className="h-4 w-4" />}
                  <span>{item.label}</span>
                </Link>
              ) : (
                <span
                  className={`flex items-center gap-1 ${
                    isLast ? 'text-foreground font-medium' : 'text-muted-foreground'
                  }`}
                  aria-current={isLast ? 'page' : undefined}
                >
                  {index === 0 && <Home className="h-4 w-4" />}
                  <span>{item.label}</span>
                </span>
              )}
            </div>
          );
        })}
      </nav>
    </>
  );
}
