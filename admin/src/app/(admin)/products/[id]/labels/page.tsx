'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import {
  ArrowLeft,
  Printer,
  Download,
  Eye,
  Package,
  Barcode,
  QrCode,
  Tag,
} from 'lucide-react';
import { productsService } from '@/services/products.service';
import { generateLabelHTML, printLabels, downloadLabels, LabelData, LABEL_SIZES } from '@/lib/label-printer';
import type { Product } from '@/types/models';

export default function LabelDesignerPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params.id as string;

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        const productData = await productsService.getById(productId);
        setProduct(productData);
      } catch {
        setError('Failed to load product');
      } finally {
        setLoading(false);
      }
    };

    if (productId) {
      fetchProduct();
    }
  }, [productId]);

  const [selectedVariants, setSelectedVariants] = useState<string[]>([]);
  const [labelSize, setLabelSize] = useState<'small' | 'medium' | 'large'>('medium');
  const [labelQuantity, setLabelQuantity] = useState<Record<string, number>>({});

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <div className="text-center">
          <Package className="h-12 w-12 mx-auto mb-3 text-muted-foreground animate-pulse" />
          <p className="text-muted-foreground">Loading product...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <div className="text-center">
          <Package className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-20" />
          <p className="text-muted-foreground">{error || 'Product not found'}</p>
          <Button variant="link" onClick={() => router.push('/products')}>
            Back to Products
          </Button>
        </div>
      </div>
    );
  }

  const handleVariantToggle = (inventoryId: string) => {
    setSelectedVariants((prev) =>
      prev.includes(inventoryId)
        ? prev.filter((id) => id !== inventoryId)
        : [...prev, inventoryId]
    );
  };

  const handleSelectAll = () => {
    // Flatten all inventory items from all variants
    const allInventoryIds = product.variants.flatMap(v => v.inventory.map(i => i.id));
    if (selectedVariants.length === allInventoryIds.length) {
      setSelectedVariants([]);
    } else {
      setSelectedVariants(allInventoryIds);
    }
  };

  const updateQuantity = (inventoryId: string, qty: number) => {
    setLabelQuantity((prev) => ({
      ...prev,
      [inventoryId]: Math.max(1, qty),
    }));
  };

  const generateLabels = (): LabelData[] => {
    const labels: LabelData[] = [];

    product.variants.forEach((variant) => {
      variant.inventory.forEach((inventoryItem) => {
        if (selectedVariants.includes(inventoryItem.id)) {
          const qty = labelQuantity[inventoryItem.id] || 1;
          for (let i = 0; i < qty; i++) {
            labels.push({
              productName: product.name,
              variant: `${variant.color?.name || 'N/A'} / ${inventoryItem.size}`,
              sku: inventoryItem.sku,
              price: product.price,
              currency: '৳',
            });
          }
        }
      });
    });

    return labels;
  };

  const handlePrint = () => {
    const labels = generateLabels();
    if (labels.length === 0) return;

    const html = generateLabelHTML(labels, labelSize, 'grid');
    printLabels(html);
  };

  const handleDownload = () => {
    const labels = generateLabels();
    if (labels.length === 0) return;

    const html = generateLabelHTML(labels, labelSize, 'grid');
    downloadLabels(html, `${product.slug}-labels-${labelSize}`);
  };



  const totalLabels = selectedVariants.reduce(
    (sum, vid) => sum + (labelQuantity[vid] || 1),
    0
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Label Designer</h1>
            <p className="text-muted-foreground mt-1">
              Design and print SKU labels for {product.name}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Configuration */}
        <div className="lg:col-span-1 space-y-6">
          {/* Label Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Tag className="h-5 w-5" />
                Label Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Label Size</Label>
                <Select
                  value={labelSize}
                  onValueChange={(v) => setLabelSize(v as 'small' | 'medium' | 'large')}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(LABEL_SIZES).map(([key, size]) => (
                      <SelectItem key={key} value={key}>
                        {size.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Separator />

              <div>
                <div className="flex items-center justify-between mb-3">
                  <Label className="text-base">Select Variants</Label>
                  <Button
                    variant="link"
                    size="sm"
                    onClick={handleSelectAll}
                    className="h-auto p-0"
                  >
                    {selectedVariants.length === product.variants.flatMap(v => v.inventory.map(i => i.id)).length
                      ? 'Deselect All'
                      : 'Select All'}
                  </Button>
                </div>

                <div className="space-y-2 max-h-100 overflow-y-auto">
                  {product.variants.map((variant) => (
                    <div key={variant.id} className="space-y-2">
                      <p className="text-xs font-semibold text-muted-foreground uppercase">
                        {variant.color?.name || 'Unknown Color'}
                      </p>
                      {variant.inventory.map((inventoryItem) => (
                        <div
                          key={inventoryItem.id}
                          className={`p-3 rounded-lg border-2 cursor-pointer transition-all ${
                            selectedVariants.includes(inventoryItem.id)
                              ? 'border-primary bg-primary/5'
                              : 'border-border hover:border-primary/50'
                          }`}
                          onClick={() => handleVariantToggle(inventoryItem.id)}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div
                                className="h-4 w-4 rounded-full border-2 border-white shadow"
                                style={{ backgroundColor: variant.color?.hexCode || '#000000' }}
                              />
                              <div>
                                <p className="text-sm font-medium">
                                  Size: {inventoryItem.size}
                                </p>
                                <p className="text-xs text-muted-foreground font-mono">
                                  {inventoryItem.sku}
                                </p>
                              </div>
                            </div>
                            <Badge variant={selectedVariants.includes(inventoryItem.id) ? 'default' : 'secondary'}>
                              {selectedVariants.includes(inventoryItem.id) ? 'Selected' : 'Click to select'}
                            </Badge>
                          </div>

                          {selectedVariants.includes(inventoryItem.id) && (
                            <div className="mt-3 pt-3 border-t" onClick={(e) => e.stopPropagation()}>
                              <div className="flex items-center gap-2">
                                <Label className="text-xs">Quantity:</Label>
                                <Input
                                  type="number"
                                  min="1"
                                  value={labelQuantity[inventoryItem.id] || 1}
                                  onChange={(e) =>
                                    updateQuantity(inventoryItem.id, parseInt(e.target.value) || 1)
                                  }
                                  className="h-8 w-20"
                                />
                                <span className="text-xs text-muted-foreground">labels</span>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              <div className="p-3 rounded-lg bg-muted/30">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Selected Variants:</span>
                  <span className="font-semibold">{selectedVariants.length}</span>
                </div>
                <div className="flex justify-between text-sm mt-1">
                  <span className="text-muted-foreground">Total Labels:</span>
                  <span className="font-semibold">{totalLabels}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <Card>
            <CardContent className="pt-6 space-y-3">
              <Button
                disabled={selectedVariants.length === 0}
                className="w-full"
                variant="outline"
              >
                <Eye className="h-4 w-4 mr-2" />
                Preview Labels
              </Button>
              <Button
                onClick={handlePrint}
                disabled={selectedVariants.length === 0}
                className="w-full"
              >
                <Printer className="h-4 w-4 mr-2" />
                Print Labels
              </Button>
              <Button
                onClick={handleDownload}
                disabled={selectedVariants.length === 0}
                variant="secondary"
                className="w-full"
              >
                <Download className="h-4 w-4 mr-2" />
                Download HTML
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Right: Preview */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Label Preview
              </CardTitle>
              <CardDescription>
                {selectedVariants.length === 0
                  ? 'Select variants to see preview'
                  : `Showing ${totalLabels} label(s)`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {selectedVariants.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Tag className="h-16 w-16 mx-auto mb-4 opacity-20" />
                  <p>Select variants from the left panel to preview labels</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Preview Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {product.variants.flatMap(variant => 
                      variant.inventory
                        .filter((inv) => selectedVariants.includes(inv.id))
                        .map((inventoryItem) => {
                          const qty = labelQuantity[inventoryItem.id] || 1;
                          return (
                            <div key={inventoryItem.id} className="space-y-2">
                              {Array.from({ length: Math.min(qty, 3) }).map((_, idx) => (
                                <div
                                  key={idx}
                                  className={`border-2 border-border rounded-lg p-4 bg-white ${
                                    labelSize === 'small'
                                      ? 'aspect-3/2'
                                      : labelSize === 'medium'
                                      ? 'aspect-5/3'
                                      : 'aspect-8/5'
                                  }`}
                                >
                                  <div className="h-full flex flex-col justify-between">
                                    {labelSize !== 'small' && (
                                      <div className="text-center">
                                        <p className="font-bold text-sm truncate">
                                          {product.name}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                          {variant.color?.name || 'N/A'} / {inventoryItem.size}
                                        </p>
                                      </div>
                                    )}

                                    <div className="flex justify-center my-2">
                                      <div className="text-center">
                                        <div className="font-mono text-lg font-bold text-primary">{inventoryItem.sku}</div>
                                      </div>
                                    </div>

                                    <div className="text-center">
                                      <p className="font-mono text-xs text-primary font-bold">
                                        {inventoryItem.sku}
                                      </p>
                                      <p className="text-lg font-bold text-green-600 mt-1">
                                        ৳{product.price.toFixed(2)}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              ))}
                              {qty > 3 && (
                                <p className="text-xs text-muted-foreground text-center">
                                  +{qty - 3} more
                                </p>
                              )}
                            </div>
                          );
                        })
                    )}
                  </div>

                  {/* Label Specs */}
                  <div className="mt-6 p-4 rounded-lg bg-muted/30">
                    <h4 className="font-semibold text-sm mb-2">Label Specifications</h4>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-muted-foreground">Size:</span>
                        <p className="font-medium">{LABEL_SIZES[labelSize].name}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Format:</span>
                        <p className="font-medium">Grid Layout</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">SKU:</span>
                        <p className="font-medium">Text Display</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Printer:</span>
                        <p className="font-medium">Thermal / Laser</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
