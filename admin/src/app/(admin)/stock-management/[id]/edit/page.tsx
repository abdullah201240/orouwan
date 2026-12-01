"use client";
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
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
import { ArrowLeft, TrendingUp, TrendingDown, Package, Loader2 } from 'lucide-react';
import { stockService } from '@/services/stock.service';

export default function EditStockPage() {
  const router = useRouter();
  const params = useParams();
  const stockId = params.id as string;

  const [stock, setStock] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [formData, setFormData] = useState({
    adjustmentType: 'add',
    quantity: '',
    reason: '',
    notes: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchStock = async () => {
      try {
        setIsLoading(true);
        const data = await stockService.getById(stockId);
        setStock(data);
      } catch (error) {
        Swal.fire({
          title: 'Error',
          text: 'Failed to load stock data',
          icon: 'error',
        });
      } finally {
        setIsLoading(false);
      }
    };

    if (stockId) {
      fetchStock();
    }
  }, [stockId]);

  const calculateNewQuantity = () => {
    const adjustmentQty = parseFloat(formData.quantity) || 0;
    const currentQuantity = stock?.stock || 0;
    
    if (formData.adjustmentType === 'add') {
      return currentQuantity + adjustmentQty;
    } else if (formData.adjustmentType === 'remove') {
      return currentQuantity - adjustmentQty;
    } else if (formData.adjustmentType === 'set') {
      return adjustmentQty;
    }
    return currentQuantity;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const isDark = document.documentElement.classList.contains('dark');

    try {
      const newQuantity = calculateNewQuantity();
      
      if (newQuantity < 0) {
        Swal.fire({
          title: 'Error',
          text: 'Quantity cannot be negative',
          icon: 'error',
          background: isDark ? '#1a1a1a' : '#ffffff',
          color: isDark ? '#f5f5f5' : '#1a1a1a',
        });
        setIsSubmitting(false);
        return;
      }

      await stockService.adjustStock(stockId, {
        movementType: formData.adjustmentType === 'set' ? 'ADJUST' : formData.adjustmentType === 'add' ? 'IN' : 'OUT',
        quantity: parseFloat(formData.quantity),
        reason: formData.reason,
        reference: formData.notes,
      });

      Swal.fire({
        title: 'Success!',
        text: 'Stock has been updated successfully',
        icon: 'success',
        timer: 2000,
        timerProgressBar: true,
        showConfirmButton: false,
        background: isDark ? '#1a1a1a' : '#ffffff',
        color: isDark ? '#f5f5f5' : '#1a1a1a',
      }).then(() => {
        router.push(`/stock-management/${stockId}`);
      });
    } catch (error) {
      Swal.fire({
        title: 'Error',
        text: 'Failed to update stock',
        icon: 'error',
        background: isDark ? '#1a1a1a' : '#ffffff',
        color: isDark ? '#f5f5f5' : '#1a1a1a',
      });
    } finally {
      setIsSubmitting(false);
    }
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

  const newQuantity = calculateNewQuantity();
  const currentQuantity = stock?.stock || 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => router.push(`/stock-management/${stockId}`)}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Edit Stock</h1>
          <p className="text-sm text-muted-foreground">{stock.productName} - {stock.colorName} / {stock.size} ({stock.sku})</p>
        </div>
      </div>

      <div className="rounded-lg bg-muted/30 p-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Package className="h-5 w-5" />
          Current Stock
        </h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-card border rounded-lg">
            <p className="text-xs text-muted-foreground">Current Quantity</p>
            <p className="text-2xl font-bold">{currentQuantity}</p>
          </div>
          <div className="p-4 bg-card border rounded-lg">
            <p className="text-xs text-muted-foreground">After Adjustment</p>
            <p className={`text-2xl font-bold ${newQuantity < currentQuantity ? 'text-red-500' : newQuantity > currentQuantity ? 'text-green-500' : ''}`}>
              {newQuantity}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="rounded-lg bg-card border p-6 space-y-4">
        <h2 className="text-lg font-semibold">Stock Adjustment</h2>
        
        <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">Adjustment Type</label>
            <Select 
              value={formData.adjustmentType} 
              onValueChange={(value) => setFormData({ ...formData, adjustmentType: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="add">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-green-500" />
                    Add Stock
                  </div>
                </SelectItem>
                <SelectItem value="remove">
                  <div className="flex items-center gap-2">
                    <TrendingDown className="h-4 w-4 text-red-500" />
                    Remove Stock
                  </div>
                </SelectItem>
                <SelectItem value="set">
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4" />
                    Set Quantity
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Quantity</label>
            <Input
              inputMode="numeric"
              pattern="[0-9]*"
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: e.target.value.replace(/[^0-9]/g, '') })}
              placeholder="Enter quantity"
              required
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="text-sm font-medium">Reason</label>
            <Select 
              value={formData.reason} 
              onValueChange={(value) => setFormData({ ...formData, reason: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select reason" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Stock Received">Stock Received</SelectItem>
                <SelectItem value="POS Sale">POS Sale</SelectItem>
                <SelectItem value="Online Order">Online Order</SelectItem>
                <SelectItem value="Return">Return</SelectItem>
                <SelectItem value="Inventory Audit">Inventory Audit</SelectItem>
                <SelectItem value="Damaged">Damaged</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="text-sm font-medium">Notes (Optional)</label>
            <Textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Add any additional notes..."
              rows={3}
            />
          </div>
        </div>

        <div className="flex gap-2 pt-4">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Updating...' : 'Update Stock'}
          </Button>
          <Button type="button" variant="outline" onClick={() => router.push(`/stock-management/${stockId}`)}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}