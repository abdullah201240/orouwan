"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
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
import { colorsService } from '@/services/colors.service';

export default function CreateColorPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    hexCode: '#000000',
    description: '',
    status: 'draft',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Auto-generate slug from name
  const handleNameChange = (value: string) => {
    // Generate a valid slug: lowercase, replace non-alphanumeric with hyphens, remove leading/trailing hyphens
    const generatedSlug = value
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '') // Remove special characters except spaces and hyphens
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .replace(/-+/g, '-') // Replace multiple hyphens with single hyphen
      .replace(/^-|-$/g, ''); // Remove leading/trailing hyphens
    
    setFormData(prev => ({
      ...prev,
      name: value,
      slug: generatedSlug,
    }));
  };

  // Submit form
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const isDark = document.documentElement.classList.contains('dark');

    try {
      // Validate hex code format
      const hexCodePattern = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
      if (!hexCodePattern.test(formData.hexCode)) {
        Swal.fire({
          title: 'Error!',
          text: 'Invalid hex code format. Please use format like #000000 or #FFF',
          icon: 'error',
          confirmButtonColor: '#2563eb',
          background: isDark ? '#1a1a1a' : '#ffffff',
          color: isDark ? '#f5f5f5' : '#1a1a1a',
        });
        setIsSubmitting(false);
        return;
      }

      const result = await colorsService.createColor({
        name: formData.name,
        slug: formData.slug,
        hexCode: formData.hexCode,
        description: formData.description || undefined,
        status: formData.status,
        sortOrder: 0,
      });

      if (result.success) {
        Swal.fire({
          title: 'Success!',
          text: 'Color has been created successfully',
          icon: 'success',
          timer: 2000,
          timerProgressBar: true,
          showConfirmButton: false,
          background: isDark ? '#1a1a1a' : '#ffffff',
          color: isDark ? '#f5f5f5' : '#1a1a1a',
        }).then(() => {
          router.push('/attributes/colors');
        });
      } else {
        Swal.fire({
          title: 'Error!',
          text: result.error || 'Failed to create color. Please try again.',
          icon: 'error',
          confirmButtonColor: '#2563eb',
          background: isDark ? '#1a1a1a' : '#ffffff',
          color: isDark ? '#f5f5f5' : '#1a1a1a',
        });
      }
    } catch (error: any) {
      Swal.fire({
        title: 'Error!',
        text: error.message || 'Failed to create color. Please try again.',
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
      {/* Form */}
      <form onSubmit={handleSubmit}>
        <div className="rounded-xl bg-card p-6 lg:p-8 space-y-8">
          {/* Form Fields Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column */}
            <div className="space-y-6">
              {/* Name */}
              <div className="space-y-2">
                <label htmlFor="name" className="text-sm font-semibold tracking-wide">
                  Color Name <span className="text-destructive">*</span>
                </label>
                <Input
                  id="name"
                  placeholder="e.g., Navy Blue"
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
                  placeholder="navy-blue"
                  value={formData.slug}
                  onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') }))}
                  required
                  className="bg-muted/20 border-0 h-11 font-mono text-sm focus-visible:ring-2 focus-visible:ring-ring/20"
                />
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <span className="inline-block h-px w-3 bg-muted-foreground/30" />
                  URL-friendly identifier. Auto-generated from name. Only lowercase letters, numbers, and hyphens allowed.
                </p>
              </div>

              {/* Hex Code */}
              <div className="space-y-2">
                <label htmlFor="hexCode" className="text-sm font-semibold tracking-wide">
                  Hex Code <span className="text-destructive">*</span>
                </label>
                <div className="flex gap-3">
                  <Input
                    id="hexCode"
                    type="color"
                    value={formData.hexCode}
                    onChange={(e) => setFormData(prev => ({ ...prev, hexCode: e.target.value }))}
                    className="w-16 h-11 p-1 border-0 cursor-pointer"
                  />
                  <Input
                    value={formData.hexCode}
                    onChange={(e) => setFormData(prev => ({ ...prev, hexCode: e.target.value }))}
                    placeholder="#000000"
                    className="flex-1 bg-muted/20 border-0 h-11 font-mono focus-visible:ring-2 focus-visible:ring-ring/20"
                  />
                </div>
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
                  placeholder="Describe this color and its usage..."
                  value={formData.description}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  className="bg-muted/20 border-0 min-h-45 resize-none focus-visible:ring-2 focus-visible:ring-ring/20"
                />
                <p className="text-xs text-muted-foreground">
                  Provide a description to help identify this color.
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
              className="w-full sm:w-auto min-w-40"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  Creating...
                </span>
              ) : (
                'Create Color'
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
