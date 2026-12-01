'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Swal from 'sweetalert2';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Plus, Trash2, Loader2 } from 'lucide-react';
import { sizeChartsService } from '@/services/size-charts.service';
import { categoriesService } from '@/services/categories.service';
import type { Category, SizeMeasurement } from '@/types';

export default function EditSizeChartPage() {
  const router = useRouter();
  const params = useParams();
  const sizeChartId = params.id as string | undefined;
  
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [measurements, setMeasurements] = useState<string[]>([]);
  const [sizes, setSizes] = useState<{
    size: string;
    measurements: Record<string, { cm?: string; inch?: string } | string>;
  }[]>([]);

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    unit: 'cm' as 'cm' | 'inch' | 'both',
    categoryId: '',
    status: 'draft',
    fitGuideImage: '',
  });

  // Load size chart data on mount
  useEffect(() => {
    let isMounted = true;
    
    const fetchData = async () => {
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

      setFetching(true);
      try {
        const data = await sizeChartsService.getSizeChart(sizeChartId);
        if (!isMounted) return;
        
        if (data) {
          setFormData({
            name: data.name,
            slug: data.slug,
            description: data.description || '',
            unit: data.unit,
            categoryId: data.categoryId || '',
            status: data.status,
            fitGuideImage: data.fitGuideImage || '',
          });
          setMeasurements(data.measurements);
          
          // Transform sizes to include measurements object
          const transformedSizes = data.sizes.map((sizeObj: SizeMeasurement) => {
            const transformed: {
              size: string;
              measurements: Record<string, { cm?: string; inch?: string } | string>;
            } = {
              size: sizeObj.size,
              measurements: {},
            };
            
            // Extract measurements (everything except 'size')
            Object.entries(sizeObj).forEach(([key, value]) => {
              if (key !== 'size') {
                if (data.unit === 'both' && typeof value === 'object') {
                  // For 'both' unit, value is already { cm, inch }
                  transformed.measurements[key] = value as { cm?: string; inch?: string };
                } else {
                  // For single unit, convert to string for input
                  transformed.measurements[key] = String(value);
                }
              }
            });
            
            return transformed;
          });
          
          setSizes(transformedSizes);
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
      } catch {
        if (!isMounted) return;
        Swal.fire({
          title: 'Error!',
          text: 'Failed to load size chart',
          icon: 'error',
          confirmButtonColor: '#2563eb',
        });
      } finally {
        if (isMounted) {
          setFetching(false);
        }
      }
    };
    
    fetchData();
    
    return () => {
      isMounted = false;
    };
  }, [sizeChartId, router]);

  // Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const result = await categoriesService.getCategories({ limit: 100, status: 'active' });
        setCategories(result.data);
      } catch {
      } finally {
        setLoadingCategories(false);
      }
    };
    fetchCategories();
  }, []);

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

  const addMeasurement = () => {
    setMeasurements([...measurements, '']);
  };

  const updateMeasurement = (index: number, value: string) => {
    const updated = [...measurements];
    updated[index] = value;
    setMeasurements(updated);
  };

  const removeMeasurement = (index: number) => {
    if (measurements.length > 1) {
      const updated = measurements.filter((_, i) => i !== index);
      setMeasurements(updated);
      
      // Remove this measurement from all sizes
      const updatedSizes = sizes.map(size => {
        const newMeasurements = { ...size.measurements };
        delete newMeasurements[measurements[index]];
        return { ...size, measurements: newMeasurements };
      });
      setSizes(updatedSizes);
    }
  };

  const addSize = () => {
    setSizes([...sizes, { size: '', measurements: {} }]);
  };

  const updateSize = (index: number, field: string, value: string, unit?: 'cm' | 'inch') => {
    const updated = [...sizes];
    if (field === 'size') {
      updated[index] = { ...updated[index], size: value };
    } else {
      // Update measurement value
      const measurements = { ...updated[index].measurements };
      if (unit) {
        // For 'both' unit type, store as { cm: value, inch: value }
        const existingMeasurements = measurements[field] as { cm?: string; inch?: string } || {};
        measurements[field] = { ...existingMeasurements, [unit]: value };
      } else {
        // For single unit type, store as direct value
        measurements[field] = value;
      }
      updated[index] = { ...updated[index], measurements };
    }
    setSizes(updated);
  };

  const removeSize = (index: number) => {
    if (sizes.length > 1) {
      setSizes(sizes.filter((_, i) => i !== index));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!sizeChartId) {
      Swal.fire({
        title: 'Error!',
        text: 'Size chart ID is missing',
        icon: 'error',
        confirmButtonColor: '#2563eb',
      });
      return;
    }

    if (!formData.name.trim()) {
      Swal.fire({
        title: 'Validation Error',
        text: 'Please enter a size chart name',
        icon: 'warning',
        confirmButtonColor: '#2563eb',
      });
      return;
    }

    // Validate measurements
    const validMeasurements = measurements.filter(m => m.trim());
    if (validMeasurements.length === 0) {
      Swal.fire({
        title: 'Validation Error',
        text: 'Please add at least one measurement',
        icon: 'warning',
        confirmButtonColor: '#2563eb',
      });
      return;
    }

    // Validate sizes
    const validSizes = sizes.filter(s => s.size.trim());
    if (validSizes.length === 0) {
      Swal.fire({
        title: 'Validation Error',
        text: 'Please add at least one size',
        icon: 'warning',
        confirmButtonColor: '#2563eb',
      });
      return;
    }

    setLoading(true);

    try {
      // Transform sizes to proper format for API
      const transformedSizes = validSizes.map(sizeObj => {
        const transformed: Record<string, unknown> = {
          size: sizeObj.size,
        };
        
        // Transform measurements based on unit type
        Object.entries(sizeObj.measurements).forEach(([key, value]) => {
          if (formData.unit === 'both' && typeof value === 'object') {
            // For 'both', include both cm and inch values
            transformed[key] = value;
          } else {
            // For single unit, store as number
            transformed[key] = value ? Number(value) : undefined;
          }
        });
        
        return transformed;
      });

      const payload = {
        name: formData.name,
        slug: formData.slug,
        description: formData.description,
        unit: formData.unit,
        measurements: validMeasurements,
        sizes: transformedSizes,
        categoryId: formData.categoryId || undefined,
        status: formData.status,
        fitGuideImage: formData.fitGuideImage || undefined,
      };

      const result = await sizeChartsService.updateSizeChart(sizeChartId, payload);

      if (result.success) {
        await Swal.fire({
          title: 'Success!',
          text: 'Size chart updated successfully',
          icon: 'success',
          confirmButtonColor: '#2563eb',
        });
        router.push('/attributes/size-charts');
      } else {
        Swal.fire({
          title: 'Error!',
          text: result.error || 'Failed to update size chart',
          icon: 'error',
          confirmButtonColor: '#2563eb',
        });
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to update size chart';
      Swal.fire({
        title: 'Error!',
        text: message,
        icon: 'error',
        confirmButtonColor: '#2563eb',
      });
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Edit Size Chart"
        description="Update size chart information"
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
                placeholder="e.g., T-Shirt Size Chart"
                required
              />
            </div>

            <div>
              <Label htmlFor="slug">Slug</Label>
              <Input
                id="slug"
                value={formData.slug}
                onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') }))}
                placeholder="t-shirt-size-chart"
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>Unit</Label>
              <Select
                value={formData.unit}
                onValueChange={(value: 'cm' | 'inch' | 'both') => setFormData(prev => ({ ...prev, unit: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cm">Centimeters (cm)</SelectItem>
                  <SelectItem value="inch">Inches (inch)</SelectItem>
                  <SelectItem value="both">Both (cm & inch)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Category (Optional)</Label>
              <Select
                value={formData.categoryId}
                onValueChange={(value) => setFormData(prev => ({ ...prev, categoryId: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {loadingCategories ? (
                    <div className="p-2 text-sm text-muted-foreground">Loading...</div>
                  ) : (
                    categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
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

        {/* Measurements */}
        <div className="bg-card border rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Measurements</h3>
            <Button type="button" onClick={addMeasurement} size="sm">
              <Plus className="w-4 h-4 mr-1" /> Add
            </Button>
          </div>

          <div className="space-y-2">
            {measurements.map((measurement, index) => (
              <div key={index} className="flex gap-2">
                <Input
                  value={measurement}
                  onChange={(e) => updateMeasurement(index, e.target.value)}
                  placeholder={`Measurement ${index + 1} (e.g., chest, waist)`}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeMeasurement(index)}
                  disabled={measurements.length === 1}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>

        {/* Sizes */}
        <div className="bg-card border rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Sizes</h3>
            <Button type="button" onClick={addSize} size="sm">
              <Plus className="w-4 h-4 mr-1" /> Add
            </Button>
          </div>

          <div className="space-y-4">
            {sizes.map((sizeObj, index) => (
              <div key={index} className="p-4 border rounded-lg space-y-2">
                <div className="flex gap-2">
                  <Input
                    value={sizeObj.size}
                    onChange={(e) => updateSize(index, 'size', e.target.value)}
                    placeholder="Size (e.g., S, M, L, XL)"
                    className="font-semibold"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeSize(index)}
                    disabled={sizes.length === 1}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>

                {/* Measurement fields for this size */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {measurements.filter(m => m.trim()).map((measurement, mIndex) => {
                    const measurementData = sizeObj.measurements[measurement];
                    const isBoth = formData.unit === 'both';
                    
                    return (
                      <div key={mIndex}>
                        <Label className="text-xs capitalize">{measurement}</Label>
                        {isBoth ? (
                          <div className="space-y-1">
                            <Input
                              type="number"
                              value={(measurementData as { cm?: string })?.cm || ''}
                              onChange={(e) => updateSize(index, measurement, e.target.value, 'cm')}
                              placeholder="cm"
                              step="0.5"
                            />
                            <Input
                              type="number"
                              value={(measurementData as { inch?: string })?.inch || ''}
                              onChange={(e) => updateSize(index, measurement, e.target.value, 'inch')}
                              placeholder="inch"
                              step="0.1"
                            />
                          </div>
                        ) : (
                          <Input
                            type="number"
                            value={typeof measurementData === 'string' ? measurementData : ''}
                            onChange={(e) => updateSize(index, measurement, e.target.value)}
                            placeholder="0"
                            step="0.5"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 justify-end">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={loading}>
            {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Update Size Chart
          </Button>
        </div>
      </form>
    </div>
  );
}
