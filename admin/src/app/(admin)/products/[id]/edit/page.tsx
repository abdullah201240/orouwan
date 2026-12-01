"use client";

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Swal from 'sweetalert2';
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from "@/components/ui/tabs";
import { 
  Palette, 
  AlignLeft, 
  Globe,
  Settings2,
  CheckCircle2,
  Loader2,
  XCircle,
  ImageIcon,
  Database,
  Rocket,
} from 'lucide-react';
import { generateSKU, getCurrentProductNumber } from '@/lib/sku-generator';
import { exportProductsToCSV, downloadCSV } from '@/lib/sku-export';
import { productsService } from '@/services/products.service';
import { categoriesService } from '@/services/categories.service';
import { colorsService } from '@/services/colors.service';
import { fabricsService } from '@/services/fabrics.service';
import { sizeChartsService } from '@/services/size-charts.service';
import type { Category, Fabric, Color as ColorType, SizeChart as SizeChartType, Product, ProductVariant, InventoryItem } from '@/types/models';
import type { UpdateProductDto } from '@/services/products.service';

// Extracted Components
import { ProductHeader } from '@/components/products/ProductHeader';
import { GeneralTab } from '@/components/products/GeneralTab';
import { VariantsTab } from '@/components/products/VariantsTab';
import { ContentTab } from '@/components/products/ContentTab';
import { SEOTab } from '@/components/products/SEOTab';
import { SKUPreviewModal } from '@/components/products/SKUPreviewModal';
import { ColorVariant, SizeChart, ProductFormData } from '@/components/products/types';
import { clsx } from 'clsx';

// ─── Spotify-style Upload Progress Modal ────────────────────────────────────
type UploadStep = 'idle' | 'validating' | 'uploading' | 'saving' | 'done' | 'error';

