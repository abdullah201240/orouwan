"use client";
import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Edit, Tag, Calendar, Eye, FolderTree } from 'lucide-react';
import { subcategoriesService } from '@/services/subcategories.service';
import type { Subcategory } from '@/types';

export default function ViewSubcategoryPage() {
  const router = useRouter();
  const params = useParams();
  const subcategoryId = params.id as string;
  
  const [subcategory, setSubcategory] = useState<Subcategory | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load subcategory data
  const loadSubcategory = useCallback(async () => {
    try {
      const data = await subcategoriesService.getSubcategory(subcategoryId);
      if (data) {
        setSubcategory(data);
      } else {
        setSubcategory(null);
      }
    } catch (error) {
      setSubcategory(null);
    } finally {
      setIsLoading(false);
    }
  }, [subcategoryId]);

  useEffect(() => {
    loadSubcategory();
  }, [loadSubcategory]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'draft':
        return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      case 'inactive':
        return 'bg-red-500/10 text-red-500 border-red-500/20';
      default:
        return 'bg-muted text-muted-foreground border-muted';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Loading subcategory...</p>
        </div>
      </div>
    );
  }

  if (!subcategory) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <FolderTree className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Subcategory Not Found</h2>
          <p className="text-sm text-muted-foreground mb-4">
            The subcategory you&apos;re looking for doesn&apos;t exist.
          </p>
          <Button onClick={() => router.push('/subcategories')}>
            Back to Subcategories
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            className="h-10 w-10 hover:bg-muted/50"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight">{subcategory.name}</h1>
              <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(subcategory.status)}`}>
                {subcategory.status.charAt(0).toUpperCase() + subcategory.status.slice(1)}
              </span>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Subcategory details and information
            </p>
          </div>
        </div>

        <Button
          variant="default"
          className="gap-2"
          onClick={() => router.push(`/subcategories/${subcategory.id}/edit`)}
        >
          <Edit className="h-4 w-4" />
          Edit Subcategory
        </Button>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Main Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Information */}
          <div className="rounded-xl bg-card p-6 lg:p-8 space-y-6">
            <h2 className="text-lg font-semibold tracking-tight flex items-center gap-2">
              <Eye className="h-5 w-5 text-muted-foreground" />
              Basic Information
            </h2>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Subcategory Name
                </label>
                <p className="mt-1 text-base font-medium">{subcategory.name}</p>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Parent Category
                </label>
                <div className="mt-1">
                  <Badge variant="outline" className="text-sm">{subcategory.category?.name || 'Unknown'}</Badge>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Slug
                </label>
                <div className="mt-1">
                  <code className="inline-block px-3 py-1.5 rounded-md bg-muted/50 text-sm font-mono">
                    /categories/{subcategory.category?.slug || 'unknown'}/{subcategory.slug}
                  </code>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Description
                </label>
                <p className="mt-1 text-base leading-relaxed text-muted-foreground whitespace-pre-line">
                  {subcategory.description || 'No description provided.'}
                </p>
              </div>
            </div>
          </div>

          {/* SEO Information */}
          <div className="rounded-xl bg-card p-6 lg:p-8 space-y-6">
            <h2 className="text-lg font-semibold tracking-tight">SEO Information</h2>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Page Title
                </label>
                <p className="mt-1 text-base font-medium">{subcategory.pageTitle || 'Not set'}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {subcategory.pageTitle ? `${subcategory.pageTitle.length} characters` : 'Will use subcategory name if empty'}
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Preview URL
                </label>
                <div className="mt-1">
                  <code className="inline-block px-3 py-1.5 rounded-md bg-muted/50 text-sm font-mono">
                    https://orouwan.com/categories/{subcategory.category?.slug || 'unknown'}/{subcategory.slug}
                  </code>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Sidebar */}
        <div className="space-y-6">
          {/* Subcategory Image */}
          <div className="rounded-xl bg-card p-6 space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Subcategory Image
            </h3>
            {subcategory.image ? (
              <div className="relative aspect-square rounded-lg overflow-hidden bg-muted">
                <Image
                  src={subcategory.image}
                  alt={subcategory.name}
                  fill
                  sizes="(max-width: 1024px) 100vw, 400px"
                  className="object-cover"
                />
              </div>
            ) : (
              <div className="aspect-square rounded-lg bg-muted/50 flex items-center justify-center">
                <Tag className="h-12 w-12 text-muted-foreground/50" />
              </div>
            )}
          </div>

          {/* Statistics */}
          <div className="rounded-xl bg-card p-6 space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Statistics
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between py-2 border-b border-muted/30">
                <span className="text-sm text-muted-foreground">Created</span>
                <span className="text-sm font-medium">{formatDate(subcategory.createdAt)}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-muted/30">
                <span className="text-sm text-muted-foreground">Status</span>
                <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${getStatusColor(subcategory.status)}`}>
                  {subcategory.status.charAt(0).toUpperCase() + subcategory.status.slice(1)}
                </span>
              </div>
            </div>
          </div>

          {/* Metadata */}
          <div className="rounded-xl bg-card p-6 space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Metadata
            </h3>
            <div className="space-y-3">
              <div className="py-2 border-b border-muted/30">
                <p className="text-xs text-muted-foreground mb-1">Created At</p>
                <p className="text-sm font-medium">{formatDate(subcategory.createdAt)}</p>
              </div>
              <div className="py-2">
                <p className="text-xs text-muted-foreground mb-1">Last Updated</p>
                <p className="text-sm font-medium">{subcategory.updatedAt ? formatDate(subcategory.updatedAt) : 'N/A'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
