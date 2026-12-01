"use client";
import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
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
import { X, Image as ImageIcon } from 'lucide-react';
import { subcategoriesService } from '@/services/subcategories.service';

export default function EditSubcategoryPage() {
  const router = useRouter();
  const params = useParams();
  const subcategoryId = params.id as string;
  
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    categoryId: '',
    description: '',
    pageTitle: '',
    status: 'draft',
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [originalSlug, setOriginalSlug] = useState<string>('');
  const [originalCategoryId, setOriginalCategoryId] = useState<string>('');

  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const fetchCategories = useCallback(async () => {
    try {
      const data = await subcategoriesService.getCategories();
      setCategories(data);
    } catch (error) {
    }
  }, []);

  // Load subcategory data
  const loadSubcategory = useCallback(async () => {
    try {
      const subcategory = await subcategoriesService.getSubcategory(subcategoryId);
      if (subcategory) {
        setFormData({
          name: subcategory.name,
          slug: subcategory.slug,
          categoryId: subcategory.categoryId,
          description: subcategory.description || '',
          pageTitle: subcategory.pageTitle || '',
          status: subcategory.status,
        });
        setOriginalSlug(subcategory.slug);
        setOriginalCategoryId(subcategory.categoryId);
        setImagePreview(subcategory.image || null);
      } else {
        Swal.fire({
          title: 'Error!',
          text: 'Subcategory not found',
          icon: 'error',
          confirmButtonColor: '#2563eb',
        }).then(() => {
          router.push('/subcategories');
        });
      }
    } catch (error) {
      Swal.fire({
        title: 'Error!',
        text: 'Failed to load subcategory',
        icon: 'error',
        confirmButtonColor: '#2563eb',
      }).then(() => {
        router.push('/subcategories');
      });
    } finally {
      setIsLoading(false);
    }
  }, [subcategoryId, router]);

  useEffect(() => {
    fetchCategories();
    loadSubcategory();
  }, [fetchCategories, loadSubcategory]);

  // Auto-generate slug from name (only if user hasn't manually edited it)
  const handleNameChange = (value: string) => {
    setFormData(prev => ({
      ...prev,
      name: value,
      slug: slugManuallyEdited ? prev.slug : value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
    }));
  };

  // Handle slug change (mark as manually edited)
  const handleSlugChange = (value: string) => {
    setSlugManuallyEdited(true);
    setFormData(prev => ({ ...prev, slug: value }));
  };

  // Handle image upload
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file size (500KB max)
      const MAX_FILE_SIZE = 500 * 1024;
      if (file.size > MAX_FILE_SIZE) {
        Swal.fire({
          title: 'File Too Large',
          text: 'Image size must be less than 500KB',
          icon: 'warning',
        });
        return;
      }

      // Validate file type
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        Swal.fire({
          title: 'Error!',
          text: 'Only JPG, PNG, and WebP images are allowed',
          icon: 'error',
          confirmButtonColor: '#2563eb',
        });
        return;
      }

      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Remove image
  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
  };

  // Submit form
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Update subcategory
      const updateData: Record<string, any> = {
        name: formData.name,
        status: formData.status,
      };

      // Only include optional fields if they have values
      if (formData.description && formData.description.trim()) {
        updateData.description = formData.description;
      }

      if (formData.pageTitle && formData.pageTitle.trim()) {
        updateData.pageTitle = formData.pageTitle;
      }

      // Only include slug if it was changed
      if (formData.slug !== originalSlug) {
        updateData.slug = formData.slug;
      }

      // Only include categoryId if it was changed
      if (formData.categoryId !== originalCategoryId) {
        updateData.categoryId = formData.categoryId;
      }

      const result = await subcategoriesService.updateSubcategory(subcategoryId, updateData);

      if (!result.success) {
        const errorMessage = result.error || 'Failed to update subcategory';
        Swal.fire({
          title: 'Error!',
          text: errorMessage,
          icon: 'error',
          confirmButtonColor: '#2563eb',
        });
        return;
      }

      // Upload new image if provided
      if (imageFile) {
        await subcategoriesService.uploadSubcategoryImage(subcategoryId, imageFile);
      }

      Swal.fire({
        title: 'Success!',
        text: 'Subcategory has been updated successfully',
        icon: 'success',
        timer: 2000,
        timerProgressBar: true,
        showConfirmButton: false,
      }).then(() => {
        router.push('/subcategories');
      });
    } catch (error) {
      Swal.fire({
        title: 'Error!',
        text: error instanceof Error ? error.message : 'Failed to update subcategory. Please try again.',
        icon: 'error',
        confirmButtonColor: '#2563eb',
      });
    } finally {
      setIsSubmitting(false);
    }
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

  return (
    <div className="space-y-6">
      {/* Form */}
      <form onSubmit={handleSubmit}>
        <div className="rounded-xl bg-card p-6 lg:p-8 space-y-8">
          {/* Image Upload */}
          <div className="space-y-3">
            <label className="text-sm font-semibold tracking-wide uppercase text-muted-foreground">Subcategory Image</label>
            <div className="flex flex-col sm:flex-row items-start gap-6 p-6 rounded-lg bg-muted/20">
              {imagePreview ? (
                <div className="relative h-40 w-40 rounded-lg bg-muted overflow-hidden group shrink-0">
                  <Image 
                    src={imagePreview} 
                    alt="Subcategory preview"
                    fill
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button
                      type="button"
                      onClick={removeImage}
                      className="h-10 w-10 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center hover:bg-destructive/90 transition-colors"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              ) : (
                <label className="flex h-40 w-40 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/25 bg-muted/30 hover:bg-muted/50 hover:border-muted-foreground/40 transition-all">
                  <div className="flex flex-col items-center justify-center pt-4">
                    <ImageIcon className="h-10 w-10 text-muted-foreground/60 mb-3" />
                    <span className="text-sm font-medium text-muted-foreground">
                      Upload Image
                    </span>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              )}
              <div className="flex-1 space-y-2">
                <h3 className="text-sm font-semibold">Subcategory Image Guidelines</h3>
                <ul className="space-y-1.5 text-xs text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <span className="h-1 w-1 rounded-full bg-muted-foreground mt-1.5 shrink-0" />
                    <span>Recommended size: 800x800px for best results</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="h-1 w-1 rounded-full bg-muted-foreground mt-1.5 shrink-0" />
                    <span>Supported formats: JPG, PNG, WebP</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="h-1 w-1 rounded-full bg-muted-foreground mt-1.5 shrink-0" />
                    <span>Maximum file size: 500KB</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="h-1 w-1 rounded-full bg-muted-foreground mt-1.5 shrink-0" />
                    <span>Use high-quality images with clear backgrounds</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Form Fields Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column */}
            <div className="space-y-6">
              {/* Name */}
              <div className="space-y-2">
                <label htmlFor="name" className="text-sm font-semibold tracking-wide">
                  Subcategory Name <span className="text-destructive">*</span>
                </label>
                <Input
                  id="name"
                  placeholder="e.g., Boxy T-Shirts"
                  value={formData.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  required
                  className="bg-muted/20 border-0 h-11 focus-visible:ring-2 focus-visible:ring-ring/20"
                />
              </div>

              {/* Slug */}
              <div className="space-y-2">
                <label htmlFor="slug" className="text-sm font-semibold tracking-wide">
                  Slug <span className="text-destructive">*</span>
                </label>
                <Input
                  id="slug"
                  placeholder="boxy-t-shirts"
                  value={formData.slug}
                  onChange={(e) => handleSlugChange(e.target.value)}
                  required
                  className="bg-muted/20 border-0 h-11 font-mono text-sm focus-visible:ring-2 focus-visible:ring-ring/20"
                />
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <span className="inline-block h-px w-3 bg-muted-foreground/30" />
                  URL-friendly identifier. Auto-generated from name.
                </p>
              </div>

              {/* Parent Category */}
              <div className="space-y-2">
                <label htmlFor="category" className="text-sm font-semibold tracking-wide">
                  Parent Category <span className="text-destructive">*</span>
                </label>
                <Select 
                  value={formData.categoryId} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, categoryId: value }))}
                >
                  <SelectTrigger className="bg-muted/20 border-0 h-11">
                    <SelectValue placeholder="Select parent category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Page Title */}
              <div className="space-y-2">
                <label htmlFor="pageTitle" className="text-sm font-semibold tracking-wide">
                  Page Title
                </label>
                <Input
                  id="pageTitle"
                  placeholder="SEO-optimized page title"
                  value={formData.pageTitle}
                  onChange={(e) => setFormData(prev => ({ ...prev, pageTitle: e.target.value }))}
                  className="bg-muted/20 border-0 h-11 focus-visible:ring-2 focus-visible:ring-ring/20"
                />
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <span className="inline-block h-px w-3 bg-muted-foreground/30" />
                  Used for SEO. Defaults to subcategory name if empty.
                </p>
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              {/* Description */}
              <div className="space-y-2">
                <label htmlFor="description" className="text-sm font-semibold tracking-wide">
                  Description
                </label>
                <Textarea
                  id="description"
                  placeholder="Describe this subcategory and what products it includes..."
                  value={formData.description}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  className="bg-muted/20 border-0 min-h-[180px] resize-none focus-visible:ring-2 focus-visible:ring-ring/20"
                />
                <p className="text-xs text-muted-foreground">
                  Provide a clear description to help customers understand this subcategory.
                </p>
              </div>

              {/* Status */}
              <div className="space-y-2">
                <label htmlFor="status" className="text-sm font-semibold tracking-wide">
                  Status <span className="text-destructive">*</span>
                </label>
                <Select 
                  value={formData.status} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}
                >
                  <SelectTrigger className="bg-muted/20 border-0 h-11">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-2 rounded-full bg-green-500" />
                        Active
                      </div>
                    </SelectItem>
                    <SelectItem value="draft">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-2 rounded-full bg-yellow-500" />
                        Draft
                      </div>
                    </SelectItem>
                    <SelectItem value="inactive">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-2 rounded-full bg-red-500" />
                        Inactive
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-6 border-t border-muted/30">
            <Button
              type="button"
              variant="ghost"
              className="w-full sm:w-auto hover:bg-muted/50"
              onClick={() => router.back()}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              className="w-full sm:w-auto min-w-[160px]"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  Updating...
                </span>
              ) : (
                'Update Subcategory'
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
