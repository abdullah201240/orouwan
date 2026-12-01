"use client";
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Package, MapPin, Calendar, DollarSign, FileText, TrendingUp, Loader2 } from 'lucide-react';
import { stockService } from '@/services/stock.service';

export default function StockDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const stockId = params.id as string;

  const [stock, setStock] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchStock = async () => {
      try {
        setIsLoading(true);
        const data = await stockService.getById(stockId);
        setStock(data);
      } catch (error) {
      } finally {
        setIsLoading(false);
      }
    };

    if (stockId) {
      fetchStock();
    }
  }, [stockId]);

  const formatCurrency = (amount: number) => {
    return `৳ ${amount.toLocaleString('en-BD')}`;
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { label: string; color: string }> = {
      'in-stock': { label: 'In Stock', color: 'bg-green-500' },
      'low-stock': { label: 'Low Stock', color: 'bg-yellow-500' },
      'out-of-stock': { label: 'Out of Stock', color: 'bg-red-500' },
    };
    const config = statusConfig[status] || statusConfig['in-stock'];
    
    return (
      <Badge variant="outline" className="gap-2">
        <div className={`h-2 w-2 rounded-full ${config.color}`} />
        {config.label}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!stock) {
    return (
      <div className="p-8 text-center">
        <p className="text-muted-foreground">Stock not found</p>
        <Button onClick={() => router.push('/stock-management')} className="mt-4">
          Back to Stock Management
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => router.push('/stock-management')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{stock.productName || 'Stock Details'}</h1>
          <p className="text-sm text-muted-foreground">{stock.colorName} / {stock.size} ({stock.sku})</p>
        </div>
      </div>

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg bg-muted/30 p-4">
          <p className="text-xs text-muted-foreground">Category</p>
          <p className="text-sm font-bold">{stock.categoryName || 'N/A'}</p>
        </div>
        <div className="rounded-lg bg-muted/30 p-4">
          <p className="text-xs text-muted-foreground">Quantity</p>
          <p className="text-xl font-bold">{stock.stock || 0} units</p>
        </div>
        <div className="rounded-lg bg-muted/30 p-4">
          <p className="text-xs text-muted-foreground">Status</p>
          {getStatusBadge(stock.status)}
        </div>
      </div>

      <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
        <div className="rounded-lg bg-muted/30 p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Package className="h-5 w-5" />
            Stock Information
          </h2>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-muted-foreground">SKU</span>
              <span className="font-mono">{stock.sku || 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Quantity</span>
              <span className="font-semibold">{stock.stock || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Color / Size</span>
              <span className="font-semibold">{stock.colorName || 'N/A'} / {stock.size || 'N/A'}</span>
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-muted/30 p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Timeline
          </h2>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Date Added</span>
              <span className="font-semibold">{stock.receivedDate ? new Date(stock.receivedDate).toLocaleDateString() : 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Last Updated</span>
              <span className="font-semibold">{stock.updatedAt ? new Date(stock.updatedAt).toLocaleDateString() : 'N/A'}</span>
            </div>
          </div>
        </div>
      </div>

      {(stock.notes || stock.description) && (
        <div className="rounded-lg bg-muted/30 p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Notes
          </h2>
          <p className="text-muted-foreground">{stock.notes || stock.description || 'No notes'}</p>
        </div>
      )}

      <div className="flex gap-2">
        <Button onClick={() => router.push(`/stock-management/${stockId}/edit`)}>
          Edit Stock
        </Button>
        <Button variant="outline" onClick={() => router.push('/stock-management')}>
          Back to List
        </Button>
      </div>
    </div>
  );
}