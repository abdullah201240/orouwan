'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';
import { getOrderById, editOrder, type OrderResponse } from '@/services/orders.service';
import { productsService } from '@/services/products.service';
import type { Product } from '@/types/models';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ArrowLeft, MapPin, Package, Trash2, Plus, Search, Minus, Save, X } from 'lucide-react';
import Image from 'next/image';

export default function EditOrderPage({ params }: { params: Promise<{ orderId: string }> }) {
  const router = useRouter();
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form states
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [address, setAddress] = useState('');
  const [apartment, setApartment] = useState('');
  const [shippingZone, setShippingZone] = useState('dhaka');
  const [couponCode, setCouponCode] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<any[]>([]);
  const [discount, setDiscount] = useState<number>(0);
  const [shippingCost, setShippingCost] = useState<number>(0);
  
  // Payment states
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [paymentStatus, setPaymentStatus] = useState('pending');
  const [receivedAmount, setReceivedAmount] = useState<number>(0);

  // Search products states
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [searchProductQuery, setSearchProductQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedColorVariant, setSelectedColorVariant] = useState<any | null>(null);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedQty, setSelectedQty] = useState<number>(1);
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [successFeedback, setSuccessFeedback] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const resolvedParams = await params;
        const [orderRes, productsRes] = await Promise.all([
          getOrderById(resolvedParams.orderId),
          productsService.getAll({ limit: 100 }),
        ]);

        if (orderRes.data) {
          const o = orderRes.data;
          if (o.status === 'cancelled') {
            Swal.fire({
              title: 'Error!',
              text: 'Cannot edit a cancelled order.',
              icon: 'error',
              confirmButtonColor: '#000000',
            }).then(() => {
              router.push(`/orders/${o.id}`);
            });
            return;
          }
          setOrder(o);
          setCustomerName(o.customerName);
          setCustomerEmail(o.customerEmail);
          setCustomerPhone(o.customerPhone);
          setAddress(o.shippingAddress.address);
          setApartment(o.shippingAddress.apartment || '');
          setShippingZone(o.shippingAddress.shippingZone || 'dhaka');
          setNotes(o.notes || '');
          setDiscount(Number(o.discount) || 0);
          setShippingCost(Number(o.shippingCost) || 0);
          setPaymentMethod(o.paymentMethod || 'cod');
          setPaymentStatus(o.paymentStatus || 'pending');
          setReceivedAmount(Number(o.receivedAmount || 0));

          setItems(o.items.map((item) => ({
            productId: item.productId,
            variantId: item.variantId,
            size: item.size,
            quantity: item.quantity,
            productName: item.productName,
            variantName: item.variantName,
            price: Number(item.price),
            color: item.color,
            imageUrl: item.imageUrl || '',
          })));
        }

        if (productsRes.data) {
          setAllProducts(productsRes.data);
        }
      } catch (err) {
        console.error('Failed to load order data:', err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [params]);

  useEffect(() => {
    // Automatically adjust shipping fee based on subtotal free shipping threshold
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    if (subtotal >= 3000) {
      setShippingCost(0);
    } else {
      const defaultZoneFee = shippingZone === 'dhaka' ? 80 : (shippingZone === 'sub_dhaka' ? 100 : 130);
      setShippingCost(defaultZoneFee);
    }
  }, [items, shippingZone]);

  const handleUpdateItemQty = (index: number, delta: number) => {
    const updated = [...items];
    const newQty = updated[index].quantity + delta;
    if (newQty > 0) {
      updated[index].quantity = newQty;
      setItems(updated);
    }
  };

  const handleRemoveItem = (index: number) => {
    const updated = items.filter((_, i) => i !== index);
    setItems(updated);
  };

  const handleUpdateItemVariant = (index: number, variantId: string) => {
    const updated = [...items];
    const item = updated[index];
    const product = allProducts.find((p) => p.id === item.productId);
    if (!product) return;

    const variant = product.variants.find((v) => v.id === variantId);
    if (!variant) return;

    const newSize = variant.inventory.find((inv: any) => inv.size === item.size)?.size || variant.inventory[0]?.size || '';

    updated[index] = {
      ...item,
      variantId: variant.id,
      variantName: variant.color?.name || '',
      color: variant.color?.name || '',
      imageUrl: variant.images[0]?.imageUrl || '',
      size: newSize,
    };
    setItems(updated);
  };

  const handleUpdateItemSize = (index: number, size: string) => {
    const updated = [...items];
    updated[index] = {
      ...updated[index],
      size,
    };
    setItems(updated);
  };

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    setSelectedColorVariant(product.variants[0] || null);
    setSelectedSize(product.variants[0]?.inventory[0]?.size || '');
    setSelectedQty(1);
  };

  const handleOpenChangeCatalog = (open: boolean) => {
    setIsCatalogOpen(open);
    if (!open) {
      setSelectedProduct(null);
      setSelectedColorVariant(null);
      setSelectedSize('');
      setSelectedQty(1);
      setSearchProductQuery('');
      setSuccessFeedback(null);
    }
  };

  const handleAddProductToOrder = () => {
    if (!selectedProduct || !selectedColorVariant || !selectedSize) return;

    const existingIndex = items.findIndex(
      (item) => item.variantId === selectedColorVariant.id && item.size === selectedSize
    );

    const price = Number(selectedProduct.price);

    if (existingIndex > -1) {
      const updated = [...items];
      updated[existingIndex].quantity += selectedQty;
      setItems(updated);
    } else {
      setItems([
        ...items,
        {
          productId: selectedProduct.id,
          variantId: selectedColorVariant.id,
          size: selectedSize,
          quantity: selectedQty,
          productName: selectedProduct.name,
          variantName: selectedColorVariant.color?.name || '',
          price,
          color: selectedColorVariant.color?.name || '',
          imageUrl: selectedColorVariant.images[0]?.imageUrl || '',
        },
      ]);
    }

    setSuccessFeedback(
      `Added ${selectedQty}x ${selectedProduct.name} (${selectedColorVariant.color?.name || 'Default'} - ${selectedSize})`
    );
    setTimeout(() => {
      setSuccessFeedback(null);
    }, 3000);

    // Keep product selected but reset size & qty for easy multi-adding
    setSelectedSize(selectedColorVariant?.inventory[0]?.size || '');
    setSelectedQty(1);
  };

  const handleSaveEdit = async () => {
    if (!order) return;
    if (items.length === 0) {
      Swal.fire({
        title: 'Error!',
        text: 'Order must contain at least one item.',
        icon: 'error',
        confirmButtonColor: '#000000',
      });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        customerName,
        customerEmail,
        customerPhone,
        shippingAddress: {
          address,
          apartment: apartment || undefined,
          shippingZone,
        },
        items: items.map((item) => ({
          variantId: item.variantId,
          size: item.size,
          quantity: item.quantity,
        })),
        couponCode: couponCode || undefined,
        notes: notes || undefined,
        discount: Number(discount),
        shippingCost: Number(shippingCost),
        paymentMethod,
        paymentStatus,
        receivedAmount: Number(receivedAmount),
      };

      const resolvedParams = await params;
      const { data, error } = await editOrder(resolvedParams.orderId, payload);

      if (error) {
        Swal.fire({
          title: 'Error!',
          text: error.message,
          icon: 'error',
          confirmButtonColor: '#000000',
        });
        return;
      }

      if (data) {
        Swal.fire({
          title: 'Updated!',
          text: 'Order details and calculations updated successfully.',
          icon: 'success',
          confirmButtonColor: '#000000',
          timer: 2000,
          timerProgressBar: true,
        }).then(() => {
          router.push(`/orders/${resolvedParams.orderId}`);
          router.refresh();
        });
      }
    } catch (err) {
      Swal.fire({
        title: 'Error!',
        text: 'An error occurred while saving',
        icon: 'error',
        confirmButtonColor: '#000000',
      });
    } finally {
      setSaving(false);
    }
  };

  const estimateSubtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const estimateTotal = Math.max(0, estimateSubtotal + Number(shippingCost) - Number(discount));

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-100">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold mb-4">Order not found</h2>
        <Link href="/orders">
          <Button>Back to Orders</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href={`/orders/${order.id}`}>
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Order Details
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-sans">Edit Order</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Adjust products, quantities, customer details, or shipping address for {order.orderNumber}
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <Link href={`/orders/${order.id}`}>
            <Button variant="outline" size="sm">
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
          </Link>
          <Button onClick={handleSaveEdit} disabled={saving} size="sm">
            <Save className="h-4 w-4 mr-2" />
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (Address & Items) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Shipping Address */}
          <Card className="rounded-xl border border-border/50 bg-card/60 backdrop-blur-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg font-semibold font-sans">
                <MapPin className="h-5 w-5 text-primary" />
                Shipping Address
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground">Address Street</label>
                  <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Address line 1" className="bg-background/50 h-10 rounded-lg" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground">Apartment, suite, etc. (Optional)</label>
                  <Input value={apartment} onChange={(e) => setApartment(e.target.value)} placeholder="Apt, suite, unit" className="bg-background/50 h-10 rounded-lg" />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="text-xs font-semibold text-muted-foreground">Shipping Zone</label>
                  <Select value={shippingZone} onValueChange={setShippingZone}>
                    <SelectTrigger className="bg-background/50 h-10 rounded-lg">
                      <SelectValue placeholder="Select shipping zone" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-border/50 shadow-xl">
                      <SelectItem value="dhaka">Inside Dhaka (৳80)</SelectItem>
                      <SelectItem value="sub_dhaka">Sub Dhaka (৳100)</SelectItem>
                      <SelectItem value="outside_dhaka">Outside Dhaka (৳130)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Items List */}
          <Card className="rounded-xl border border-border/50 bg-card/60 backdrop-blur-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg font-semibold font-sans">
                <Package className="h-5 w-5 text-primary" />
                Order Items ({items.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                {items.map((item, index) => (
                  <div key={`${item.variantId}-${item.size}-${index}`} className="flex gap-4 p-4 border rounded-xl bg-card/30 items-center hover:bg-card/50 transition-colors">
                    {item.imageUrl ? (
                      <div className="relative w-16 h-16 shrink-0 rounded-lg overflow-hidden bg-muted">
                        <Image src={item.imageUrl} alt={item.productName} fill className="object-cover" />
                      </div>
                    ) : (
                      <div className="w-16 h-16 shrink-0 rounded-lg bg-muted flex items-center justify-center">
                        <Package className="h-8 w-8 text-muted-foreground/50" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-sm truncate">{item.productName}</h4>
                      {(() => {
                        const product = allProducts.find((p) => p.id === item.productId);
                        if (!product) {
                          return (
                            <p className="text-xs text-muted-foreground">Size: {item.size} • Color: {item.color}</p>
                          );
                        }

                        const currentVariant = product.variants.find((v) => v.id === item.variantId);

                        return (
                          <div className="flex flex-wrap items-center gap-3 mt-1.5">
                            {/* Color/Variant Select */}
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Color:</span>
                              <Select
                                value={item.variantId}
                                onValueChange={(val) => handleUpdateItemVariant(index, val)}
                              >
                                <SelectTrigger className="h-7 px-2.5 py-1 text-xs bg-background/50 border-border/50 rounded-md focus:ring-1 focus:ring-primary">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl border border-border/50 bg-card/90 backdrop-blur-md shadow-xl">
                                  {product.variants.map((v) => (
                                    <SelectItem key={v.id} value={v.id} className="text-xs hover:bg-accent focus:bg-accent rounded-lg">
                                      {v.color?.name || 'Default'}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>

                            {/* Size Select */}
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Size:</span>
                              <Select
                                value={item.size}
                                onValueChange={(val) => handleUpdateItemSize(index, val)}
                              >
                                <SelectTrigger className="h-7 px-2.5 py-1 text-xs bg-background/50 border-border/50 rounded-md focus:ring-1 focus:ring-primary">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl border border-border/50 bg-card/90 backdrop-blur-md shadow-xl">
                                  {currentVariant?.inventory.map((inv: any) => (
                                    <SelectItem key={inv.id} value={inv.size} className="text-xs hover:bg-accent focus:bg-accent rounded-lg">
                                      {inv.size} ({inv.stock} in stock)
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                        );
                      })()}
                      <p className="text-xs font-bold mt-1 text-primary">৳{item.price.toLocaleString()}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="icon" className="h-8 w-8 rounded-full" onClick={() => handleUpdateItemQty(index, -1)}>
                        <Minus className="h-4 w-4" />
                      </Button>
                      <span className="text-sm font-semibold w-8 text-center">{item.quantity}</span>
                      <Button variant="outline" size="icon" className="h-8 w-8 rounded-full" onClick={() => handleUpdateItemQty(index, 1)}>
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="text-right min-w-24">
                      <p className="font-bold text-sm">৳{(item.price * item.quantity).toLocaleString()}</p>
                    </div>

                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => handleRemoveItem(index)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>

              {/* Add Items Button Trigger */}
              <div className="flex justify-center pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-11 border-dashed hover:border-solid border-primary/40 hover:border-primary/80 transition-all rounded-xl flex items-center justify-center gap-2 group font-medium"
                  onClick={() => setIsCatalogOpen(true)}
                >
                  <Plus className="h-4 w-4 text-primary group-hover:scale-110 transition-transform" />
                  Add Items from Product Catalog
                </Button>
              </div>

              {/* Dialog for POS-style Catalog Picker */}
              <Dialog open={isCatalogOpen} onOpenChange={handleOpenChangeCatalog}>
                <DialogContent className="sm:max-w-6xl w-full p-6 rounded-2xl border border-border/50 bg-card/95 backdrop-blur-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                  <DialogHeader className="pb-3 border-b border-border/40">
                    <DialogTitle className="text-xl font-bold font-sans flex items-center gap-2">
                      <Package className="h-5 w-5 text-primary" />
                      Product Catalog Picker
                    </DialogTitle>
                  </DialogHeader>

                  {/* Success Notification Alert */}
                  {successFeedback && (
                    <div className="my-2 p-3 text-xs bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400 rounded-lg animate-in fade-in slide-in-from-top-1">
                      ✨ {successFeedback}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-5 gap-6 overflow-hidden flex-1 mt-4">
                    {/* Left Column: Search & Catalog List */}
                    <div className="md:col-span-3 flex flex-col h-full overflow-hidden space-y-4">
                      <div className="relative shrink-0">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Search products by name..."
                          value={searchProductQuery}
                          onChange={(e) => setSearchProductQuery(e.target.value)}
                          className="pl-10 h-10 bg-background/50 rounded-lg"
                        />
                      </div>

                      <div className="flex-1 overflow-y-auto border border-border/50 rounded-xl bg-card/30 divide-y divide-border/30 max-h-[50vh] md:max-h-[60vh]">
                        {allProducts
                          .filter((p) =>
                            searchProductQuery.trim() === ''
                              ? true
                              : p.name.toLowerCase().includes(searchProductQuery.toLowerCase())
                          )
                          .map((product) => {
                            const isSelected = selectedProduct?.id === product.id;
                            const fallbackImg = product.variants[0]?.images?.[0]?.imageUrl || '';
                            return (
                              <button
                                key={product.id}
                                type="button"
                                onClick={() => handleSelectProduct(product)}
                                className={`w-full px-4 py-3 flex items-center gap-3 transition-colors text-left ${
                                  isSelected ? 'bg-primary/5 hover:bg-primary/10' : 'hover:bg-muted/50'
                                }`}
                              >
                                <div className="h-10 w-10 rounded-lg bg-muted relative overflow-hidden shrink-0 border border-border/20">
                                  {fallbackImg ? (
                                    <Image src={fallbackImg} alt={product.name} fill className="object-cover" />
                                  ) : (
                                    <Package className="h-5 w-5 text-muted-foreground absolute inset-0 m-auto" />
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-semibold text-sm truncate">{product.name}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {product.variants?.length || 0} variant(s)
                                  </p>
                                </div>
                                <div className="text-right">
                                  <p className="font-bold text-sm text-primary">
                                    ৳{Number(product.price).toLocaleString()}
                                  </p>
                                </div>
                              </button>
                            );
                          })}
                        {allProducts.filter((p) =>
                          searchProductQuery.trim() === ''
                            ? true
                            : p.name.toLowerCase().includes(searchProductQuery.toLowerCase())
                        ).length === 0 && (
                          <div className="p-8 text-center text-muted-foreground text-sm">
                            No products found matching &quot;{searchProductQuery}&quot;
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right Column: Active Option Configuration */}
                    <div className="md:col-span-2 border border-border/50 rounded-xl p-4 bg-muted/5 flex flex-col justify-between overflow-y-auto max-h-[50vh] md:max-h-[60vh]">
                      {!selectedProduct ? (
                        <div className="h-full flex flex-col items-center justify-center text-center p-6 text-muted-foreground">
                          <Package className="h-12 w-12 text-muted-foreground/30 mb-3 animate-pulse" />
                          <p className="text-sm font-medium">Select a product from the list</p>
                          <p className="text-xs mt-1 text-muted-foreground/80">Configure color, size, and quantities here</p>
                        </div>
                      ) : (
                        <div className="space-y-5 flex-1 flex flex-col justify-between">
                          <div className="space-y-4">
                            <div>
                              <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Selected Product</span>
                              <h4 className="font-bold text-sm text-card-foreground mt-0.5 line-clamp-2">{selectedProduct.name}</h4>
                            </div>

                            {/* Variant Image Preview */}
                            <div className="relative w-full h-32 rounded-xl border border-border/30 bg-muted/20 overflow-hidden flex items-center justify-center shrink-0">
                              {selectedColorVariant?.images?.[0]?.imageUrl ? (
                                <Image
                                  src={selectedColorVariant.images[0].imageUrl}
                                  alt={selectedProduct.name}
                                  fill
                                  className="object-contain p-2"
                                />
                              ) : (
                                <Package className="h-12 w-12 text-muted-foreground/30" />
                              )}
                            </div>

                            {/* Color/Variant Selection */}
                            <div className="space-y-1.5">
                              <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Color Variant</label>
                              <div className="flex flex-wrap gap-2">
                                {selectedProduct.variants.map((v) => {
                                  const isActive = selectedColorVariant?.id === v.id;
                                  return (
                                    <button
                                      key={v.id}
                                      type="button"
                                      onClick={() => {
                                        setSelectedColorVariant(v);
                                        setSelectedSize(v.inventory[0]?.size || '');
                                      }}
                                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
                                        isActive
                                          ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                                          : 'bg-background hover:bg-muted border-border/60 text-muted-foreground hover:text-foreground'
                                      }`}
                                    >
                                      {v.color?.name || 'Default'}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Size Selector Badges */}
                            <div className="space-y-1.5">
                              <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Select Size</label>
                              <div className="flex flex-wrap gap-2">
                                {selectedColorVariant?.inventory.map((inv: any) => {
                                  const isSelected = selectedSize === inv.size;
                                  const inStock = inv.stock > 0;
                                  return (
                                    <button
                                      key={inv.id}
                                      type="button"
                                      disabled={!inStock}
                                      onClick={() => setSelectedSize(inv.size)}
                                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all flex items-center gap-1 ${
                                        isSelected
                                          ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                                          : inStock
                                          ? 'bg-background hover:bg-muted border-border/60 text-muted-foreground hover:text-foreground'
                                          : 'bg-muted/40 border-dashed border-border/30 text-muted-foreground/30 cursor-not-allowed line-through'
                                      }`}
                                    >
                                      {inv.size}
                                      <span className="text-[9px] opacity-75 font-normal">
                                        ({inv.stock})
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Quantity Selector */}
                            <div className="space-y-2">
                              <label className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Quantity</label>
                              <div className="flex items-center gap-3 w-32">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8 rounded-lg"
                                  onClick={() => setSelectedQty((q) => Math.max(1, q - 1))}
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </Button>
                                <span className="font-bold text-sm w-6 text-center">{selectedQty}</span>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8 rounded-lg"
                                  onClick={() => setSelectedQty((q) => q + 1)}
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </div>
                          </div>

                          <div className="pt-4 border-t border-border/40 flex gap-2">
                            <Button
                              type="button"
                              onClick={handleAddProductToOrder}
                              disabled={!selectedSize}
                              className="flex-1 h-10 text-xs font-bold uppercase tracking-wider"
                            >
                              <Plus className="h-3.5 w-3.5 mr-1.5" />
                              Add to Order
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        </div>

        {/* Right Column (Customer, Notes, Calculations) */}
        <div className="space-y-6">
          {/* Customer Profile */}
          <Card className="rounded-xl border border-border/50 bg-card/60 backdrop-blur-md">
            <CardHeader>
              <CardTitle className="text-lg font-semibold font-sans">Customer Profile</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Customer Name</label>
                <Input value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="bg-background/50 h-10 rounded-lg" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Customer Email</label>
                <Input type="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} className="bg-background/50 h-10 rounded-lg" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Customer Phone</label>
                <Input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className="bg-background/50 h-10 rounded-lg" />
              </div>
            </CardContent>
          </Card>

          {/* Promo Coupon */}
          <Card className="rounded-xl border border-border/50 bg-card/60 backdrop-blur-md">
            <CardHeader>
              <CardTitle className="text-lg font-semibold font-sans">Promotions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Apply Coupon Code</label>
                <Input
                  placeholder="e.g. SAVE20"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  className="uppercase font-mono h-10 rounded-lg bg-background/50"
                />
                <p className="text-[10px] text-muted-foreground mt-1">
                  Coupon rules, thresholds, and limits are evaluated on order save.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Payment Details */}
          <Card className="rounded-xl border border-border/50 bg-card/60 backdrop-blur-md">
            <CardHeader>
              <CardTitle className="text-lg font-semibold font-sans">Payment & Accounting</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Payment Method</label>
                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                  <SelectTrigger className="bg-background/50 h-10 rounded-lg">
                    <SelectValue placeholder="Select payment method" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border border-border/50 bg-card/90 shadow-xl">
                    <SelectItem value="cod">Cash on Delivery (COD)</SelectItem>
                    <SelectItem value="online">Online Payment</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Payment Status</label>
                <Select value={paymentStatus} onValueChange={setPaymentStatus}>
                  <SelectTrigger className="bg-background/50 h-10 rounded-lg">
                    <SelectValue placeholder="Select payment status" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border border-border/50 bg-card/90 shadow-xl">
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="partially_paid">Partially Paid</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="refunded">Refunded</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <label className="text-xs font-semibold text-muted-foreground">Received Amount</label>
                  <button
                    type="button"
                    className="text-[10px] text-primary hover:underline font-semibold"
                    onClick={() => {
                      setReceivedAmount(estimateTotal);
                      setPaymentStatus('paid');
                    }}
                  >
                    Mark Fully Paid
                  </button>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">৳</span>
                  <Input
                    type="number"
                    min="0"
                    value={receivedAmount}
                    onChange={(e) => setReceivedAmount(Math.max(0, Number(e.target.value) || 0))}
                    className="pl-7 h-10 rounded-lg bg-background/50"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Calculations Recap */}
          <Card className="rounded-xl border border-border/50 bg-card/60 backdrop-blur-md shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-semibold font-sans">Calculation Recap</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Est. Subtotal</span>
                <span className="font-semibold">৳{estimateSubtotal.toLocaleString()}</span>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Shipping Cost</span>
                  <div className="flex items-center gap-1.5 w-32 justify-end">
                    <span className="text-xs text-muted-foreground">৳</span>
                    <Input
                      type="number"
                      min="0"
                      value={shippingCost}
                      onChange={(e) => setShippingCost(Math.max(0, Number(e.target.value) || 0))}
                      className="h-8 text-right bg-background/50 rounded-lg text-xs"
                    />
                  </div>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Discount Override</span>
                  <div className="flex items-center gap-1.5 w-32 justify-end">
                    <span className="text-xs text-muted-foreground">৳</span>
                    <Input
                      type="number"
                      min="0"
                      value={discount}
                      onChange={(e) => setDiscount(Math.max(0, Number(e.target.value) || 0))}
                      className="h-8 text-right bg-background/50 rounded-lg text-xs text-green-600 font-semibold"
                    />
                  </div>
                </div>
              </div>
              <div className="border-t pt-3 mt-1 flex justify-between font-bold text-base">
                <span>Est. Total</span>
                <span className="text-xl text-primary font-bold">৳{estimateTotal.toLocaleString()}</span>
              </div>

              {/* Discrepancy Warnings */}
              {estimateTotal !== Number(order.total) && (
                <div className="p-3 rounded-lg space-y-1 bg-primary/5 border border-border/40 text-xs">
                  {estimateTotal < Number(order.total) ? (
                    <p className="text-green-600 font-medium"><strong>Refund Due:</strong> Customer is owed a credit of ৳{(Number(order.total) - estimateTotal).toLocaleString()}</p>
                  ) : (
                    <p className="text-amber-600 font-medium"><strong>Payment Due:</strong> Customer owes an additional ৳{(estimateTotal - Number(order.total)).toLocaleString()}</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Order Notes */}
          <Card className="rounded-xl border border-border/50 bg-card/60 backdrop-blur-md">
            <CardHeader>
              <CardTitle className="text-lg font-semibold font-sans">Order Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="Enter internal details or adjustments rationale..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="min-h-24 text-sm rounded-lg"
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
