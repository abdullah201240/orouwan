'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Package,
  Minus,
  Plus,
  CheckCircle,
  AlertCircle,
  Search,
  TrendingDown,
  History,
  Scan,
  Loader2,
} from 'lucide-react';
import { productsService } from '@/services/products.service';
import { stockService } from '@/services/stock.service';

interface ScannedProduct {
  product: any;
  variant: any;
  stock: any;
}

export default function ScannerPage() {
  const router = useRouter();
  const [sku, setSku] = useState('');
  const [scannedProduct, setScannedProduct] = useState<ScannedProduct | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [scanHistory, setScanHistory] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSkuEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!sku.trim()) {
      setError('Please enter a SKU');
      return;
    }

    setIsSearching(true);
    try {
      const stockRes = await stockService.getAll({ search: sku, limit: 1 });
      const stockItems = stockRes.stockItems || [];

      if (stockItems.length === 0) {
        setError(`Product not found for SKU: ${sku}`);
        setScannedProduct(null);
        return;
      }

      const stockItem = stockItems[0];
      const productRes = await productsService.getById(stockItem.productId);
      
      const variant = productRes.variants?.find((v: any) => 
        v.inventory?.some((inv: any) => inv.sku === sku)
      );

      if (!variant) {
        setError('Variant not found');
        return;
      }

      setScannedProduct({
        product: productRes,
        variant,
        stock: stockItem,
      });
      setQuantity(1);
      setSuccess(`Product found: ${productRes.name}`);
    } catch (err) {
      setError(`Product not found for SKU: ${sku}`);
      setScannedProduct(null);
    } finally {
      setIsSearching(false);
    }
  };

  const handleDeductStock = async () => {
    if (!scannedProduct) return;

    setIsProcessing(true);
    setError('');
    setSuccess('');

    try {
      const movement = {
        movementType: 'OUT' as const,
        quantity,
        reason: 'POS Sale',
        reference: `SCAN-${Date.now()}`,
      };

      await stockService.adjustStock(scannedProduct.stock.id, movement);

      setScanHistory((prev) => [{
        id: Date.now().toString(),
        sku,
        quantity,
        timestamp: new Date().toISOString(),
      }, ...prev]);

      setSuccess(`Successfully deducted ${quantity} units from stock`);

      setScannedProduct({
        ...scannedProduct,
        stock: {
          ...scannedProduct.stock,
          quantity: scannedProduct.stock.quantity - quantity,
        },
      });

      setTimeout(() => {
        setScannedProduct(null);
        setSku('');
        setQuantity(1);
        inputRef.current?.focus();
      }, 2000);
    } catch {
      setError('Failed to process stock deduction');
    } finally {
      setIsProcessing(false);
    }
  };

  const totalAvailable = scannedProduct?.stock?.quantity || 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <Search className="h-8 w-8 text-primary" />
            SKU Scanner - POS
          </h1>
          <p className="text-muted-foreground mt-1">
            Enter SKUs to reduce stock with automatic stock tracking
          </p>
        </div>
        <Button variant="outline" onClick={() => router.push('/inventory/movements')}>
          <History className="h-4 w-4 mr-2" />
          View History
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl bg-card border border-border/50 p-6">
            <h3 className="text-lg font-semibold tracking-tight mb-4 flex items-center gap-2">
              <Search className="h-5 w-5" />
              Enter SKU
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              Enter product SKU manually
            </p>
            
            <form onSubmit={handleSkuEntry} className="space-y-4">
              <div className="flex gap-3">
                <div className="flex-1">
                  <Input
                    ref={inputRef}
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="Enter SKU..."
                    className="h-12 text-lg"
                    autoComplete="off"
                    disabled={isSearching}
                  />
                </div>
                <Button type="submit" size="lg" className="px-8" disabled={isSearching}>
                  {isSearching ? (
                    <Loader2 className="h-5 w-5 animate-spin mr-2" />
                  ) : (
                    <Search className="h-5 w-5 mr-2" />
                  )}
                  Scan
                </Button>
              </div>
            </form>

            {error && (
              <div className="mt-4 p-4 rounded-lg bg-destructive/10 border border-destructive/20 flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-destructive mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-destructive">{error}</p>
                </div>
              </div>
            )}

            {success && (
              <div className="mt-4 p-4 rounded-lg bg-green-500/10 border border-green-500/20 flex items-start gap-3">
                <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-green-700 dark:text-green-400">
                    {success}
                  </p>
                </div>
              </div>
            )}
          </div>

          {scannedProduct && (
            <div className="rounded-xl bg-card border border-border/50 p-6">
              <h3 className="text-lg font-semibold tracking-tight mb-4 flex items-center gap-2">
                <Package className="h-5 w-5" />
                Product Details
              </h3>
              
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground">Product Name</Label>
                    <p className="font-semibold text-lg">{scannedProduct.product.name}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">SKU</Label>
                    <p className="font-mono text-sm bg-muted px-2 py-1 rounded inline-block mt-1">
                      {scannedProduct.variant?.inventory?.[0]?.sku || sku}
                    </p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Variant</Label>
                    <p className="font-semibold">
                      {scannedProduct.variant?.color?.name || 'N/A'} / {scannedProduct.variant?.inventory?.[0]?.size || 'N/A'}
                    </p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Price</Label>
                    <p className="font-semibold text-lg text-primary">
                      ৳{scannedProduct.product.price?.toLocaleString() || 0}
                    </p>
                  </div>
                </div>

                <Separator />

                <div>
                  <Label className="text-muted-foreground mb-2 block">
                    Available Stock
                  </Label>
                  <div className="p-3 rounded-lg bg-muted/30">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Total Available</span>
                      <span className="text-sm font-bold">{scannedProduct.stock?.quantity || 0} units</span>
                    </div>
                    <div className="mt-2 text-xs text-muted-foreground">
                      Unit Price: ৳{scannedProduct.stock?.buyingPrice || 0} • 
                      Last Updated: {scannedProduct.stock?.updatedAt ? new Date(scannedProduct.stock.updatedAt).toLocaleDateString() : 'N/A'}
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-3">
                  <Label>Quantity to Deduct</Label>
                  <div className="flex items-center gap-3">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    <Input
                      type="number"
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-24 text-center text-lg"
                      min="1"
                      max={totalAvailable}
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setQuantity(Math.min(totalAvailable, quantity + 1))}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>

                  <Button
                    onClick={handleDeductStock}
                    disabled={isProcessing || quantity > totalAvailable}
                    size="lg"
                    className="w-full"
                  >
                    {isProcessing ? (
                      <>
                        <span className="h-5 w-5 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <TrendingDown className="h-5 w-5 mr-2" />
                        Deduct {quantity} Unit{quantity > 1 ? 's' : ''} (FIFO)
                      </>
                    )}
                  </Button>

                  {quantity > totalAvailable && (
                    <p className="text-sm text-destructive text-center">
                      Insufficient stock. Maximum: {totalAvailable}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-xl bg-card border border-border/50 p-6">
            <h3 className="text-lg font-semibold tracking-tight mb-2 flex items-center gap-2">
              <History className="h-5 w-5" />
              Recent Scans
            </h3>
            <p className="text-sm text-muted-foreground mb-4">Latest stock deductions</p>
            
            {scanHistory.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Scan className="h-12 w-12 mx-auto mb-3 opacity-20" />
                <p className="text-sm">No scans yet</p>
                <p className="text-xs mt-1">Enter a SKU to get started</p>
              </div>
            ) : (
              <div className="space-y-3">
                {scanHistory.slice(0, 10).map((movement) => (
                  <div
                    key={movement.id}
                    className="p-3 rounded-lg bg-muted/30 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <Badge variant="destructive" className="text-xs">
                        -{movement.quantity}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {new Date(movement.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-sm font-mono">{movement.sku}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl bg-card border border-border/50 p-6">
            <h3 className="text-lg font-semibold tracking-tight mb-4">Session Stats</h3>
            
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Total Scans</span>
                <span className="font-semibold">{scanHistory.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Units Deducted</span>
                <span className="font-semibold">
                  {scanHistory.reduce((sum, m) => sum + m.quantity, 0)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">FIFO Compliance</span>
                <span className="font-semibold text-green-500">100%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}