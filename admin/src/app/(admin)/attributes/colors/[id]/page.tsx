"use client";
import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Edit, Palette, Calendar, Eye, Loader2 } from 'lucide-react';
import { colorsService } from '@/services/colors.service';
import type { Color } from '@/types';
import Swal from 'sweetalert2';

export default function ViewColorPage() {
  const router = useRouter();
  const params = useParams();
  const colorId = params.id as string;
  
  const [color, setColor] = useState<Color | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadColor = useCallback(async () => {
    if (!colorId) {
      Swal.fire({
        title: 'Error!',
        text: 'Color ID is missing',
        icon: 'error',
        confirmButtonColor: '#2563eb',
      }).then(() => {
        router.push('/attributes/colors');
      });
      return;
    }

    setIsLoading(true);
    try {
      const data = await colorsService.getColor(colorId);
      
      if (!data) {
        Swal.fire({
          title: 'Error!',
          text: 'Color not found',
          icon: 'error',
          confirmButtonColor: '#2563eb',
        }).then(() => {
          router.push('/attributes/colors');
        });
        return;
      }

      setColor(data);
    } catch (error) {
      Swal.fire({
        title: 'Error!',
        text: 'Failed to load color data',
        icon: 'error',
        confirmButtonColor: '#2563eb',
      });
    } finally {
      setIsLoading(false);
    }
  }, [colorId, router]);

  useEffect(() => {
    loadColor();
  }, [loadColor]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'draft': return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      case 'inactive': return 'bg-red-500/10 text-red-500 border-red-500/20';
      default: return 'bg-muted text-muted-foreground border-muted';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Loading color...</p>
        </div>
      </div>
    );
  }

  if (!color) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <div className="text-center">
          <Palette className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Color Not Found</h2>
          <p className="text-sm text-muted-foreground mb-4">The color you&apos;re looking for doesn&apos;t exist.</p>
          <Button onClick={() => router.push('/attributes/colors')}>Back to Colors</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()} className="h-10 w-10 hover:bg-muted/50">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight">{color.name}</h1>
              <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(color.status)}`}>
                {color.status.charAt(0).toUpperCase() + color.status.slice(1)}
              </span>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">Color details and information</p>
          </div>
        </div>

        <Button variant="default" className="gap-2" onClick={() => router.push(`/attributes/colors/${color.id}/edit`)}>
          <Edit className="h-4 w-4" />
          Edit Color
        </Button>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl bg-card p-6 lg:p-8 space-y-6">
            <h2 className="text-lg font-semibold tracking-tight flex items-center gap-2">
              <Eye className="h-5 w-5 text-muted-foreground" />
              Basic Information
            </h2>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Color Name</label>
                <p className="mt-1 text-base font-medium">{color.name}</p>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Hex Code</label>
                <div className="mt-2 flex items-center gap-3">
                  <div className="h-12 w-12 rounded-lg border border-muted/30" style={{ backgroundColor: color.hexCode }} />
                  <code className="inline-block px-3 py-1.5 rounded-md bg-muted/50 text-sm font-mono">{color.hexCode}</code>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Slug</label>
                <div className="mt-1">
                  <code className="inline-block px-3 py-1.5 rounded-md bg-muted/50 text-sm font-mono">/colors/{color.slug}</code>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Description</label>
                <p className="mt-1 text-base leading-relaxed text-muted-foreground whitespace-pre-line">
                  {color.description || 'No description provided.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Statistics */}
          <div className="rounded-xl bg-card p-6 space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Statistics</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between py-2 border-b border-muted/30">
                <span className="text-sm text-muted-foreground">Status</span>
                <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${getStatusColor(color.status)}`}>
                  {color.status.charAt(0).toUpperCase() + color.status.slice(1)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-muted/30">
                <span className="text-sm text-muted-foreground">Sort Order</span>
                <span className="text-lg font-bold">{color.sortOrder}</span>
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
                <p className="text-sm font-medium">{formatDate(color.createdAt)}</p>
              </div>
              <div className="py-2">
                <p className="text-xs text-muted-foreground mb-1">Last Updated</p>
                <p className="text-sm font-medium">{color.updatedAt ? formatDate(color.updatedAt) : 'N/A'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
