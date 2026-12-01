'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Swal from 'sweetalert2';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Edit, Loader2 } from 'lucide-react';
import { fabricsService } from '@/services/fabrics.service';
import type { Fabric } from '@/types';

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function ViewFabricPage() {
  const router = useRouter();
  const params = useParams();
  const fabricId = params.id as string | undefined;
  
  const [fabric, setFabric] = useState<Fabric | null>(null);
  const [loading, setLoading] = useState(true);

  const loadFabric = useCallback(async () => {
    if (!fabricId) {
      Swal.fire({
        title: 'Error!',
        text: 'Fabric ID is missing',
        icon: 'error',
        confirmButtonColor: '#2563eb',
      }).then(() => {
        router.push('/attributes/fabrics');
      });
      return;
    }

    setLoading(true);
    try {
      const data = await fabricsService.getFabric(fabricId);
      if (data) {
        setFabric(data);
      } else {
        Swal.fire({
          title: 'Not Found',
          text: 'Fabric not found',
          icon: 'error',
          confirmButtonColor: '#2563eb',
        }).then(() => {
          router.push('/attributes/fabrics');
        });
      }
    } catch (error) {
      Swal.fire({
        title: 'Error!',
        text: 'Failed to load fabric',
        icon: 'error',
        confirmButtonColor: '#2563eb',
      });
    } finally {
      setLoading(false);
    }
  }, [fabricId, router]);

  useEffect(() => {
    loadFabric();
  }, [loadFabric]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!fabric) {
    return null;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={fabric.name}
        description="Fabric details"
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => router.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <Button onClick={() => router.push(`/attributes/fabrics/${fabric.id}/edit`)}>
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
            <p className="text-sm">{fabric.name}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Slug</p>
            <p className="text-sm font-mono bg-muted px-2 py-1 rounded inline-block">{fabric.slug}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Status</p>
            <StatusBadge status={fabric.status} type="product" />
          </div>
          {fabric.description && (
            <div className="md:col-span-2">
              <p className="text-sm font-medium text-muted-foreground">Description</p>
              <p className="text-sm">{fabric.description}</p>
            </div>
          )}
        </div>
      </div>

      {/* Metadata */}
      <div className="bg-card border rounded-lg p-6 space-y-4">
        <h3 className="text-lg font-semibold">Metadata</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Created At</p>
            <p>{formatDate(fabric.createdAt)}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Updated At</p>
            <p>{fabric.updatedAt ? formatDate(fabric.updatedAt) : 'N/A'}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
