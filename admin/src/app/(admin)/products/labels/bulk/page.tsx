'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Search,
  Printer,
  Download,
  Package,
  Filter,
  Tag,
  CheckSquare,
  Square,
} from 'lucide-react';
import { productsService } from '@/services/products.service';
import { generateLabelHTML, printLabels, downloadLabels, LabelData, LABEL_SIZES } from '@/lib/label-printer';
import type { Product } from '@/types/models';

export default function BulkLabelPrintingPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [labelSize, setLabelSize] = useState<'small' | 'medium' | 'large'>('medium');
  const [labelsPerVariant, setLabelsPerVariant] = useState(1);
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        const response = await productsService.getAll({ limit: 100 });
        setProducts(response.data);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.slug.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory =
      categoryFilter === 'all' || product.categoryId === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  const toggleProduct = (productId: string) => {
    setSelectedProducts((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const selectAll = () => {
    if (selectedProducts.length === filteredProducts.length) {
      setSelectedProducts([]);
    } else {
      setSelectedProducts(filteredProducts.map((p: Product) => p.id));
    }
  };

  const generateAllLabels = (): LabelData[] => {
    const labels: LabelData[] = [];

    products.forEach((product) => {
      if (selectedProducts.includes(product.id)) {
        product.variants.forEach((variant) => {
          // Each variant can have multiple inventory items
          variant.inventory.forEach((inv) => {
            for (let i = 0; i < labelsPerVariant; i++) {
              labels.push({
                productName: product.name,
                variant: `${variant.color?.name || 'N/A'} / ${inv.size}`,
                sku: inv.sku,
                price: product.price,
                currency: '৳',
              });
            }
          });
        });
      }
    });

    return labels;
  };

  const handlePrint = () => {
    const labels = generateAllLabels();
    if (labels.length === 0) return;

    const html = generateLabelHTML(labels, labelSize, 'grid');
    printLabels(html);
  };

  const handleDownload = () => {
    const labels = generateAllLabels();
    if (labels.length === 0) return;

    const html = generateLabelHTML(labels, labelSize, 'grid');
    downloadLabels(html, `bulk-labels-${new Date().toISOString().split('T')[0]}`);
  };

  const totalLabels = selectedProducts.reduce((sum, productId) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return sum;
    // Count total inventory items across all variants
    const inventoryCount = product.variants.reduce((count, v) => count + v.inventory.length, 0);
    return sum + (inventoryCount * labelsPerVariant);
  }, 0);

  const categories = ['all', ...Array.from(new Set(products.map((p: Product) => p.categoryId).filter(Boolean)))];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Bulk Label Printing</h1>
          <p className="text-muted-foreground mt-1">
            Print SKU labels for multiple products at once
          </p>
        </div>
      </div>

      {/* Configuration Panel */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Print Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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

            <div className="space-y-2">
              <Label>Labels per Variant</Label>
              <Input
                type="number"
                min="1"
                value={labelsPerVariant}
                onChange={(e) =>
                  setLabelsPerVariant(Math.max(1, parseInt(e.target.value) || 1))
                }
              />
            </div>

            <div className="space-y-2">
              <Label>Total Labels</Label>
              <div className="flex items-center h-10 px-3 rounded-md border border-input bg-muted/30">
                <span className="text-lg font-bold">{totalLabels}</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Actions</Label>
              <div className="flex gap-2">
                <Button
                  onClick={handlePrint}
                  disabled={selectedProducts.length === 0}
                  className="flex-1"
                >
                  <Printer className="h-4 w-4 mr-2" />
                  Print
                </Button>
                <Button
                  onClick={handleDownload}
                  disabled={selectedProducts.length === 0}
                  variant="outline"
                  className="flex-1"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Search Products</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by name or SKU..."
                  className="pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Category</Label>
              <Select
                value={categoryFilter}
                onValueChange={setCategoryFilter}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat: string) => (
                    <SelectItem key={cat} value={cat}>
                      {cat === 'all' ? 'All Categories' : cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-between mt-4">
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={selectAll}
              >
                {selectedProducts.length === filteredProducts.length ? (
                  <>
                    <CheckSquare className="h-4 w-4 mr-2" />
                    Deselect All
                  </>
                ) : (
                  <>
                    <Square className="h-4 w-4 mr-2" />
                    Select All
                  </>
                )}
              </Button>
              <Badge variant="secondary">
                {selectedProducts.length} product(s) selected
              </Badge>
            </div>

            <Badge variant="outline">
              {filteredProducts.length} product(s) found
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Product Selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredProducts.map((product) => {
          const isSelected = selectedProducts.includes(product.id);
          return (
            <Card
              key={product.id}
              className={`cursor-pointer transition-all ${
                isSelected
                  ? 'border-primary bg-primary/5 shadow-md'
                  : 'hover:border-primary/50'
              }`}
              onClick={() => toggleProduct(product.id)}
            >
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      {isSelected ? (
                        <CheckSquare className="h-5 w-5 text-primary" />
                      ) : (
                        <Square className="h-5 w-5 text-muted-foreground" />
                      )}
                      <h3 className="font-semibold">{product.name}</h3>
                    </div>

                    <div className="space-y-1 text-sm text-muted-foreground ml-7">
                      <div className="flex items-center gap-2">
                        <Package className="h-3 w-3" />
                        <span>{product.category?.name || 'N/A'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Tag className="h-3 w-3" />
                        <span>{product.variants.length} color variants</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Package className="h-3 w-3" />
                        <span>{product.variants.reduce((sum, v) => sum + v.inventory.length, 0)} SKUs</span>
                      </div>
                    </div>
                  </div>

                  <Badge
                    variant={product.status === 'active' ? 'default' : 'secondary'}
                  >
                    {product.status}
                  </Badge>
                </div>

                {/* Variants Preview */}
                <div className="mt-4 pt-4 border-t">
                  <p className="text-xs text-muted-foreground mb-2">Sample SKUs:</p>
                  <div className="flex flex-wrap gap-1">
                    {product.variants.slice(0, 2).flatMap(variant =>
                      variant.inventory.slice(0, 2).map((inv) => (
                        <Badge key={inv.id} variant="outline" className="text-xs">
                          {variant.color?.name || 'N/A'} / {inv.size}
                        </Badge>
                      ))
                    )}
                    {product.variants.reduce((sum, v) => sum + v.inventory.length, 0) > 4 && (
                      <Badge variant="outline" className="text-xs">
                        +{product.variants.reduce((sum, v) => sum + v.inventory.length, 0) - 4} more
                      </Badge>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filteredProducts.length === 0 && (
        <Card>
          <CardContent className="pt-6 text-center">
            <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-20" />
            <p className="text-muted-foreground">No products found</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
