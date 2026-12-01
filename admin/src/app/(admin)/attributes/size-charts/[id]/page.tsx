'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Swal from 'sweetalert2';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Edit, Loader2 } from 'lucide-react';
import { sizeChartsService } from '@/services/size-charts.service';
import type { SizeChart } from '@/types';

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function ViewSizeChartPage() {
  const router = useRouter();
  const params = useParams();
  const sizeChartId = params.id as string | undefined;
  
  const [sizeChart, setSizeChart] = useState<SizeChart | null>(null);
  const [loading, setLoading] = useState(true);
  const hasLoadedRef = useRef(false);

  const loadSizeChart = useCallback(async () => {
    if (!sizeChartId) {
      Swal.fire({
        title: 'Error!',
        text: 'Size chart ID is missing',
        icon: 'error',
        confirmButtonColor: '#2563eb',
      }).then(() => {
        router.push('/attributes/size-charts');
      });
      return;
    }

    setLoading(true);
    try {
      const data = await sizeChartsService.getSizeChart(sizeChartId);
      if (data) {
        setSizeChart(data);
      } else {
        Swal.fire({
          title: 'Not Found',
          text: 'Size chart not found',
          icon: 'error',
          confirmButtonColor: '#2563eb',
        }).then(() => {
          router.push('/attributes/size-charts');
        });
      }
    } catch{
      Swal.fire({
        title: 'Error!',
        text: 'Failed to load size chart',
        icon: 'error',
        confirmButtonColor: '#2563eb',
      });
    } finally {
      setLoading(false);
    }
  }, [sizeChartId, router]);

  useEffect(() => {
    if (!hasLoadedRef.current) {
      hasLoadedRef.current = true;
      loadSizeChart();
    }
  }, [loadSizeChart]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!sizeChart) {
    return null;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={sizeChart.name}
        description="Size chart details"
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => router.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <Button onClick={() => router.push(`/attributes/size-charts/${sizeChart.id}/edit`)}>
              <Edit className="w-4 h-4 mr-2" />
              Edit
            </Button>
          </div>
        }
      />

      {/* Basic Info */}
      <div className="bg-card border rounded-lg p-6 space-y-4">
        <h3 className="text-lg font-semibold">Basic Information</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Name</p>
            <p className="text-sm">{sizeChart.name}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Slug</p>
            <p className="text-sm font-mono bg-muted px-2 py-1 rounded inline-block">{sizeChart.slug}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Unit</p>
            <p className="text-sm">
              {sizeChart.unit === 'both' ? 'CM & INCH' : sizeChart.unit.toUpperCase()}
            </p>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Status</p>
            <StatusBadge status={sizeChart.status} type="product" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Category</p>
            <p className="text-sm">{sizeChart.category?.name || '—'}</p>
          </div>
          {sizeChart.description && (
            <div className="md:col-span-2">
              <p className="text-sm font-medium text-muted-foreground">Description</p>
              <p className="text-sm">{sizeChart.description}</p>
            </div>
          )}
        </div>
      </div>

      {/* Measurements */}
      <div className="bg-card border rounded-lg p-6 space-y-4">
        <h3 className="text-lg font-semibold">Measurements</h3>
        <div className="flex flex-wrap gap-2">
          {sizeChart.measurements.map((measurement, index) => (
            <span
              key={index}
              className="px-3 py-1 bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 rounded-full text-sm font-medium capitalize"
            >
              {measurement}
            </span>
          ))}
        </div>
      </div>

      {/* Sizes Table */}
      <div className="bg-card border rounded-lg p-6 space-y-4">
        <h3 className="text-lg font-semibold">Size Measurements</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2 px-3 font-semibold">Size</th>
                {sizeChart.measurements.map((measurement, index) => (
                  <th key={index} className="text-left py-2 px-3 font-semibold capitalize">
                    {measurement}
                    {sizeChart.unit === 'both' && (
                      <span className="block text-xs font-normal text-muted-foreground">(cm / inch)</span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sizeChart.sizes.map((sizeRow, index) => {
                const sizeValue = sizeRow as Record<string, unknown>;
                return (
                  <tr key={index} className="border-b">
                    <td className="py-2 px-3 font-semibold">{sizeValue.size as string}</td>
                    {sizeChart.measurements.map((measurement, mIndex) => {
                      const measurementValue = sizeValue[measurement];
                      
                      if (sizeChart.unit === 'both' && typeof measurementValue === 'object' && measurementValue !== null) {
                        const cm = (measurementValue as { cm?: string | number })?.cm;
                        const inch = (measurementValue as { inch?: string | number })?.inch;
                        return (
                          <td key={mIndex} className="py-2 px-3">
                            {cm || inch ? (
                              <div className="space-y-1">
                                {cm && <div>{cm} cm</div>}
                                {inch && <div>{inch}&Prime;</div>}
                              </div>
                            ) : (
                              '—'
                            )}
                          </td>
                        );
                      }
                      
                      return (
                        <td key={mIndex} className="py-2 px-3">
                          {measurementValue ? String(measurementValue) : '—'}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Metadata */}
      <div className="bg-card border rounded-lg p-6 space-y-4">
        <h3 className="text-lg font-semibold">Metadata</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Created At</p>
            <p>{formatDate(sizeChart.createdAt)}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Updated At</p>
            <p>{sizeChart.updatedAt ? formatDate(sizeChart.updatedAt) : 'N/A'}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
