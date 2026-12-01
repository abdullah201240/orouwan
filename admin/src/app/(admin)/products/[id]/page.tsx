"use client";

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  ArrowLeft, 
  Edit, 
  Package, 
  Palette, 
  Globe,
} from 'lucide-react';
import Image from 'next/image';
import { productsService } from '@/services/products.service';
import type { Product } from '@/types/models';

export default function ViewProductPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params.id as string;
  
  const [loading, setLoading] = useState(true);
  const [product, setProduct] = useState<Product | null>(null);

  useEffect(() => {
    const loadProduct = async () => {
      try {
        const data = await productsService.getById(productId);
        setProduct(data);
      } catch {
        setProduct(null);
      } finally {
        setLoading(false);
      }
    };

    loadProduct();
  }, [productId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <div className="text-center space-y-3">
          <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground">Loading product details...</p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <div className="text-center space-y-3">
          <Package className="h-12 w-12 mx-auto text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Product not found</p>
          <Button onClick={() => router.push('/products')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Products
          </Button>
        </div>
      </div>
    );
  }

  const formatPrice = (price: number) => {
    return `৳ ${price.toLocaleString('en-BD')}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <button onClick={() => router.push('/products')} className="hover:text-foreground transition-colors">
              Products
            </button>
            <span>/</span>
            <span>{product.name}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{product.name}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={product.status === 'active' ? 'default' : 'secondary'}>
            {product.status}
          </Badge>
          <Button variant="outline" onClick={() => router.push(`/products/${product.id}/edit`)}>
            <Edit className="h-4 w-4 mr-2" />
            Edit Product
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl bg-card border border-border/50 p-6 space-y-4">
            <h2 className="text-lg font-semibold tracking-tight flex items-center gap-2">
              <Package className="h-5 w-5" />
              Basic Information
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Product Name</label>
                <p className="text-sm font-semibold mt-1">{product.name}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Slug</label>
                <p className="text-sm font-mono mt-1 bg-muted/30 px-2 py-1 rounded">{product.slug}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Category</label>
                <p className="text-sm font-semibold mt-1">{product.category?.name || 'N/A'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Subcategory</label>
                <p className="text-sm font-semibold mt-1">{product.subcategory || 'N/A'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Fabric</label>
                <p className="text-sm font-semibold mt-1">{product.fabric?.name || 'N/A'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Price</label>
                <p className="text-sm font-semibold mt-1 text-primary">{formatPrice(product.price)}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Created</label>
                <p className="text-sm font-semibold mt-1">{new Date(product.createdAt).toLocaleDateString()}</p>
              </div>
            </div>
          </div>

          {product.shortDescription && (
            <div className="rounded-xl bg-card border border-border/50 p-6 space-y-4">
              <h2 className="text-lg font-semibold tracking-tight">Short Description</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">{product.shortDescription}</p>
            </div>
          )}

          {product.longDescription && (
            <div className="rounded-xl bg-card border border-border/50 p-6 space-y-4">
              <h2 className="text-lg font-semibold tracking-tight">Long Description</h2>
              <div className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{product.longDescription}</div>
            </div>
          )}
          <div className="rounded-xl bg-card border border-border/50 p-6 space-y-6">
            <h2 className="text-lg font-semibold tracking-tight flex items-center gap-2">
              <Palette className="h-5 w-5" />
              Color Variants ({product.variants.length})
            </h2>
            
            {product.variants.map((variant) => (
              <div key={variant.id} className="rounded-lg bg-muted/20 p-4 space-y-4">
                <div className="flex items-center gap-3">
                  <div 
                    className="h-8 w-8 rounded-lg border border-border" 
                    style={{ backgroundColor: variant.color?.hexCode || '#000' }}
                  />
                  <div>
                    <p className="font-semibold">{variant.color?.name || 'Unknown'}</p>
                    <p className="text-xs text-muted-foreground font-mono">{variant.slug}</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {variant.inventory.map((item) => (
                    <div key={item.id} className="bg-background rounded p-2 text-center">
                      <p className="text-xs text-muted-foreground">Size {item.size}</p>
                      <p className="text-sm font-semibold">{item.stock} units</p>
                      <p className="text-xs font-mono text-muted-foreground">{item.sku}</p>
                    </div>
                  ))}
                </div>
                
                {variant.images.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto">
                    {variant.images.map((img, idx) => (
                      <div key={img.id} className="relative w-16 h-16 rounded overflow-hidden border flex-shrink-0">
                        <Image
                          src={img.imageUrl}
                          alt={`Image ${idx + 1}`}
                          fill
                          className="object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          {(product.pageTitle || product.metaDescription) && (
            <div className="rounded-xl bg-card border border-border/50 p-6 space-y-4">
              <h2 className="text-lg font-semibold tracking-tight flex items-center gap-2">
                <Globe className="h-5 w-5" />
                SEO Information
              </h2>
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Page Title</label>
                  <p className="text-sm mt-1">{product.pageTitle || product.name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Meta Description</label>
                  <p className="text-sm mt-1">{product.metaDescription || 'N/A'}</p>
                </div>
                {product.metaKeywords && (
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Meta Keywords</label>
                    <p className="text-sm mt-1">{product.metaKeywords}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="rounded-xl bg-card border border-border/50 p-6 space-y-4">
            <h2 className="text-lg font-semibold tracking-tight">Stock Summary</h2>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total Variants</span>
                <span className="font-semibold">{product.variants.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total SKUs</span>
                <span className="font-semibold">
                  {product.variants.reduce((sum, v) => sum + v.inventory.length, 0)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total Stock</span>
                <span className="font-semibold">
                  {product.variants.reduce((sum, v) => 
                    sum + v.inventory.reduce((vSum, item) => vSum + item.stock, 0), 0
                  )} units
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
