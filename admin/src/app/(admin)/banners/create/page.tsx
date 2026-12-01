'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Swal from 'sweetalert2';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ArrowLeft, Upload, X, Plus, Trash2 } from 'lucide-react';
import { createBanner, uploadBannerImage } from '@/services/banners.service';
import type { CreateBannerDto, BannerStatus } from '@/types';

interface MarqueeItem {
  text: string;
  link: string;
}

export default function CreateBannerPage() {
  const router = useRouter();
  const [formData, setFormData] = useState<CreateBannerDto>({
    type: 'hero',
    title: '',
    subtitle: '',
    description: '',
    primaryLink: '/',
    primaryLabel: 'Shop Now',
    secondaryLink: '',
    secondaryLabel: '',
    status: 'inactive',
    sortOrder: 0,
  });
  const [marqueeItems, setMarqueeItems] = useState<MarqueeItem[]>([
    { text: '', link: '/collections/all' }
  ]);
  const [image, setImage] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleTypeChange = (type: 'hero' | 'top') => {
    setFormData(prev => ({
      ...prev,
      type,
      subtitle: type === 'top' ? '' : prev.subtitle,
      primaryLabel: type === 'top' ? '' : 'Shop Now',
      secondaryLabel: '',
      secondaryLink: '',
    }));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const MAX_FILE_SIZE = 2 * 1024 * 1024;
      const SUPPORTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
      
      if (file.size > MAX_FILE_SIZE) {
        Swal.fire({
          title: 'File Too Large',
          text: `Image size must be less than 2MB. Your file is ${(file.size / 1024 / 1024).toFixed(2)}MB`,
          icon: 'warning',
        });
        return;
      }
      
      if (!SUPPORTED_TYPES.includes(file.type)) {
        Swal.fire({
          title: 'Unsupported Format',
          text: 'Please upload a JPG, PNG, WebP, or AVIF image.',
          icon: 'warning',
        });
        return;
      }
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        setImageFile(file);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setImage(null);
    setImageFile(null);
  };

  const addMarqueeItem = () => {
    setMarqueeItems([...marqueeItems, { text: '', link: '/collections/all' }]);
  };

  const removeMarqueeItem = (index: number) => {
    if (marqueeItems.length > 1) {
      setMarqueeItems(marqueeItems.filter((_, i) => i !== index));
    }
  };

  const updateMarqueeItem = (index: number, field: 'text' | 'link', value: string) => {
    const updated = [...marqueeItems];
    updated[index][field] = value;
    setMarqueeItems(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const isDark = document.documentElement.classList.contains('dark');

    try {
      if (formData.type === 'top') {
        const validItems = marqueeItems.filter(item => item.text.trim());
        
        if (validItems.length === 0) {
          Swal.fire({
            title: 'Error!',
            text: 'Please add at least one marquee item with text',
            icon: 'error',
            confirmButtonColor: '#2563eb',
            background: isDark ? '#1a1a1a' : '#ffffff',
            color: isDark ? '#f5f5f5' : '#1a1a1a',
          });
          setIsSubmitting(false);
          return;
        }

        for (let i = 0; i < validItems.length; i++) {
          const bannerData: CreateBannerDto = {
            type: 'top',
            title: validItems[i].text,
            primaryLink: validItems[i].link,
            status: formData.status,
            sortOrder: i,
          };
          await createBanner(bannerData);
        }

        Swal.fire({
          title: 'Success!',
          text: `${validItems.length} marquee item(s) created successfully`,
          icon: 'success',
          timer: 2000,
          timerProgressBar: true,
          showConfirmButton: false,
          background: isDark ? '#1a1a1a' : '#ffffff',
          color: isDark ? '#f5f5f5' : '#1a1a1a',
        }).then(() => router.push('/banners'));
        setIsSubmitting(false);
        return;
      }

      let imageUrl: string | undefined;
      if (imageFile) {
        const uploadResult = await uploadBannerImage(imageFile);
        imageUrl = uploadResult.url;
      }

      const bannerData: CreateBannerDto = {
        ...formData,
        image: imageUrl,
        secondaryLink: formData.secondaryLink || undefined,
        secondaryLabel: formData.secondaryLabel || undefined,
        description: formData.description || undefined,
      };

      await createBanner(bannerData);
      
      Swal.fire({
        title: 'Success!',
        text: 'Banner has been created successfully',
        icon: 'success',
        timer: 2000,
        timerProgressBar: true,
        showConfirmButton: false,
        background: isDark ? '#1a1a1a' : '#ffffff',
        color: isDark ? '#f5f5f5' : '#1a1a1a',
      }).then(() => router.push('/banners'));
    } catch (error) {
      Swal.fire({
        title: 'Error!',
        text: error instanceof Error ? error.message : 'Failed to create banner. Please try again.',
        icon: 'error',
        confirmButtonColor: '#2563eb',
        background: isDark ? '#1a1a1a' : '#ffffff',
        color: isDark ? '#f5f5f5' : '#1a1a1a',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => router.push('/banners')} className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Create {formData.type === 'hero' ? 'Hero' : 'Top'} Banner
          </h1>
          <p className="text-muted-foreground mt-1">
            {formData.type === 'hero' ? 'Add a new hero banner for the homepage' : 'Add scrolling text for the top marquee'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="rounded-xl bg-card p-6 lg:p-8 space-y-6 border">
              <h2 className="text-xl font-semibold">Banner Type</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => handleTypeChange('hero')}
                  className={`p-4 rounded-lg border-2 transition-all text-left ${
                    formData.type === 'hero' ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/20' : 'border-border hover:border-blue-300'
                  }`}
                >
                  <div className="font-semibold mb-1">Hero Banner</div>
                  <div className="text-sm text-muted-foreground">Full-screen homepage banner with image and CTA buttons</div>
                </button>
                <button
                  type="button"
                  onClick={() => handleTypeChange('top')}
                  className={`p-4 rounded-lg border-2 transition-all text-left ${
                    formData.type === 'top' ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/20' : 'border-border hover:border-blue-300'
                  }`}
                >
                  <div className="font-semibold mb-1">Top Banner (Marquee)</div>
                  <div className="text-sm text-muted-foreground">Scrolling text banner at the top of all pages</div>
                </button>
              </div>
            </div>

            {formData.type === 'top' ? (
              <div className="rounded-xl bg-card p-6 lg:p-8 space-y-6 border">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold">Marquee Items</h2>
                  <Button type="button" variant="outline" size="sm" onClick={addMarqueeItem}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Item
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">Add multiple text items that will scroll in the top banner</p>
                <div className="space-y-4">
                  {marqueeItems.map((item, index) => (
                    <div key={index} className="flex items-start gap-4 p-4 rounded-lg border bg-muted/30">
                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Text</label>
                          <Input
                            value={item.text}
                            onChange={(e) => updateMarqueeItem(index, 'text', e.target.value)}
                            placeholder="e.g., SHOP NOW"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Link</label>
                          <Input
                            value={item.link}
                            onChange={(e) => updateMarqueeItem(index, 'link', e.target.value)}
                            placeholder="e.g., /collections/all"
                          />
                        </div>
                      </div>
                      {marqueeItems.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeMarqueeItem(index)}
                          className="text-destructive hover:text-destructive mt-6"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="rounded-xl bg-card p-6 lg:p-8 space-y-6 border">
                  <h2 className="text-xl font-semibold">Basic Information</h2>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Title <span className="text-destructive">*</span></label>
                    <Input
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="e.g., COLLECTION IS LIVE"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Subtitle <span className="text-destructive">*</span></label>
                    <Input
                      value={formData.subtitle}
                      onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                      placeholder="e.g., SPRING'26"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Description</label>
                    <Textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Optional description"
                      rows={3}
                    />
                  </div>
                </div>

                <div className="rounded-xl bg-card p-6 lg:p-8 space-y-6 border">
                  <h2 className="text-xl font-semibold">Call to Action</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Primary Button Label <span className="text-destructive">*</span></label>
                      <Input
                        value={formData.primaryLabel}
                        onChange={(e) => setFormData({ ...formData, primaryLabel: e.target.value })}
                        placeholder="e.g., Shop Now"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Primary Link <span className="text-destructive">*</span></label>
                      <Input
                        value={formData.primaryLink}
                        onChange={(e) => setFormData({ ...formData, primaryLink: e.target.value })}
                        placeholder="e.g., /collections/all"
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Secondary Button Label</label>
                      <Input
                        value={formData.secondaryLabel}
                        onChange={(e) => setFormData({ ...formData, secondaryLabel: e.target.value })}
                        placeholder="e.g., View Collection"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Secondary Link</label>
                      <Input
                        value={formData.secondaryLink}
                        onChange={(e) => setFormData({ ...formData, secondaryLink: e.target.value })}
                        placeholder="e.g., /collections/new"
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

            
          </div>

          <div className="space-y-8">
            {formData.type === 'hero' && (
              <div className="rounded-xl bg-card p-6 space-y-4 border">
                <h2 className="text-lg font-semibold">Banner Image</h2>
                <div className="space-y-3">
                  {image ? (
                    <div className="relative aspect-video rounded-lg bg-muted overflow-hidden group">
                      <Image src={image} alt="Banner preview" fill className="object-cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <button type="button" onClick={removeImage} className="h-10 w-10 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center hover:bg-destructive/90">
                          <X className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center h-40 rounded-lg border-2 border-dashed border-muted-foreground/25 hover:border-primary/50 transition-colors cursor-pointer bg-muted/20">
                      <Upload className="h-8 w-8 text-muted-foreground mb-2" />
                      <span className="text-sm font-medium text-muted-foreground">Upload Image</span>
                      <span className="text-xs text-muted-foreground mt-1">Max 2MB (JPG, PNG, WebP)</span>
                      <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={handleImageUpload} className="hidden" />
                    </label>
                  )}
                </div>
              </div>
            )}

            <div className="rounded-xl bg-card p-6 space-y-6 border">
              <h2 className="text-lg font-semibold">Settings</h2>
              <div className="space-y-2">
                <label className="text-sm font-medium">Status</label>
                <Select value={formData.status} onValueChange={(value: BannerStatus) => setFormData({ ...formData, status: value })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Sort Order</label>
                <Input
                  type="number"
                  value={formData.sortOrder}
                  onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value) || 0 })}
                  min={0}
                />
              </div>
            </div>

            <div className="flex gap-3">
              <Button type="button" variant="outline" className="flex-1" onClick={() => router.push('/banners')} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" className="flex-1" disabled={isSubmitting || (formData.type === 'hero' && (!formData.title || !formData.subtitle || !formData.primaryLabel))}>
                {isSubmitting ? 'Creating...' : 'Create Banner'}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}