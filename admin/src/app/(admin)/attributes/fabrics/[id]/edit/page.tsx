'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Swal from 'sweetalert2';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { fabricsService } from '@/services/fabrics.service';
import type { Fabric } from '@/types';

export default function EditFabricPage() {
  const router = useRouter();
  const params = useParams();
  const fabricId = params.id as string | undefined;
  
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    status: 'draft',
  });

  // Fetch fabric data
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

    setFetching(true);
    try {
      const data = await fabricsService.getFabric(fabricId);
      if (data) {
        setFormData({
          name: data.name,
          slug: data.slug,
          description: data.description || '',
          status: data.status,
        });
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
      setFetching(false);
    }
  }, [fabricId, router]);

  useEffect(() => {
    loadFabric();
  }, [loadFabric]);

  const handleNameChange = (value: string) => {
    const generatedSlug = value
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    
    setFormData(prev => ({
      ...prev,
      name: value,
      slug: generatedSlug,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!fabricId) {
      Swal.fire({
        title: 'Error!',
        text: 'Fabric ID is missing',
        icon: 'error',
        confirmButtonColor: '#2563eb',
      });
      return;
    }

    if (!formData.name.trim()) {
      Swal.fire({
        title: 'Validation Error',
        text: 'Please enter a fabric name',
        icon: 'warning',
        confirmButtonColor: '#2563eb',
      });
      return;
    }

    setLoading(true);

    try {
      const payload = {
        name: formData.name,
        slug: formData.slug,
        description: formData.description,
        status: formData.status,
      };

      const result = await fabricsService.updateFabric(fabricId, payload);

      if (result.success) {
        await Swal.fire({
          title: 'Success!',
          text: 'Fabric updated successfully',
          icon: 'success',
          confirmButtonColor: '#2563eb',
        });
        router.push('/attributes/fabrics');
      } else {
        Swal.fire({
          title: 'Error!',
          text: result.error || 'Failed to update fabric',
          icon: 'error',
          confirmButtonColor: '#2563eb',
        });
      }
    } catch (error: any) {
      Swal.fire({
        title: 'Error!',
        text: error.message || 'Failed to update fabric',
        icon: 'error',
        confirmButtonColor: '#2563eb',
      });
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Edit Fabric"
        description="Update fabric information"
        actions={
          <Button variant="outline" onClick={() => router.back()}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
        }
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <div className="bg-card border rounded-lg p-6 space-y-4">
          <h3 className="text-lg font-semibold">Basic Information</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g., Premium Cotton"
                required
              />
            </div>

            <div>
              <Label htmlFor="slug">Slug</Label>
              <Input
                id="slug"
                value={formData.slug}
                onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') }))}
                placeholder="premium-cotton"
              />
              <p className="text-xs text-muted-foreground mt-1">Auto-generated from name</p>
            </div>
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Optional description..."
              rows={3}
            />
          </div>

          <div>
            <Label>Status</Label>
            <Select
              value={formData.status}
              onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 justify-end">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={loading}>
            {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Update Fabric
          </Button>
        </div>
      </form>
    </div>
  );
}
