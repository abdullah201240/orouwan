"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import { Plus, Trash2, Calendar, Tag, Target, Clock, Info, Wand2, ArrowRight, Loader2, X, Image as ImageIcon } from "lucide-react";
import { discountsService, type Discount } from "@/services/discounts.service";
import { categoriesService } from "@/services/categories.service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ProductSelector from "@/components/ui/product-selector";
import Swal from 'sweetalert2';

export default function EditDiscountPage() {
  const router = useRouter();
  const params = useParams();
  const discountId = params.id as string;
  
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [isDirty, setIsDirty] = useState(false);

  // Image State
  const [discountImage, setDiscountImage] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    code: "",
    type: "percentage" as Discount['type'],
    value: "",
    valueType: "percentage" as "percentage" | "fixed", // For first_order type
    buyQuantity: "",
    getQuantity: "",
    minSpend: "",
    startDate: "",
    endDate: "",
    usageLimit: "",
    isActive: true,
    isFirstOrderOnly: false,
    applyToAll: false,
    tiers: [] as { min: number; value: number }[],
    productIds: [] as string[],
    categoryIds: [] as string[],
  });

  // Fetch initial data on component mount
  useEffect(() => {
    let isMounted = true;
    
    const fetchData = async () => {
      try {
        // Fetch categories
        const categoriesResponse = await categoriesService.getCategories({ limit: 100 });
        if (isMounted) {
          setCategories(categoriesResponse.data);
        }
        
        // Fetch discount details
        setIsFetching(true);
        const discount = await discountsService.getOne(discountId);
        
        if (isMounted) {
          // Format dates for input fields
          const startDate = discount.startDate ? new Date(discount.startDate).toISOString().split('T')[0] : "";
          const endDate = discount.endDate ? new Date(discount.endDate).toISOString().split('T')[0] : "";
          
          // Set image if exists
          if (discount.image) {
            setDiscountImage(discount.image);
          }
          
          setFormData({
            name: discount.name,
            description: discount.description || "",
            code: discount.code || "",
            type: discount.type,
            value: discount.value?.toString() || "",
            valueType: discount.valueType || "percentage",
            buyQuantity: discount.buyQuantity?.toString() || "",
            getQuantity: discount.getQuantity?.toString() || "",
            minSpend: discount.minSpend?.toString() || "",
            startDate,
            endDate,
            usageLimit: discount.usageLimit?.toString() || "",
            isActive: discount.isActive,
            isFirstOrderOnly: discount.isFirstOrderOnly || false,
            applyToAll: discount.applyToAll,
            tiers: discount.tiers || [],
            productIds: discount.products?.map((p: { id: string }) => p.id) || [],
            categoryIds: discount.categories?.map((c: { id: string }) => c.id) || [],
          });
        }
      } catch {
        if (isMounted) {
          Swal.fire({
            title: 'Error!',
            text: 'Failed to load discount details',
            icon: 'error',
            confirmButtonText: 'OK'
          }).then(() => {
            router.push('/discounts');
          });
        }
      } finally {
        if (isMounted) {
          setIsFetching(false);
        }
      }
    };
    
    fetchData();
    
    return () => {
      isMounted = false;
    };
  }, [discountId, router]);

  // Handle unsaved changes warning
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  // Handle image upload
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const MAX_FILE_SIZE = 500 * 1024; // 500KB
      const SUPPORTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
      
      if (file.size > MAX_FILE_SIZE) {
        Swal.fire({
          title: 'File Too Large',
          text: `Image size must be less than 500KB. Your file is ${(file.size / 1024).toFixed(1)}KB`,
          icon: 'warning',
        });
        return;
      }
      
      if (!SUPPORTED_TYPES.includes(file.type)) {
        Swal.fire({
          title: 'Unsupported Format',
          text: 'Please upload a JPG, PNG, WebP, or AVIF image.',
          icon: 'warning',
        });
        return;
      }
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setDiscountImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Remove image
  const removeImage = () => {
    setDiscountImage(null);
    setIsDirty(true);
  };

  const handleTierAdd = () => {
    setFormData((prev) => ({
      ...prev,
      tiers: [...prev.tiers, { min: prev.tiers.length > 0 ? Math.max(...prev.tiers.map(t => t.min)) + 1 : 1, value: 0 }],
    }));
    setIsDirty(true);
  };

  const generateCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormData(prev => ({ ...prev, code }));
    setIsDirty(true);
  };

  const updateFormData = (updates: Partial<typeof formData>) => {
    setFormData(prev => ({ ...prev, ...updates }));
    setIsDirty(true);
  };

  const handleTierChange = (index: number, field: string, value: string) => {
    const newTiers = [...formData.tiers];
    newTiers[index] = { ...newTiers[index], [field]: Number(value) };
    setFormData((prev) => ({ ...prev, tiers: newTiers }));
    setIsDirty(true);
  };

  const handleTierRemove = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      tiers: prev.tiers.filter((_, i) => i !== index),
    }));
    setIsDirty(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Prepare data for API
      const payload = {
        ...formData,
        value: formData.value ? Number(formData.value) : undefined,
        valueType: formData.type === 'first_order' ? formData.valueType : undefined,
        buyQuantity: formData.buyQuantity ? Number(formData.buyQuantity) : undefined,
        getQuantity: formData.getQuantity ? Number(formData.getQuantity) : undefined,
        minSpend: formData.minSpend ? Number(formData.minSpend) : undefined,
        usageLimit: formData.usageLimit ? Number(formData.usageLimit) : undefined,
        code: formData.code || undefined,
        productIds: formData.productIds,
        categoryIds: formData.categoryIds,
      };

      await discountsService.update(discountId, payload);
      
      // Upload new image if provided (and is a base64 data URL, meaning it's a new upload)
      if (discountImage && discountImage.startsWith('data:')) {
        const file = await fetch(discountImage).then(res => res.blob());
        const fileObj = new File([file], 'discount-image.jpg', { type: 'image/jpeg' });
        await discountsService.uploadImage(discountId, fileObj);
      }
      
      await Swal.fire({
        title: 'Success!',
        text: 'Discount updated successfully',
        icon: 'success',
        confirmButtonText: 'OK',
        timer: 2000,
        timerProgressBar: true
      });
      router.push("/discounts");
    } catch  {
      Swal.fire({
        title: 'Error!',
        text: 'Failed to update discount',
        icon: 'error',
        confirmButtonText: 'OK'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const renderSummary = () => {
    const { type, value, buyQuantity, getQuantity, minSpend, applyToAll, code, productIds, categoryIds } = formData;
    
    let discountText = "";
    switch(type) {
      case 'percentage': discountText = `${value || 0}% Off`; break;
      case 'fixed_amount': discountText = `৳${value || 0} Off`; break;
      case 'bogo': discountText = `Buy ${buyQuantity || 'X'} Get ${getQuantity || 'Y'} Free`; break;
      case 'tiered': discountText = `${formData.tiers.length} Quantity Tiers`; break;
      case 'cart_total': discountText = `৳${value || 0} Off for orders over ৳${minSpend || 0}`; break;
    }

    const targetingText = applyToAll 
      ? "All Products" 
      : `${productIds.length} Products & ${categoryIds.length} Categories`;

    return (
      <div className="sticky top-6 p-6 rounded-2xl bg-primary/5 border border-primary/10 space-y-4">
        <div className="flex items-center gap-2 text-primary font-bold uppercase tracking-widest text-xs">
          <Info size={14} />
          Discount Summary
        </div>
        
        <div className="space-y-4">
          <div className="flex justify-between items-start">
            <span className="text-sm text-muted-foreground">Offer</span>
            <span className="text-sm font-semibold text-right">{discountText}</span>
          </div>
          <div className="flex justify-between items-start">
            <span className="text-sm text-muted-foreground">Applies To</span>
            <span className="text-sm font-semibold text-right">{targetingText}</span>
          </div>
          <div className="flex justify-between items-start">
            <span className="text-sm text-muted-foreground">Type</span>
            <span className="text-sm font-semibold capitalize">{code ? 'Coupon Code' : 'Automatic'}</span>
          </div>
          {formData.isFirstOrderOnly && (
            <div className="flex justify-between items-start">
              <span className="text-sm text-muted-foreground">Restriction</span>
              <span className="text-sm font-semibold text-emerald-600">First Order Only</span>
            </div>
          )}
          {code && (
            <div className="p-2 bg-primary/10 rounded-lg text-center font-mono text-primary font-bold border border-primary/20">
              {code}
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-primary/10">
          <Button 
            onClick={handleSubmit} 
            disabled={isLoading || !formData.name}
            className="w-full shadow-lg shadow-primary/20"
          >
            {isLoading ? 'Updating...' : 'Update Discount'}
          </Button>
        </div>
      </div>
    );
  };

  if (isFetching) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="mx-auto">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Main Form Area */}
        <div className="flex-1 space-y-8">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">Edit Discount</h1>
            <p className="text-muted-foreground text-sm">Update the details of this promotional offer.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8 pb-20">
            {/* Section 1: Basic Details */}
            <div className="p-6 bg-card rounded-2xl border border-border/40 shadow-sm space-y-6">
              <div className="flex items-center gap-3 border-b border-muted/30 pb-4 mb-2">
                <div className="p-2 bg-primary/10 rounded-lg text-primary">
                  <Tag size={20} />
                </div>
                <div>
                  <h3 className="font-semibold">General Information</h3>
                  <p className="text-xs text-muted-foreground">Define how your discount will be identified.</p>
                </div>
              </div>

              {/* Image Upload */}
              <div className="space-y-3">
                <label className="text-sm font-semibold tracking-wide uppercase text-muted-foreground">Discount Image</label>
                <div className="flex flex-col sm:flex-row items-start gap-6 p-6 rounded-lg bg-muted/20">
                  {discountImage ? (
                    <div className="relative h-40 w-40 rounded-lg bg-muted overflow-hidden group shrink-0">
                      <Image 
                        src={discountImage} 
                        alt="Discount preview"
                        fill
                        className="object-cover"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <button
                          type="button"
                          onClick={removeImage}
                          className="h-10 w-10 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center hover:bg-destructive/90 transition-colors"
                        >
                          <X className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label className="flex h-40 w-40 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/25 bg-muted/30 hover:bg-muted/50 hover:border-muted-foreground/40 transition-all">
                      <div className="flex flex-col items-center justify-center pt-4">
                        <ImageIcon className="h-10 w-10 text-muted-foreground/60 mb-3" />
                        <span className="text-sm font-medium text-muted-foreground">
                          Upload Image
                        </span>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                  )}
                  <div className="flex-1 space-y-2">
                    <h3 className="text-sm font-semibold">Discount Image Guidelines</h3>
                    <ul className="space-y-1.5 text-xs text-muted-foreground">
                      <li className="flex items-start gap-2">
                        <span className="h-1 w-1 rounded-full bg-muted-foreground mt-1.5 shrink-0" />
                        <span>Recommended size: 1200x600px for best results</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="h-1 w-1 rounded-full bg-muted-foreground mt-1.5 shrink-0" />
                        <span>Supported formats: JPG, PNG, WebP, AVIF</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="h-1 w-1 rounded-full bg-muted-foreground mt-1.5 shrink-0" />
                        <span>Maximum file size: 500KB</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="h-1 w-1 rounded-full bg-muted-foreground mt-1.5 shrink-0" />
                        <span>Use eye-catching images that represent the promotion</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="name" className="text-sm font-semibold flex items-center gap-1.5">
                    Discount Name <span className="text-destructive">*</span>
                  </label>
                  <Input
                    id="name"
                    placeholder="e.g. Eid-ul-Adha Special Sale"
                    value={formData.name}
                    onChange={(e) => updateFormData({ name: e.target.value })}
                    required
                    className="bg-muted/30 border-0 h-12 focus-visible:ring-1 focus-visible:ring-primary/30 text-base"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="description" className="text-sm font-semibold">Description</label>
                  <Textarea
                    id="description"
                    placeholder="Share more details about this offer..."
                    value={formData.description}
                    onChange={(e) => updateFormData({ description: e.target.value })}
                    className="bg-muted/30 border-0 min-h-25 resize-none focus-visible:ring-1 focus-visible:ring-primary/30"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="code" className="text-sm font-semibold">Coupon Code</label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Input
                        id="code"
                        placeholder="e.g. EID2024"
                        value={formData.code}
                        onChange={(e) => updateFormData({ code: e.target.value.toUpperCase() })}
                        className="bg-muted/30 border-0 h-12 font-mono uppercase tracking-wider focus-visible:ring-1 focus-visible:ring-primary/30 pl-4"
                      />
                    </div>
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={generateCode}
                      className="h-12 border-dashed border-primary/40 hover:border-primary hover:bg-primary/5 text-primary gap-2"
                    >
                      <Wand2 size={16} />
                      Generate
                    </Button>
                  </div>
                  <p className="text-[11px] text-muted-foreground italic pl-1">
                    Customers enter this code at checkout. Leave empty for automatic discounts.
                  </p>
                </div>
              </div>
            </div>

            {/* Section 2: Configuration */}
            <div className="p-6 bg-card rounded-2xl border border-border/40 shadow-sm space-y-6">
              <div className="flex items-center gap-3 border-b border-muted/30 pb-4 mb-2">
                <div className="p-2 bg-primary/10 rounded-lg text-primary">
                  <Target size={20} />
                </div>
                <div>
                  <h3 className="font-semibold">Discount Configuration</h3>
                  <p className="text-xs text-muted-foreground">How will the discount be calculated?</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label htmlFor="type" className="text-sm font-semibold">Discount Type</label>
                  <Select
                    value={formData.type}
                    onValueChange={(val: Discount['type']) => {
                      // Auto-set isFirstOrderOnly when selecting first_order type
                      updateFormData({ 
                        type: val,
                        isFirstOrderOnly: val === 'first_order'
                      });
                    }}
                  >
                    <SelectTrigger className="bg-muted/30 border-0 h-12">
                      <SelectValue placeholder="Choose a type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percentage">Percentage Discount (%)</SelectItem>
                      <SelectItem value="fixed_amount">Fixed Amount Discount (৳)</SelectItem>
                      <SelectItem value="first_order">First Order Discount (New Customers)</SelectItem>
                      <SelectItem value="bogo">Buy X Get Y Free (BOGO)</SelectItem>
                      <SelectItem value="tiered">Tiered Quantity Discount</SelectItem>
                      <SelectItem value="cart_total">Cart Total Threshold</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="p-4 bg-primary/5 rounded-xl border border-primary/10">
                  {formData.type === "percentage" && (
                    <div className="space-y-2">
                      <label htmlFor="value" className="text-sm font-semibold">Percentage Off (%)</label>
                      <div className="relative">
                        <Input
                          id="value"
                          type="number"
                          placeholder="10"
                          value={formData.value}
                          onChange={(e) => updateFormData({ value: e.target.value })}
                          required
                          className="bg-background border-0 h-12 focus-visible:ring-1 focus-visible:ring-primary/30 text-lg font-semibold"
                        />
                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground font-bold">%</span>
                      </div>
                    </div>
                  )}

                  {formData.type === "fixed_amount" && (
                    <div className="space-y-2">
                      <label htmlFor="value" className="text-sm font-semibold">Amount Off (৳)</label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-bold">৳</span>
                        <Input
                          id="value"
                          type="number"
                          placeholder="500"
                          value={formData.value}
                          onChange={(e) => updateFormData({ value: e.target.value })}
                          required
                          className="bg-background border-0 h-12 pl-10 focus-visible:ring-1 focus-visible:ring-primary/30 text-lg font-semibold"
                        />
                      </div>
                    </div>
                  )}

                  {formData.type === "first_order" && (
                    <div className="space-y-4">
                      <div className="p-3 bg-emerald-50 dark:bg-emerald-500/10 rounded-lg border border-emerald-200 dark:border-emerald-500/20">
                        <p className="text-sm text-emerald-900 dark:text-emerald-400 font-medium">
                          🎉 This discount will ONLY apply to first-time customers
                        </p>
                      </div>
                      <div className="space-y-3">
                        <label className="text-sm font-semibold">Discount Type</label>
                        <div className="flex gap-4">
                          <label className="flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-all flex-1"
                                 style={{
                                   borderColor: formData.valueType === 'percentage' ? 'hsl(var(--primary))' : 'hsl(var(--border))',
                                   backgroundColor: formData.valueType === 'percentage' ? 'hsl(var(--primary) / 0.05)' : 'transparent'
                                 }}>
                            <input
                              type="radio"
                              name="valueType"
                              value="percentage"
                              checked={formData.valueType === "percentage"}
                              onChange={(e) => updateFormData({ valueType: e.target.value as "percentage" | "fixed", value: "" })}
                              className="w-4 h-4"
                            />
                            <span className="text-sm font-medium">Percentage (%)</span>
                          </label>
                          <label className="flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-all flex-1"
                                 style={{
                                   borderColor: formData.valueType === 'fixed' ? 'hsl(var(--primary))' : 'hsl(var(--border))',
                                   backgroundColor: formData.valueType === 'fixed' ? 'hsl(var(--primary) / 0.05)' : 'transparent'
                                 }}>
                            <input
                              type="radio"
                              name="valueType"
                              value="fixed"
                              checked={formData.valueType === "fixed"}
                              onChange={(e) => updateFormData({ valueType: e.target.value as "percentage" | "fixed", value: "" })}
                              className="w-4 h-4"
                            />
                            <span className="text-sm font-medium">Fixed Amount (৳)</span>
                          </label>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label htmlFor="value" className="text-sm font-semibold">
                          {formData.valueType === "percentage" ? "Percentage Off (%)" : "Amount Off (৳)"}
                        </label>
                        <div className="relative">
                          {formData.valueType === "fixed" && (
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-bold">৳</span>
                          )}
                          <Input
                            id="value"
                            type="number"
                            placeholder={formData.valueType === "percentage" ? "15" : "500"}
                            value={formData.value}
                            onChange={(e) => updateFormData({ value: e.target.value })}
                            required
                            className={`bg-background border-0 h-12 focus-visible:ring-1 focus-visible:ring-primary/30 text-lg font-semibold ${
                              formData.valueType === "fixed" ? "pl-10" : ""
                            }`}
                          />
                          {formData.valueType === "percentage" && (
                            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground font-bold">%</span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {formData.type === "bogo" && (
                    <div className="grid grid-cols-2 gap-6 items-end">
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Buy Quantity</label>
                        <Input
                          type="number"
                          placeholder="2"
                          value={formData.buyQuantity}
                          onChange={(e) => updateFormData({ buyQuantity: e.target.value })}
                          required
                          className="bg-background border-0 h-12 text-center text-lg font-semibold"
                        />
                      </div>
                      <div className="flex items-center justify-center h-12">
                        <ArrowRight className="text-muted-foreground" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Get Free</label>
                        <Input
                          type="number"
                          placeholder="1"
                          value={formData.getQuantity}
                          onChange={(e) => updateFormData({ getQuantity: e.target.value })}
                          required
                          className="bg-background border-0 h-12 text-center text-lg font-semibold"
                        />
                      </div>
                    </div>
                  )}

                  {formData.type === "cart_total" && (
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-semibold">Min Spend (৳)</label>
                        <Input
                          type="number"
                          placeholder="5000"
                          value={formData.minSpend}
                          onChange={(e) => updateFormData({ minSpend: e.target.value })}
                          required
                          className="bg-background border-0 h-12"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-semibold">Discount (৳ or %)</label>
                        <Input
                          type="number"
                          placeholder="500"
                          value={formData.value}
                          onChange={(e) => updateFormData({ value: e.target.value })}
                          required
                          className="bg-background border-0 h-12"
                        />
                      </div>
                    </div>
                  )}

                  {formData.type === "tiered" && (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <label className="text-sm font-semibold">Quantity Tiers</label>
                        <Button type="button" variant="outline" size="sm" onClick={handleTierAdd} className="h-8 text-xs">
                          <Plus size={14} className="mr-1" /> Add Tier
                        </Button>
                      </div>
                      <div className="space-y-3">
                        {formData.tiers.map((tier, index) => (
                          <div key={index} className="flex items-center gap-3 bg-background p-3 rounded-lg border border-primary/5">
                            <div className="flex-1">
                              <span className="text-[10px] font-bold text-muted-foreground uppercase">Min Qty</span>
                              <Input
                                type="number"
                                value={tier.min}
                                onChange={(e) => handleTierChange(index, "min", e.target.value)}
                                className="border-0 bg-muted/20 h-10 mt-1 font-semibold"
                              />
                            </div>
                            <div className="flex-1">
                              <span className="text-[10px] font-bold text-muted-foreground uppercase">Discount %</span>
                              <Input
                                type="number"
                                value={tier.value}
                                onChange={(e) => handleTierChange(index, "value", e.target.value)}
                                className="border-0 bg-muted/20 h-10 mt-1 font-semibold"
                              />
                            </div>
                            <Button 
                              type="button" 
                              variant="ghost" 
                              size="icon" 
                              className="mt-5 text-destructive hover:bg-destructive/10 h-8 w-8"
                              onClick={() => handleTierRemove(index)}
                            >
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Section 3: Targeting */}
            <div className="p-6 bg-card rounded-2xl border border-border/40 shadow-sm space-y-6">
              <div className="flex items-center gap-3 border-b border-muted/30 pb-4 mb-2">
                <div className="p-2 bg-primary/10 rounded-lg text-primary">
                  <Target size={20} />
                </div>
                <div>
                  <h3 className="font-semibold">Applicability</h3>
                  <p className="text-xs text-muted-foreground">Select which products or categories this applies to.</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl">
                  <div className="space-y-0.5">
                    <h4 className="text-sm font-semibold">Apply to All Products</h4>
                    <p className="text-xs text-muted-foreground">This discount will be universal across the store.</p>
                  </div>
                  <Switch
                    checked={formData.applyToAll}
                    onCheckedChange={(val) => updateFormData({ applyToAll: val })}
                  />
                </div>

                {!formData.applyToAll && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="space-y-3">
                      <label className="text-sm font-semibold">Specific Categories</label>
                      <div className="p-4 bg-muted/20 rounded-xl border border-border/40 h-62.5 overflow-y-auto space-y-2 custom-scrollbar">
                        {categories.map((cat) => (
                          <label key={cat.id} className="flex items-center gap-3 p-2 hover:bg-background/50 rounded-lg cursor-pointer transition-colors">
                            <input
                              type="checkbox"
                              checked={formData.categoryIds.includes(cat.id)}
                              onChange={(e) => {
                                const newIds = e.target.checked
                                  ? [...formData.categoryIds, cat.id]
                                  : formData.categoryIds.filter(id => id !== cat.id);
                                updateFormData({ categoryIds: newIds });
                              }}
                              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                            />
                            <span className="text-sm font-medium">{cat.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <label className="text-sm font-semibold">Specific Products</label>
                      <div className="p-4 bg-muted/20 rounded-xl border border-border/40 h-62.5">
                        <ProductSelector
                          selectedProducts={formData.productIds}
                          onChange={(ids) => updateFormData({ productIds: ids })}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Section 4: Schedule & Limits */}
            <div className="p-6 bg-card rounded-2xl border border-border/40 shadow-sm space-y-6">
              <div className="flex items-center gap-3 border-b border-muted/30 pb-4 mb-2">
                <div className="p-2 bg-primary/10 rounded-lg text-primary">
                  <Clock size={20} />
                </div>
                <div>
                  <h3 className="font-semibold">Schedule & Limits</h3>
                  <p className="text-xs text-muted-foreground">When and how often can this be used?</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold">Start Date</label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                        <Input
                          type="date"
                          value={formData.startDate}
                          onChange={(e) => updateFormData({ startDate: e.target.value })}
                          className="bg-muted/30 border-0 h-11 pl-10"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold">End Date</label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                        <Input
                          type="date"
                          value={formData.endDate}
                          onChange={(e) => updateFormData({ endDate: e.target.value })}
                          className="bg-muted/30 border-0 h-11 pl-10"
                        />
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-semibold">Total Usage Limit</label>
                    <Input
                      type="number"
                      placeholder="Unlimited if empty"
                      value={formData.usageLimit}
                      onChange={(e) => updateFormData({ usageLimit: e.target.value })}
                      className="bg-muted/30 border-0 h-11"
                    />
                  </div>
                </div>

                <div className="flex flex-col justify-center gap-4">
                  <div className="p-4 bg-muted/30 rounded-xl flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-semibold">Activation Status</h4>
                      <p className="text-[11px] text-muted-foreground">Immediately enable this discount</p>
                    </div>
                    <Switch
                      checked={formData.isActive}
                      onCheckedChange={(val) => updateFormData({ isActive: val })}
                    />
                  </div>
                  <div className={`p-4 rounded-xl flex items-center justify-between border ${
                    formData.type === 'first_order' 
                      ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20'
                      : 'bg-muted/30 dark:bg-muted/10 border-border'
                  }`}>
                    <div>
                      <h4 className={`text-sm font-semibold ${
                        formData.type === 'first_order' 
                          ? 'text-emerald-900 dark:text-emerald-400'
                          : ''
                      }`}>
                        First Order Only
                        {formData.type === 'first_order' && (
                          <span className="ml-2 text-[10px] font-normal text-emerald-600 dark:text-emerald-500">(Auto-enabled)</span>
                        )}
                      </h4>
                      <p className={`text-[11px] ${
                        formData.type === 'first_order' 
                          ? 'text-emerald-700 dark:text-emerald-500/70'
                          : 'text-muted-foreground'
                      }`}>
                        {formData.type === 'first_order' 
                          ? 'Automatically enabled for First Order Discount type'
                          : 'Restrict this to new customers only'}
                      </p>
                    </div>
                    <Switch
                      checked={formData.isFirstOrderOnly}
                      onCheckedChange={(val) => updateFormData({ isFirstOrderOnly: val })}
                      disabled={formData.type === 'first_order'}
                    />
                  </div>
                  <div className="p-4 border border-dashed border-muted-foreground/20 rounded-xl">
                    <p className="text-[11px] text-muted-foreground italic">
                      Note: Discounts will only be applied if the current date is within the start and end date range.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Sticky Actions Bar for Mobile */}
            <div className="lg:hidden fixed bottom-0 left-0 right-0 p-4 bg-background/80 backdrop-blur-md border-t border-border z-50">
              <Button 
                onClick={handleSubmit} 
                disabled={isLoading || !formData.name}
                className="w-full h-12 shadow-lg shadow-primary/20"
              >
                {isLoading ? 'Updating...' : 'Update Discount'}
              </Button>
            </div>
          </form>
        </div>

        {/* Sidebar Summary Area */}
        <div className="hidden lg:block w-80 shrink-0">
          {renderSummary()}
        </div>
      </div>
    </div>
  );
}