function UploadProgressModal({
  show,
  step,
  progress,
  imageCount,
  errorMsg,
}: {
  show: boolean;
  step: UploadStep;
  progress: number;
  imageCount: number;
  errorMsg?: string;
}) {
  if (!show) return null;

  const steps: { key: UploadStep; icon: React.ReactNode; label: string; sublabel: string }[] = [
    { key: 'validating', icon: <CheckCircle2 className="h-5 w-5" />, label: 'Validating', sublabel: 'Checking product data & images' },
    { key: 'uploading', icon: <ImageIcon className="h-5 w-5" />, label: 'Uploading Images', sublabel: `Sending ${imageCount} image${imageCount !== 1 ? 's' : ''} to ImageKit` },
    { key: 'saving', icon: <Database className="h-5 w-5" />, label: 'Saving to Database', sublabel: 'Updating product record' },
    { key: 'done', icon: <Rocket className="h-5 w-5" />, label: 'Updated!', sublabel: 'Product changes are live' },
  ];

  const stepOrder: UploadStep[] = ['validating', 'uploading', 'saving', 'done'];
  const currentIdx = stepOrder.indexOf(step);

  return (
    <div className="fixed inset-0 z-9999 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-md mx-4 bg-background border border-border/50 rounded-3xl shadow-2xl overflow-hidden">
        {/* Header gradient bar */}
        <div className="h-1 bg-linear-to-r from-violet-500 via-pink-500 to-indigo-500"
          style={{ width: `${progress}%`, transition: 'width 0.4s ease' }} />

        <div className="p-8">
          {step === 'error' ? (
            <div className="text-center space-y-4">
              <div className="h-16 w-16 rounded-full bg-red-100 dark:bg-red-950/30 flex items-center justify-center mx-auto">
                <XCircle className="h-8 w-8 text-red-500" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-foreground">Update Failed</h3>
                <p className="text-sm text-muted-foreground mt-1">No data was saved. You can try again safely.</p>
                {errorMsg && (
                  <p className="text-xs text-red-500 mt-3 px-4 py-2 bg-red-50 dark:bg-red-950/20 rounded-xl border border-red-200/50 text-left">
                    {errorMsg}
                  </p>
                )}
              </div>
            </div>
          ) : step === 'done' ? (
            <div className="text-center space-y-4">
              <div className="h-16 w-16 rounded-full bg-emerald-100 dark:bg-emerald-950/30 flex items-center justify-center mx-auto">
                <CheckCircle2 className="h-8 w-8 text-emerald-500" />
              </div>
              <div>
                <h3 className="font-bold text-lg">Product Updated!</h3>
                <p className="text-sm text-muted-foreground">Redirecting to products…</p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="text-center">
                <h3 className="font-bold text-lg">Updating Product</h3>
                <p className="text-sm text-muted-foreground">Please wait — do not close this tab</p>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                <div
                  className="h-full bg-linear-to-r from-violet-500 to-indigo-500 rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-center text-xs text-muted-foreground">{Math.round(progress)}%</p>

              {/* Steps */}
              <div className="space-y-3">
                {steps.map((s, idx) => {
                  const done = currentIdx > idx;
                  const active = currentIdx === idx;
                  return (
                    <div key={s.key} className={clsx(
                      'flex items-center gap-3 px-4 py-3 rounded-xl transition-all',
                      active && 'bg-violet-50 dark:bg-violet-950/20 border border-violet-200/50',
                      done && 'opacity-60',
                      !active && !done && 'opacity-30',
                    )}>
                      <div className={clsx(
                        'h-9 w-9 rounded-full flex items-center justify-center shrink-0',
                        done && 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/30',
                        active && 'bg-violet-600 text-white',
                        !active && !done && 'bg-muted text-muted-foreground',
                      )}>
                        {active ? <Loader2 className="h-5 w-5 animate-spin" /> : done ? <CheckCircle2 className="h-5 w-5" /> : s.icon}
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{s.label}</p>
                        <p className="text-xs text-muted-foreground">{s.sublabel}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function EditProductPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params.id as string;
  
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('general');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSKUPreview, setShowSKUPreview] = useState(false);
  const [productNumber, setProductNumber] = useState<number>(0);
  const [draggedImage, setDraggedImage] = useState<{ variantId: string; index: number } | null>(null);
  const [dragOverImage, setDragOverImage] = useState<{ variantId: string; index: number } | null>(null);

  // Upload progress states
  const [uploadState, setUploadState] = useState<{
    show: boolean;
    step: UploadStep;
    progress: number;
    imageCount: number;
    errorMsg?: string;
  }>({
    show: false,
    step: 'idle',
    progress: 0,
    imageCount: 0,
  });

  // Data loaded from API
  const [categories, setCategories] = useState<{ id: string; name: string; subcategories: string[] }[]>([]);
  const [fabrics, setFabrics] = useState<{ id: string; name: string }[]>([]);
  const [colorsList, setColorsList] = useState<{ id: string; name: string; hex: string }[]>([]);
  const [sizeChartsByCategory, setSizeChartsByCategory] = useState<Record<string, SizeChart[]>>({});

  // Form State
  const [formData, setFormData] = useState<ProductFormData>({
    name: '',
    slug: '',
    category: '',
    subcategory: '',
    fabric: '',
    sizeChart: '',
    price: '',
    status: 'draft',
    shortDescription: '',
    longDescription: '',
    // SEO
    pageTitle: '',
    metaDescription: '',
    metaKeywords: '',
  });

  const [colorVariants, setColorVariants] = useState<ColorVariant[]>([
    {
      id: '1',
      color: '',
      colorHex: '#000000',
      slug: '',
      images: [],
      defaultImageIndex: 0,
      sizes: [],
    },
  ]);

  // Load data from API
  useEffect(() => {
    const loadData = async () => {
      try {
        const [categoriesRes, fabricsRes, colorsRes, sizeChartsRes] = await Promise.all([
          categoriesService.getCategories({ limit: 100 }),
          fabricsService.getFabrics({ limit: 100 }),
          colorsService.getColors({ limit: 100 }),
          sizeChartsService.getSizeCharts({ limit: 100 }),
        ]);
        
        // Subcategories are now included in the category response
        const categoriesWithSubcategories = (categoriesRes.data || []).map((cat: Category) => ({
          id: cat.id,
          name: cat.name,
          subcategories: cat.subcategories?.map((sub) => sub.name) || [],
        }));
        
        
        setCategories(categoriesWithSubcategories);
        setFabrics((fabricsRes.data || []).map((f: Fabric) => ({
          id: f.id,
          name: f.name,
        })));
        setColorsList((colorsRes.data || []).map((c: ColorType) => ({
          id: c.id,
          name: c.name,
          hex: c.hexCode || '#000000',
        })));
        
        // Group size charts by category
        const chartsByCategory: Record<string, SizeChart[]> = {};
        (sizeChartsRes.data || []).forEach((chart: SizeChartType) => {
          const categoryName = chart.category?.name || 'Other';
          if (!chartsByCategory[categoryName]) {
            chartsByCategory[categoryName] = [];
          }
          // Extract size names from sizes array of objects
          const sizeNames = Array.isArray(chart.sizes) 
            ? chart.sizes.map((s: { size?: string; name?: string }) => s.size || s.name || '')
            : [];
          chartsByCategory[categoryName].push({
            id: chart.id,
            name: chart.name,
            sizes: sizeNames.filter(Boolean),
          });
        });
        setSizeChartsByCategory(chartsByCategory);
      } catch  {
        // Error handled silently - data will be empty
      }
    };

    loadData();
  }, []);

  // Load product data
  useEffect(() => {
    const loadProduct = async () => {
      try {
        const product = await productsService.getById(productId);
        
        if (!product) {
          throw new Error('Product not found');
        }


        setFormData({
          name: product.name,
          slug: product.slug,
          category: product.category?.name || '',
          subcategory: product.subcategory || '',
          fabric: product.fabric?.name || '',
          sizeChart: product.sizeChartId || '',
          price: String(product.price),
          status: product.status,
          shortDescription: product.shortDescription || '',
          longDescription: product.longDescription || '',
          pageTitle: product.pageTitle || '',
          metaDescription: product.metaDescription || '',
          metaKeywords: product.metaKeywords || '',
        });
        
        // Convert variants to color variants format
        const variants: ColorVariant[] = (product.variants as ProductVariant[]).map((v: ProductVariant, idx: number) => ({
          id: String(idx + 1),
          color: v.color?.name || '',
          colorHex: v.color?.hexCode || '#000000',
          slug: v.slug,
          images: (v.images || []).map((img) => img.imageUrl),
          defaultImageIndex: v.defaultImageIndex || 0,
          sizes: (v.inventory || []).map((inv: InventoryItem) => ({
            size: inv.size,
            sku: inv.sku,
          })),
        }));

        setColorVariants(variants);
        
        // Set product number based on category
        if (product.category?.slug) {
          const currentNumber = getCurrentProductNumber(product.category.slug);
          setProductNumber(currentNumber > 0 ? currentNumber : 1);
        }
        
        setLoading(false);
      } catch {
        const isDark = document.documentElement.classList.contains('dark');
        Swal.fire({
          title: 'Error!',
          text: 'Failed to load product data',
          icon: 'error',
          confirmButtonColor: '#2563eb',
          background: isDark ? '#1a1a1a' : '#ffffff',
          color: isDark ? '#f5f5f5' : '#1a1a1a',
        }).then(() => router.push('/products'));
      }
    };

    loadProduct();
  }, [productId, router]);

  // Handlers
  const handleNameChange = (value: string) => {
    const newSlug = value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    setFormData(prev => ({
      ...prev,
      name: value,
      slug: newSlug,
      pageTitle: value,
    }));
    
    // Update all color variant slugs when base slug changes
    if (newSlug && formData.category) {
      const categorySlug = formData.category.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      setColorVariants(prev => prev.map(v => ({
        ...v,
        slug: v.color ? `${newSlug}-${v.color.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${categorySlug}` : ''
      })));
    }
    
    if (newSlug && formData.category) {
      updateAllVariantSKUs(formData.category, productNumber, colorVariants);
    }
  };

  const updateAllVariantSKUs = (category: string, prodNum: number, variants: ColorVariant[]) => {
    setColorVariants(variants.map(v => ({
      ...v,
      sizes: v.sizes.map(s => ({
        ...s,
        sku: v.color ? generateSKU(category, prodNum, v.color, s.size) : ''
      }))
    })));
  };

  const handleCategoryChange = (value: string) => {
    const nextNumber = getCurrentProductNumber(value) + 1;
    setProductNumber(nextNumber);
    setFormData(prev => ({
      ...prev,
      category: value,
      subcategory: '',
      sizeChart: '',
    }));
    
    // Update all variant slugs with new category at the end
    const categorySlug = value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    setColorVariants(prev => prev.map(v => {
      if (v.color && formData.slug) {
        const colorSlug = v.color.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
        return {
          ...v,
          slug: `${formData.slug}-${colorSlug}-${categorySlug}`,
          sizes: v.sizes.map(s => ({
            ...s,
            sku: generateSKU(value, nextNumber, v.color, s.size)
          }))
        };
      }
      return v;
    }));
  };

  const handleSizeChartChange = (value: string) => {
    setFormData(prev => ({ ...prev, sizeChart: value }));
    // Search through all categories to find the selected size chart
    let selectedChart = null;
    for (const charts of Object.values(sizeChartsByCategory)) {
      const found = charts.find((c) => c.id === value);
      if (found) {
        selectedChart = found;
        break;
      }
    }
    if (selectedChart) {
      const categorySlug = formData.category ? formData.category.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') : '';
      setColorVariants(prev => prev.map(v => {
        const colorSlug = v.color ? v.color.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') : '';
        return {
          ...v,
          slug: formData.slug && v.color && formData.category ? `${formData.slug}-${colorSlug}-${categorySlug}` : '',
          sizes: selectedChart!.sizes.map((size: string) => ({ 
            size, 
            sku: v.color && formData.category ? generateSKU(formData.category, productNumber, v.color, size) : ''
          })),
        };
      }));
      setShowSKUPreview(true);
    }
  };

  const addColorVariant = () => {
    // Search through all categories to find the selected size chart
    let selectedChart = null;
    for (const charts of Object.values(sizeChartsByCategory)) {
      const found = charts.find((c) => c.id === formData.sizeChart);
      if (found) {
        selectedChart = found;
        break;
      }
    }
    setColorVariants([
      ...colorVariants,
      {
        id: Date.now().toString(),
        color: '',
        colorHex: '#000000',
        slug: '',
        images: [],
        defaultImageIndex: 0,
        sizes: selectedChart ? selectedChart.sizes.map((size: string) => ({ size, sku: '' })) : [],
      },
]);
  };

  const updateColorVariant = (id: string, colorName: string) => {
    const selectedColor = colorsList.find(c => c.name === colorName);
    if (!selectedColor) return;

    // Generate color-specific slug with category at the end
    const colorSlug = colorName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const categorySlug = formData.category ? formData.category.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') : '';
    const fullSlug = formData.slug && formData.category ? `${formData.slug}-${colorSlug}-${categorySlug}` : colorSlug;

    setColorVariants(colorVariants.map(v => {
      if (v.id === id) {
        return {
          ...v,
          color: colorName,
          colorHex: selectedColor.hex,
          slug: fullSlug,
          sizes: v.sizes.map(s => ({
            ...s,
            sku: formData.category ? generateSKU(formData.category, productNumber, colorName, s.size) : ''
          }))
        };
      }
      return v;
    }));
  };

  const removeColorVariant = (id: string) => {
    if (colorVariants.length > 1) {
      setColorVariants(colorVariants.filter(v => v.id !== id));
    }
  };

  const moveImage = (variantId: string, imageIndex: number, direction: 'up' | 'down') => {
    setColorVariants(colorVariants.map(v => {
      if (v.id === variantId) {
        const newImages = [...v.images];
        const newIndex = direction === 'up' ? imageIndex - 1 : imageIndex + 1;
        
        if (newIndex >= 0 && newIndex < newImages.length) {
          [newImages[imageIndex], newImages[newIndex]] = [newImages[newIndex], newImages[imageIndex]];
          
          let newDefaultIndex = v.defaultImageIndex;
          if (v.defaultImageIndex === imageIndex) {
            newDefaultIndex = newIndex;
          } else if (v.defaultImageIndex === newIndex) {
            newDefaultIndex = imageIndex;
          }
          
          return { ...v, images: newImages, defaultImageIndex: newDefaultIndex };
        }
      }
      return v;
    }));
  };

  const setDefaultImage = (variantId: string, imageIndex: number) => {
    setColorVariants(colorVariants.map(v => 
      v.id === variantId ? { ...v, defaultImageIndex: imageIndex } : v
    ));
  };

  const handleDragStart = (variantId: string, index: number) => {
    setDraggedImage({ variantId, index });
  };

  const handleDragOver = (e: React.DragEvent, variantId: string, index: number) => {
    e.preventDefault();
    if (draggedImage?.variantId === variantId && draggedImage?.index !== index) {
      setDragOverImage({ variantId, index });
    }
  };

  const handleDragLeave = () => {
    setDragOverImage(null);
  };

  const handleDrop = (e: React.DragEvent, targetVariantId: string, targetIndex: number) => {
    e.preventDefault();
    
    if (!draggedImage || draggedImage.variantId !== targetVariantId) {
      setDraggedImage(null);
      setDragOverImage(null);
      return;
    }

    const sourceIndex = draggedImage.index;
    if (sourceIndex === targetIndex) {
      setDraggedImage(null);
      setDragOverImage(null);
      return;
    }

    setColorVariants(colorVariants.map(v => {
      if (v.id === targetVariantId) {
        const newImages = [...v.images];
        const [removed] = newImages.splice(sourceIndex, 1);
        newImages.splice(targetIndex, 0, removed);

        let newDefaultIndex = v.defaultImageIndex;
        if (v.defaultImageIndex === sourceIndex) {
          newDefaultIndex = targetIndex;
        } else {
          if (sourceIndex < v.defaultImageIndex && targetIndex >= v.defaultImageIndex) {
            newDefaultIndex = v.defaultImageIndex - 1;
          } else if (sourceIndex > v.defaultImageIndex && targetIndex <= v.defaultImageIndex) {
            newDefaultIndex = v.defaultImageIndex + 1;
          }
        }

        return { ...v, images: newImages, defaultImageIndex: newDefaultIndex };
      }
      return v;
    }));

    setDraggedImage(null);
    setDragOverImage(null);
  };

  const handleDragEnd = () => {
    setDraggedImage(null);
    setDragOverImage(null);
  };

  const handleImageUploadForVariant = async (variantId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      // Store files locally - will upload on save
      const localPreviews = Array.from(files).map((file) => ({
        file, // Keep the actual File object for upload later
        preview: URL.createObjectURL(file),
      }));

      // Add local previews to state (not uploaded yet)
      setColorVariants(colorVariants.map(v => 
        v.id === variantId ? { 
          ...v, 
          images: [
            ...v.images, 
            ...localPreviews.map(p => ({
              url: p.preview, // Local preview URL
              uploading: false, // Not uploading yet
              preview: p.preview,
              file: p.file, // Store file for later upload
            }))
          ] 
        } : v
      ));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 1. Validation
    if (!formData.name || !formData.category || !formData.price) {
      Swal.fire({
        icon: 'warning',
        title: 'Missing Required Fields',
        text: 'Please fill out all required fields marked with *',
        confirmButtonColor: '#8b5cf6',
      });
      return;
    }

    if (colorVariants.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'No Variants',
        text: 'Please add at least one color variant',
        confirmButtonColor: '#8b5cf6',
      });
      return;
    }

    // Validate images and build image map (NEW images with File objects)
    const imagesByColor = new Map<string, File[]>();
    // Track existing image URLs that should be preserved
    const existingImageUrls: string[] = [];
    let totalNewImages = 0;

    for (const v of colorVariants) {
      if (!v.color) {
        Swal.fire({
          icon: 'warning',
          title: 'Color Missing',
          text: 'One or more variants do not have a color selected',
          confirmButtonColor: '#8b5cf6',
        });
        return;
      }

      // Separate existing images (strings) from new files (with file objects)
      const files: File[] = [];
      for (const img of v.images) {
        if (typeof img === 'string') {
          // This is an existing image URL - mark it for preservation
          existingImageUrls.push(img);
        } else if (img.file) {
          // This is a new file to upload
          files.push(img.file);
        }
      }

      // Validate: must have at least one image (existing or new)
      if (files.length === 0 && existingImageUrls.length === 0) {
        // Check if this specific variant has any images
        const variantHasImages = v.images.length > 0;
        if (!variantHasImages) {
          Swal.fire({
            icon: 'warning',
            title: 'Images Missing',
            text: `Variant "${v.color}" has no images. Every variant must have at least one image.`,
            confirmButtonColor: '#8b5cf6',
          });
          return;
        }
      }

      if (files.length > 0) {
        // Map from frontend colorName -> backend colorId
        const backendColor = colorsList.find((c) => c.name === v.color);
        if (!backendColor) {
          Swal.fire({
            icon: 'error',
            title: 'Color Not Found',
            text: `Color "${v.color}" could not be found in the system.`,
            confirmButtonColor: '#8b5cf6',
          });
          return;
        }

        imagesByColor.set(backendColor.id, files);
        totalNewImages += files.length;
      }
    }

    // 2. Prepare Payload - include existing images that should be preserved
    const selectedCategory = categories.find((c) => c.name === formData.category);
    if (!selectedCategory) {
      Swal.fire({
        icon: 'error',
        title: 'Invalid Category',
        text: 'Please select a valid category.',
        confirmButtonColor: '#8b5cf6',
      });
      return;
    }

    const productPayload: UpdateProductDto = {
      name: formData.name,
      slug: formData.slug || formData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
      shortDescription: formData.shortDescription || undefined,
      longDescription: formData.longDescription || undefined,
      price: parseFloat(formData.price),
      categoryId: Number(selectedCategory.id),
      subcategory: formData.subcategory !== undefined ? formData.subcategory.trim() : undefined,
      fabricId: formData.fabric ? Number(fabrics.find((f) => f.name === formData.fabric)?.id) : undefined,
      sizeChartId: formData.sizeChart ? Number(formData.sizeChart) : undefined,
      status: formData.status,
      pageTitle: formData.pageTitle,
      metaDescription: formData.metaDescription,
      metaKeywords: formData.metaKeywords,
      // Include existing images in the payload so backend can preserve them
      variants: colorVariants.map(v => {
        const c = colorsList.find(c => c.name === v.color)!;
        // Extract existing image URLs (strings) from the images array
        const existingImages = v.images
          .filter(img => typeof img === 'string')
          .map(img => img as string);
        return {
          colorId: Number(c.id),
          slug: v.slug || undefined,
          defaultImageIndex: v.defaultImageIndex,
          images: existingImages, // Send existing images to backend
          inventory: v.sizes.map(s => ({
            size: s.size,
            sku: s.sku,
            stock: 0,
          })),
        };
      })
    };

    // 3. Start Atomic Upload Process
    // Pass existingImageUrls to the service so it can include them in the request
    const updateData = {
      ...productPayload,
      _existingImages: existingImageUrls,
    };

    setUploadState({
      show: true,
      step: 'validating',
      progress: 5,
      imageCount: totalNewImages,
    });
    setIsSubmitting(true);

    try {
      await productsService.updateWithImages(
        productId,
        updateData,
        imagesByColor,
        (progress) => {
          setUploadState(prev => ({
            ...prev,
            progress,
            step: progress < 90 ? 'uploading' : 'saving',
          }));
        }
      );

      // Success
      setUploadState(prev => ({ ...prev, step: 'done', progress: 100 }));
      
      setTimeout(() => {
        router.push('/products');
        router.refresh();
      }, 1500);

    } catch (error) {
      setUploadState(prev => ({
        ...prev,
        step: 'error',
        errorMsg: error instanceof Error ? error.message : 'An unknown error occurred',
      }));

      // Allow user to close modal and fix errors
      setTimeout(() => {
        setUploadState(prev => ({ ...prev, show: false }));
        setIsSubmitting(false);
      }, 4000);
    }
  };

  const handleExportSKUs = () => {
    if (!formData.category || colorVariants.length === 0) return;
    
    // Create a simplified product object for SKU export
    const tempProduct: Product = {
      id: productId,
      name: formData.name || 'Product',
      slug: formData.slug,
      categoryId: formData.category || '',
      category: { id: '', name: formData.category || 'N/A', slug: formData.category || '' },
      price: parseFloat(formData.price) || 0,
      status: formData.status as 'draft' | 'active' | 'archived',
      variants: colorVariants
        .filter(v => v.color)
        .map(v => ({
          id: '',
          productId: productId,
          colorId: '',
          color: { id: '', name: v.color, slug: v.color.toLowerCase(), hexCode: v.colorHex },
          slug: v.slug,
          defaultImageIndex: v.defaultImageIndex,
          images: [],
          inventory: v.sizes.map(s => ({
            id: '',
            variantId: '',
            size: s.size,
            sku: s.sku,
            stock: 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          }))
        })) as ProductVariant[],
      sortOrder: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    downloadCSV(exportProductsToCSV([tempProduct]), `skus-${formData.slug || 'product'}.csv`);
  };

  const handleSaveDraft = () => {
    Swal.fire({ title: 'Draft Saved', icon: 'success', toast: true, position: 'top-end', showConfirmButton: false, timer: 2000 });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <div className="text-center space-y-3">
          <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground">Loading product data...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <ProductHeader 
        name={formData.name} 
        status={formData.status} 
        isSubmitting={isSubmitting}
        onSaveDraft={handleSaveDraft}
      />

      <form id="product-form" onSubmit={handleSubmit}>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="flex justify-center mb-8">
            <TabsList className="grid w-full max-w-2xl grid-cols-4 bg-muted/50 p-1 rounded-2xl">
              <TabsTrigger value="general" className="rounded-xl gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <Settings2 className="h-4 w-4" />
                <span className="hidden sm:inline">General</span>
              </TabsTrigger>
              <TabsTrigger value="variants" className="rounded-xl gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <Palette className="h-4 w-4" />
                <span className="hidden sm:inline">Variants</span>
              </TabsTrigger>
              <TabsTrigger value="content" className="rounded-xl gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <AlignLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Content</span>
              </TabsTrigger>
              <TabsTrigger value="seo" className="rounded-xl gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <Globe className="h-4 w-4" />
                <span className="hidden sm:inline">SEO</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="general" className="animate-in fade-in slide-in-from-bottom-2 duration-300">
            <GeneralTab 
              formData={formData}
              setFormData={setFormData}
              handleNameChange={handleNameChange}
              handleCategoryChange={handleCategoryChange}
              categories={categories}
              fabrics={fabrics}
            />
          </TabsContent>

          <TabsContent value="variants" className="animate-in fade-in slide-in-from-bottom-2 duration-300">
            <VariantsTab 
              colorVariants={colorVariants}
              setColorVariants={setColorVariants}
              formData={formData}
              sizeChartsByCategory={sizeChartsByCategory}
              colorsList={colorsList}
              handleSizeChartChange={handleSizeChartChange}
              addColorVariant={addColorVariant}
              updateColorVariant={updateColorVariant}
              removeColorVariant={removeColorVariant}
              showSKUPreview={showSKUPreview}
              setShowSKUPreview={setShowSKUPreview}
              handleImageUploadForVariant={handleImageUploadForVariant}
              setDefaultImage={setDefaultImage}
              moveImage={moveImage}
              draggedImage={draggedImage}
              dragOverImage={dragOverImage}
              handleDragStart={handleDragStart}
              handleDragOver={handleDragOver}
              handleDragLeave={handleDragLeave}
              handleDrop={handleDrop}
              handleDragEnd={handleDragEnd}
            />
          </TabsContent>

          <TabsContent value="content" className="animate-in fade-in slide-in-from-bottom-2 duration-300">
            <ContentTab 
              shortDescription={formData.shortDescription}
              longDescription={formData.longDescription}
              onShortDescriptionChange={(value) => setFormData(prev => ({ ...prev, shortDescription: value }))}
              onLongDescriptionChange={(value) => setFormData(prev => ({ ...prev, longDescription: value }))}
            />
          </TabsContent>

          <TabsContent value="seo" className="animate-in fade-in slide-in-from-bottom-2 duration-300">
            <SEOTab formData={formData} setFormData={setFormData} />
          </TabsContent>
        </Tabs>
      </form>

      <SKUPreviewModal 
        show={showSKUPreview}
        onClose={() => setShowSKUPreview(false)}
        colorVariants={colorVariants}
        handleExportSKUs={handleExportSKUs}
      />

      {/* MOBILE NAV TABS */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 bg-background/80 backdrop-blur-xl border border-border/40 p-2 rounded-full shadow-2xl overflow-hidden lg:hidden flex gap-1">
         {['general', 'variants', 'content', 'seo'].map(t => (
           <button 
             key={t}
             onClick={() => setActiveTab(t)}
             className={clsx(
               "h-10 w-10 flex items-center justify-center rounded-full transition-all",
               activeTab === t ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
             )}
           >
             {t === 'general' && <Settings2 className="h-4 w-4" />}
             {t === 'variants' && <Palette className="h-4 w-4" />}
             {t === 'content' && <AlignLeft className="h-4 w-4" />}
             {t === 'seo' && <Globe className="h-4 w-4" />}
           </button>
         ))}
      </div>

      {/* ─── Atomic Upload Progress Modal ─── */}
      <UploadProgressModal
        show={uploadState.show}
        step={uploadState.step}
        progress={uploadState.progress}
        imageCount={uploadState.imageCount}
        errorMsg={uploadState.errorMsg}
      />
    </div>
  );
}
