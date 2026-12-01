'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Image from 'next/image';
import { PageHeader } from '@/components/common/PageHeader';
import { getPopup, updatePopup, uploadPopupImage } from '@/services/popup.service';
import type { Popup } from '@/types';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Upload, Loader2 } from 'lucide-react';
import Swal from 'sweetalert2';

export default function EditPopupPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [popup, setPopup] = useState<Popup | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState<string>('');
  const [imageKitId, setImageKitId] = useState<string>('');
  const [link, setLink] = useState('');
  const [enabled, setEnabled] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadPopup = async () => {
      try {
        const data = await getPopup(id);
        setPopup(data);
        setTitle(data.title);
        setDescription(data.description || '');
        setImage(data.image || '');
        setImageKitId(data.imageKitId || '');
        setLink(data.link || '');
        setEnabled(data.enabled);
      } catch (error) {
        Swal.fire({
          title: 'Error!',
          text: 'Failed to load popup',
          icon: 'error',
          confirmButtonColor: '#2563eb',
        });
        router.push('/popup');
      } finally {
        setLoading(false);
      }
    };

    loadPopup();
  }, [id, router]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const result = await uploadPopupImage(file);
      setImage(result.url);
      setImageKitId(result.path);
      Swal.fire({
        title: 'Success!',
        text: 'Image uploaded successfully',
        icon: 'success',
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        title: 'Error!',
        text: error instanceof Error ? error.message : 'Failed to upload image',
        icon: 'error',
        confirmButtonColor: '#2563eb',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      Swal.fire({
        title: 'Validation Error',
        text: 'Please enter a title',
        icon: 'warning',
        confirmButtonColor: '#2563eb',
      });
      return;
    }

    setSubmitting(true);
    try {
      await updatePopup(id, {
        title: title.trim(),
        description: description.trim() || undefined,
        image: image || undefined,
        imageKitId: imageKitId || undefined,
        link: link.trim() || undefined,
        enabled,
      });

      Swal.fire({
        title: 'Success!',
        text: 'Popup updated successfully',
        icon: 'success',
        timer: 2000,
        showConfirmButton: false,
      });

      router.push('/popup');
    } catch (error) {
      Swal.fire({
        title: 'Error!',
        text: error instanceof Error ? error.message : 'Failed to update popup',
        icon: 'error',
        confirmButtonColor: '#2563eb',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading popup...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Edit Popup"
        description="Update promotional popup settings"
        actions={[
          <Button key="back" variant="outline" onClick={() => router.push('/popup')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>,
        ]}
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="rounded-lg border bg-card p-6 space-y-6">
          {/* Image Upload */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Popup Image (Optional)
            </label>
            <div className="flex items-center gap-4">
              {image ? (
                <div className="relative w-48 h-36 rounded-lg overflow-hidden bg-muted border">
                  <Image src={image} alt="Popup" fill className="object-cover" />
                </div>
              ) : (
                <div className="w-48 h-36 rounded-lg bg-muted border-2 border-dashed border-muted-foreground/25 flex items-center justify-center">
                  <Upload className="h-8 w-8 text-muted-foreground" />
                </div>
              )}
              <div>
                <label className="cursor-pointer">
                  <div className="inline-flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors">
                    {uploading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4 mr-2" />
                        Upload Image
                      </>
                    )}
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                    disabled={uploading}
                  />
                </label>
                <p className="text-xs text-muted-foreground mt-2">
                  Recommended: 800x600px or similar aspect ratio
                </p>
              </div>
            </div>
          </div>

          {/* Title */}
          <div>
            <label htmlFor="title" className="block text-sm font-medium mb-2">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/50"
              placeholder="Enter popup title"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium mb-2">
              Description (Optional)
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
              rows={4}
              placeholder="Enter popup description"
            />
          </div>

          {/* Link */}
          <div>
            <label htmlFor="link" className="block text-sm font-medium mb-2">
              Link URL (Optional)
            </label>
            <input
              id="link"
              type="url"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/50"
              placeholder="https://example.com/page"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Optional: Add a URL to make the popup clickable
            </p>
          </div>

          {/* Enable Toggle */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setEnabled(!enabled)}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                enabled ? 'bg-primary' : 'bg-gray-300'
              }`}
            >
              <div
                className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                  enabled ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
            <label className="text-sm font-medium">
              Enable popup
            </label>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              'Save Changes'
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
