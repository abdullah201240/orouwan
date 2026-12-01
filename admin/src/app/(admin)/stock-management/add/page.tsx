"use client";
import { useState, useEffect } from 'react';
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
import { Package, Info, Plus } from 'lucide-react';
import { productsService } from '@/services/products.service';
import { stockService } from '@/services/stock.service';
import type { Product, ProductVariant, InventoryItem } from '@/types/models';
import type { StockItem } from '@/services/stock.service';

interface StockVariant {
  id: string;
  variantId: string;
  color: string;
  colorHex: string;
  size: string;
  sku: string;
  inventoryId: string;
  quantity: string;
  buyingPrice: string;
  sellingPrice: string;
}

export default function AddStockPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    productId: '',
    productName: '',
    category: '',
    receivedDate: new Date().toISOString().split('T')[0],
  });
  const [variants, setVariants] = useState<StockVariant[]>([]);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch products from API
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        const response = await productsService.getAll({ limit: 100 });
        setProducts(response.data);
      } catch {
        // Silently fail - products will remain empty
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  const selectedProduct = products.find(p => p.id === formData.productId);

  const handleProductChange = async (productId: string) => {
    const product = products.find(p => p.id === productId);
    
    if (product) {
      setFormData({
        ...formData,
        productId,
        productName: product.name,
        category: product.category?.name || '',
      });
      
      // Fetch inventory items for this product's variants
      try {
        const stockResponse = await stockService.getAll({ productId });
        const stockItems = stockResponse.stockItems || [];
        
        // If inventory exists, load from there
        if (stockItems.length > 0) {
          const stockVariants: StockVariant[] = stockItems.map((item: StockItem, idx: number) => ({
            id: `stock-var-${idx}`,
            variantId: item.variantId || '',
            color: item.colorName || 'N/A',
            colorHex: item.colorHex || '#000000',
            size: item.size,
            sku: item.sku,
            inventoryId: item.id,
            buyingPrice: item.buyingPrice?.toString() || product.price.toString(),
            sellingPrice: product.price.toString(),
            quantity: '',
          }));
          setVariants(stockVariants);
        } else {
          // No inventory yet, load from product variants
          const stockVariants: StockVariant[] = [];
          (product.variants || []).forEach((variant: ProductVariant, vIdx: number) => {
            (variant.inventory || []).forEach((inv: InventoryItem, iIdx: number) => {
              stockVariants.push({
                id: `stock-var-${vIdx}-${iIdx}`,
                variantId: variant.id,
                color: variant.color?.name || 'N/A',
                colorHex: variant.color?.hexCode || '#000000',
                size: inv.size,
                sku: inv.sku,
                inventoryId: inv.id,
                buyingPrice: inv.buyingPrice?.toString() || product.price.toString(),
                sellingPrice: product.price.toString(),
                quantity: '',
              });
            });
          });
          
          // If still no variants from product, create placeholder for each variant/color/size combo
          if (stockVariants.length === 0 && product.variants?.length > 0) {
            product.variants.forEach((variant: ProductVariant, vIdx: number) => {
              const sizes = variant.inventory?.length > 0 
                ? variant.inventory.map((inv: InventoryItem) => inv.size)
                : ['S', 'M', 'L', 'XL']; // Default sizes
              
              sizes.forEach((size: string, sIdx: number) => {
                stockVariants.push({
                  id: `stock-var-${vIdx}-${sIdx}`,
                  variantId: variant.id,
                  color: variant.color?.name || 'N/A',
                  colorHex: variant.color?.hexCode || '#000000',
                  size: size,
                  sku: variant.slug ? `${variant.slug}-${size.toLowerCase()}` : '',
                  inventoryId: '',
                  buyingPrice: product.price.toString(),
                  sellingPrice: product.price.toString(),
                  quantity: '',
                });
              });
            });
          }
          
          setVariants(stockVariants);
        }
      } catch {
        setVariants([]);
      }
    }
  };

  const addVariant = () => {
    // Don't allow manual variant addition in new system
    Swal.fire({
      title: 'Not Allowed',
      text: 'Variants are automatically loaded from the product. Please select a product first.',
      icon: 'info',
      confirmButtonColor: '#2563eb',
    });
  };

  const updateVariant = (id: string, field: keyof StockVariant, value: string) => {
    // Only allow integer values for quantity
    if (field === 'quantity') {
      // Remove any non-digit characters
      const intValue = value.replace(/[^0-9]/g, '');
      setVariants(variants.map(v => {
        if (v.id === id) {
          return { ...v, [field]: intValue };
        }
        return v;
      }));
    } else {
      setVariants(variants.map(v => {
        if (v.id === id) {
          return { ...v, [field]: value };
        }
        return v;
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate all variants have required fields
    const hasEmptyVariants = variants.some(v => !v.quantity || parseFloat(v.quantity) <= 0);
    if (hasEmptyVariants) {
      Swal.fire({
        title: 'Error!',
        text: 'Please enter valid quantities for all variants',
        icon: 'error',
        confirmButtonColor: '#2563eb',
      });
      return;
    }
    
    setIsSubmitting(true);
    const isDark = document.documentElement.classList.contains('dark');

    try {
      // Prepare stock entries for API
      const entries = variants.map(v => ({
        variantId: v.variantId,
        size: v.size,
        quantity: parseInt(v.quantity),
        buyingPrice: parseFloat(v.buyingPrice) || selectedProduct?.price || 0,
        sellingPrice: parseFloat(v.sellingPrice) || undefined,
      }));
      
      // Call API to add stock
      await stockService.addStock({
        productId: formData.productId,
        entries,
        notes: notes || undefined,
        receivedDate: formData.receivedDate,
      });
      
      const totalQuantity = entries.reduce((sum, e) => sum + e.quantity, 0);
      
      Swal.fire({
        title: 'Success!',
        html: `Added <strong>${totalQuantity}</strong> units to stock`,
        icon: 'success',
        timer: 2500,
        timerProgressBar: true,
        showConfirmButton: false,
        background: isDark ? '#1a1a1a' : '#ffffff',
        color: isDark ? '#f5f5f5' : '#1a1a1a',
      }).then(() => router.push('/stock-management'));
    } catch {
      Swal.fire({
        title: 'Error!',
        text: 'Failed to add stock. Please try again.',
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
      <form onSubmit={handleSubmit}>
        <div className="rounded-xl bg-card p-6 lg:p-8 space-y-8">
          {/* Product Selection */}
          <div className="space-y-6">
            <h3 className="text-lg font-semibold tracking-tight">Select Product</h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label htmlFor="product" className="text-sm font-semibold tracking-wide">Product <span className="text-destructive">*</span></label>
                <Select value={formData.productId} onValueChange={handleProductChange}>
                  <SelectTrigger className="bg-muted/20 border-0 h-11"><SelectValue placeholder="Choose product..." /></SelectTrigger>
                  <SelectContent>
                    {products.map((product: Product) => (
                      <SelectItem key={product.id} value={product.id}>
                        <div className="flex flex-col">
                          <span className="font-medium">{product.name}</span>
                          <span className="text-xs text-muted-foreground">{product.category?.name || 'N/A'}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label htmlFor="notes" className="text-sm font-semibold tracking-wide">Notes</label>
                <textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Enter any notes about this stock entry"
                  className="w-full bg-muted/20 border-0 h-20 p-3 rounded-lg resize-none"
                  rows={3}
                />
              </div>
            </div>

            {selectedProduct && (() => {
              const firstVariant = selectedProduct.variants?.[0];
              const defaultIdx = firstVariant?.defaultImageIndex || 0;
              const productImage = firstVariant?.images?.[defaultIdx]?.imageUrl || firstVariant?.images?.[0]?.imageUrl || '';
              
              return (
                <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col sm:flex-row gap-5 items-start">
                  {productImage && (
                    <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-lg overflow-hidden border border-border bg-muted/30 shrink-0">
                      <img
                        src={productImage}
                        alt={selectedProduct.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex-1 space-y-2.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-[#9A7B4D]" />
                      <span className="text-xs font-semibold tracking-wider uppercase text-muted-foreground">Product Details</span>
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-foreground truncate">{selectedProduct.name}</h4>
                      <p className="text-xs text-muted-foreground mt-0.5">{selectedProduct.category?.name || 'Uncategorized'}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4 pt-1">
                      <div>
                        <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground block">Base Price</span>
                        <span className="text-sm font-semibold text-foreground">TK {selectedProduct.price}</span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground block">Status</span>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium capitalize ${
                          selectedProduct.status === 'active' ? 'bg-green-500/10 text-green-700 dark:text-green-400' : 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400'
                        }`}>
                          {selectedProduct.status}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Stock Variants */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold tracking-tight">Stock Variants</h3>
              <Button type="button" onClick={addVariant} variant="outline" size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Add Variant
              </Button>
            </div>

            {/* Stock Information */}
            {formData.productName && (
              <div className="rounded-lg bg-blue-500/10 border border-blue-500/20 p-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Product</p>
                    <p className="text-sm font-bold mt-1">{formData.productName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Unit Price</p>
                    <p className="text-sm font-bold mt-1">TK {selectedProduct?.price || 0}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-4">
              {variants.length === 0 ? (
                <div className="text-center py-12 rounded-lg bg-muted/20">
                  <Package className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
                  <p className="text-sm text-muted-foreground">Select a product to load its variants</p>
                </div>
              ) : (
                variants.map((variant, index) => (
                  <div key={variant.id} className="rounded-lg bg-linear-to-br from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 border border-blue-200 dark:border-blue-800 p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-blue-900 dark:text-blue-100">Variant {index + 1}</span>
                        <div className="flex items-center gap-2">
                          <div className="h-4 w-4 rounded border border-gray-300" style={{ backgroundColor: variant.colorHex }} />
                          <span className="text-xs font-medium text-blue-700 dark:text-blue-300">{variant.color}</span>
                        </div>
                        <span className="text-xs font-bold text-blue-600 dark:text-blue-400">/</span>
                        <span className="text-xs font-bold text-blue-700 dark:text-blue-300">{variant.size}</span>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                      <div className="space-y-2 lg:col-span-1">
                        <label className="text-xs font-semibold tracking-wide text-blue-700 dark:text-blue-300">SKU</label>
                        <div className="bg-white dark:bg-gray-900 rounded-lg px-3 py-2 text-sm font-mono font-bold text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-700">
                          {variant.sku}
                        </div>
                      </div>

                      
                      <div className="space-y-2 lg:col-span-1">
                        <label className="text-xs font-semibold tracking-wide text-blue-700 dark:text-blue-300">Quantity <span className="text-destructive">*</span></label>
                        <Input 
                          inputMode="numeric"
                          pattern="[0-9]*"
                          placeholder="0" 
                          value={variant.quantity} 
                          onChange={(e) => updateVariant(variant.id, 'quantity', e.target.value)} 
                          required 
                          className="bg-white dark:bg-gray-900 border-blue-200 dark:border-blue-700 h-10 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" 
                        />
                      </div>

                    </div>
                  </div>
                ))
              )}
            </div>

            {selectedProduct && (
              <div className="rounded-lg bg-blue-500/10 border border-blue-500/20 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-start gap-3">
                    <Info className="h-5 w-5 text-blue-500 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-blue-700 dark:text-blue-400">Total Stock Summary</p>
                      <p className="text-sm text-blue-600 dark:text-blue-300">
                        <strong>Variants:</strong> {variants.length}
                      </p>
                      <p className="text-sm text-blue-600 dark:text-blue-300">
                        <strong>Total Quantity:</strong> {variants.reduce((sum, v) => sum + (parseFloat(v.quantity) || 0), 0)} units
                      </p>
                      <p className="text-sm text-blue-600 dark:text-blue-300">
                        <strong>Total Value:</strong> TK {variants.reduce((sum, v) => sum + (parseFloat(v.quantity) || 0) * selectedProduct.price, 0).toLocaleString('en-BD')}
                      </p>
                    </div>
                  </div>
                  <Package className="h-12 w-12 text-blue-500/30" />
                </div>
              </div>
            )}
          </div>

          {/* Additional Information */}
          <div className="space-y-6">
            <h3 className="text-lg font-semibold tracking-tight">Additional Notes</h3>
            <div className="space-y-2">
              <label htmlFor="notes" className="text-sm font-semibold tracking-wide">Notes</label>
              <Textarea id="notes" placeholder="Add any notes about this stock..." value={notes} onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNotes(e.target.value)} className="bg-muted/20 border-0 min-h-32 resize-none focus-visible:ring-2 focus-visible:ring-ring/20" />
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-6 border-t border-muted/30">
            <Button type="button" variant="ghost" className="w-full sm:w-auto hover:bg-muted/50" onClick={() => router.back()}>Cancel</Button>
            <Button type="submit" className="w-full sm:w-auto min-w-40" disabled={isSubmitting}>
              {isSubmitting ? (<span className="flex items-center gap-2"><span className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />Adding...</span>) : 'Add Stock'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
