'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Image from 'next/image';
import Swal from 'sweetalert2';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ArrowLeft, Upload, X } from 'lucide-react';
import { getBanner, updateBanner, uploadBannerImage } from '@/services/banners.service';
import type { UpdateBannerDto, BannerStatus, BannerType } from '@/types';

interface BannerData {
  id: string;
  type: BannerType;
  title: string;
  subtitle?: string;
  description?: string;
  image?: string;
  primaryLink?: string;
  primaryLabel?: string;
  secondaryLink?: string;
  secondaryLabel?: string;
  status: BannerStatus;
  sortOrder: number;
}

export default function EditBannerPage() {
  const router = useRouter();
  const params = useParams();
  const bannerId = params.id as string;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [bannerType, setBannerType] = useState<BannerType>('hero');
  const [formData, setFormData] = useState<UpdateBannerDto>({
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
  const [image, setImage] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadBanner = async () => {
      try {
        const banner = await getBanner(bannerId) as BannerData;
        if (isMounted) {
          setBannerType(banner.type);
          setFormData({
            title: banner.title || '',
            subtitle: banner.subtitle || '',
            description: banner.description || '',
            primaryLink: banner.primaryLink || '/',
            primaryLabel: banner.primaryLabel || 'Shop Now',
            secondaryLink: banner.secondaryLink || '',
            secondaryLabel: banner.secondaryLabel || '',
            status: banner.status || 'inactive',
            sortOrder: banner.sortOrder || 0,
          });
          setImage(banner.image || null);
        }
      } catch {
        if (isMounted) {
          Swal.fire({
            title: 'Error!',
            text: 'Failed to load banner data',
            icon: 'error',
          }).then(() => {
            router.push('/banners');
          });
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadBanner();

    return () => {
      isMounted = false;
    };
  }, [bannerId, router]);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const isDark = document.documentElement.classList.contains('dark');

    try {
      let imageUrl: string | undefined = image && !image.startsWith('data:') ? image : undefined;
      
      if (imageFile) {
        const uploadResult = await uploadBannerImage(imageFile);
        imageUrl = uploadResult.url;
      }

      const bannerData: UpdateBannerDto = {
        ...formData,
        image: imageUrl,
        secondaryLink: formData.secondaryLink || undefined,
        secondaryLabel: formData.secondaryLabel || undefined,
        description: formData.description || undefined,
      };

      await updateBanner(bannerId, bannerData);
      
      Swal.fire({
        title: 'Success!',
        text: 'Banner has been updated successfully',
        icon: 'success',
        timer: 2000,
        timerProgressBar: true,
        showConfirmButton: false,
        background: isDark ? '#1a1a1a' : '#ffffff',
        color: isDark ? '#f5f5f5' : '#1a1a1a',
      }).then(() => {
        router.push('/banners');
      });
    } catch (error) {
      Swal.fire({
        title: 'Error!',
        text: error instanceof Error ? error.message : 'Failed to update banner. Please try again.',
        icon: 'error',
        confirmButtonColor: '#2563eb',
        background: isDark ? '#1a1a1a' : '#ffffff',
        color: isDark ? '#f5f5f5' : '#1a1a1a',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading banner data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => router.push('/banners')} className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Edit {bannerType === 'hero' ? 'Hero' : 'Top'} Banner
          </h1>
          <p className="text-muted-foreground mt-1">
            {bannerType === 'hero' ? 'Update hero banner for the homepage' : 'Update scrolling text for the top marquee'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {bannerType === 'top' ? (
              <div className="rounded-xl bg-card p-6 lg:p-8 space-y-6 border">
                <h2 className="text-xl font-semibold">Marquee Item</h2>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Text <span className="text-destructive">*</span></label>
                    <Input
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="e.g., SHOP NOW"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Link <span className="text-destructive">*</span></label>
                    <Input
                      value={formData.primaryLink}
                      onChange={(e) => setFormData({ ...formData, primaryLink: e.target.value })}
                      placeholder="e.g., /collections/all"
                      required
                    />
                  </div>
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
            {bannerType === 'hero' && (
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
                      <input type="file" ref={fileInputRef} accept="image/jpeg,image/png,image/webp,image/avif" onChange={handleImageUpload} className="hidden" />
                    </label>
                  )}
                  {image && (
                    <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} className="w-full">
                      <Upload className="h-4 w-4 mr-2" />
                      Change Image
                    </Button>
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
                <p className="text-xs text-muted-foreground">Lower numbers appear first</p>
              </div>
            </div>

            <div className="flex gap-3">
              <Button type="button" variant="outline" className="flex-1" onClick={() => router.push('/banners')} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" className="flex-1" disabled={isSubmitting || !formData.title || (bannerType === 'hero' && (!formData.subtitle || !formData.primaryLabel || !formData.primaryLink))}>
                {isSubmitting ? 'Updating...' : 'Update Banner'}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}