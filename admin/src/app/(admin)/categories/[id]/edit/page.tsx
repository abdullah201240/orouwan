"use client";
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import dynamic from 'next/dynamic';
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
import {  X, Image as ImageIcon } from 'lucide-react';
import { categoriesService } from '@/services/categories.service';
import 'react-quill-new/dist/quill.snow.css';

const ReactQuill = dynamic(() => import('react-quill-new'), { ssr: false });

export default function EditCategoryPage() {
  const router = useRouter();
  const params = useParams();
  const categoryId = params.id as string;
  
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    pageTitle: '',
    status: 'draft',
    shippingDetails: '',
  });
  const [image, setImage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Load category data
  useEffect(() => {
    const loadCategory = async () => {
      const category = await categoriesService.getCategory(categoryId);
      if (category) {
        setFormData({
          name: category.name || '',
          slug: category.slug || '',
          description: category.description || '',
          pageTitle: category.pageTitle || '',
          status: category.status || 'draft',
          shippingDetails: category.shippingDetails || '',
        });
        setImage(category.image || null);
      }
      setIsLoading(false);
    };
    loadCategory();
  }, [categoryId]);

  // Auto-generate slug from name
  const handleNameChange = (value: string) => {
    setFormData(prev => ({
      ...prev,
      name: value,
      slug: value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
    }));
  };

  // Handle image upload
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const MAX_FILE_SIZE = 500 * 1024; // 500KB
      const SUPPORTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
      
      if (file.size > MAX_FILE_SIZE) {
        Swal.fire({
          title: 'File Too Large',
          text: `Image size must be less than 500KB. Your file is ${(file.size / 1024).toFixed(1)}KB`,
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
      };
      reader.readAsDataURL(file);
    }
  };

  // Remove image
  const removeImage = () => {
    setImage(null);
  };

  // Submit form
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const isDark = document.documentElement.classList.contains('dark');

    try {
      const result = await categoriesService.updateCategory(categoryId, {
        name: formData.name,
        slug: formData.slug,
        description: formData.description,
        pageTitle: formData.pageTitle,
        status: formData.status as 'active' | 'draft' | 'inactive',
        shippingDetails: formData.shippingDetails,
      });
      
      if (result.success && image && !image.startsWith('/') && !image.startsWith('http')) {
        const file = await fetch(image).then(res => res.blob());
        const fileObj = new File([file], 'image.jpg', { type: 'image/jpeg' });
        await categoriesService.uploadCategoryImage(categoryId, fileObj);
      }
      
      Swal.fire({
        title: 'Success!',
        text: 'Category has been updated successfully',
        icon: 'success',
        timer: 2000,
        timerProgressBar: true,
        showConfirmButton: false,
        background: isDark ? '#1a1a1a' : '#ffffff',
        color: isDark ? '#f5f5f5' : '#1a1a1a',
      }).then(() => {
        router.push('/categories');
      });
    } catch  {
      Swal.fire({
        title: 'Error!',
        text: 'Failed to update category. Please try again.',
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
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Loading category...</p>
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
            <label className="text-sm font-semibold tracking-wide uppercase text-muted-foreground">Category Image</label>
            <div className="flex flex-col sm:flex-row items-start gap-6 p-6 rounded-lg bg-muted/20">
              {image ? (
                <div className="relative h-40 w-40 rounded-lg bg-muted overflow-hidden group shrink-0">
                  <Image 
                    src={image} 
                    alt="Category preview"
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
                <h3 className="text-sm font-semibold">Category Image Guidelines</h3>
                <ul className="space-y-1.5 text-xs text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <span className="h-1 w-1 rounded-full bg-muted-foreground mt-1.5 shrink-0" />
                    <span>Recommended size: 800x800px for best results</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="h-1 w-1 rounded-full bg-muted-foreground mt-1.5 shrink-0" />
                    <span>Supported formats: JPG, PNG, WebP, AVIF</span>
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
                  Category Name <span className="text-destructive">*</span>
                </label>
                <Input
                  id="name"
                  placeholder="e.g., T-Shirts"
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
                  placeholder="t-shirts"
                  value={formData.slug}
                  onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
                  required
                  className="bg-muted/20 border-0 h-11 font-mono text-sm focus-visible:ring-2 focus-visible:ring-ring/20"
                />
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <span className="inline-block h-px w-3 bg-muted-foreground/30" />
                  URL-friendly identifier. Auto-generated from name.
                </p>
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
                  Used for SEO. Defaults to category name if empty.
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
                  placeholder="Describe this category and what products it includes..."
                  value={formData.description}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  className="bg-muted/20 border-0 min-h-45 resize-none focus-visible:ring-2 focus-visible:ring-ring/20"
                />
                <p className="text-xs text-muted-foreground">
                  Provide a clear description to help customers understand this category.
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

          {/* Shipping Details - Full Width Section */}
          <div className="space-y-3 pt-4 border-t border-muted/30">
            <label htmlFor="shippingDetails" className="text-base font-semibold tracking-wide">
              Shipping Details
            </label>
            <div className="bg-muted/20 rounded-lg">
              <ReactQuill
                theme="snow"
                value={formData.shippingDetails}
                onChange={(value) => setFormData(prev => ({ ...prev, shippingDetails: value }))}
                placeholder="e.g., Inside Dhaka: 24-48 hours | Outside Dhaka: 3-5 business days | Free shipping on orders above ৳3000"
                modules={{
                  toolbar: [
                    [{ 'header': [1, 2, 3, false] }],
                    ['bold', 'italic', 'underline', 'strike'],
                    [{ 'list': 'ordered'}, { 'list': 'bullet' }],
                    ['link'],
                    ['clean']
                  ],
                }}
                formats={[
                  'header',
                  'bold', 'italic', 'underline', 'strike',
                  'link'
                ]}
                className="bg-background rounded-b-lg shipping-editor"
                style={{ height: '400px' }}
              />
            </div>
            <p className="text-sm text-muted-foreground">
              Shipping information that will appear on all product pages in this category. Use the editor to format your content.
            </p>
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
              className="w-full sm:w-auto min-w-40"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  Updating...
                </span>
              ) : (
                'Update Category'
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
