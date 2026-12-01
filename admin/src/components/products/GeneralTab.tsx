import React from 'react';
import { Type, Settings2, AlertCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ProductFormData } from './types';

interface GeneralTabProps {
  formData: ProductFormData;
  setFormData: React.Dispatch<React.SetStateAction<ProductFormData>>;
  handleNameChange: (value: string) => void;
  handleCategoryChange: (value: string) => void;
  categories: { id: string; name: string; subcategories: string[] }[];
  fabrics: { id: string; name: string }[];
}

export const GeneralTab: React.FC<GeneralTabProps> = ({
  formData,
  setFormData,
  handleNameChange,
  handleCategoryChange,
  categories,
  fabrics,
}) => {
  const selectedCategory = categories.find(c => c.name === formData.category);
  const availableSubcategories = selectedCategory?.subcategories || [];
  
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-6">
        <Card className="rounded-2xl border-border/40 shadow-sm overflow-hidden">
          <CardHeader className="bg-muted/30 pb-4">
            <CardTitle className="text-lg flex items-center gap-2">
              <Type className="h-5 w-5 text-primary" />
              Basic Information
            </CardTitle>
            <CardDescription>How the product appears in your store and to customers.</CardDescription>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold">Product Name</label>
              <Input 
                placeholder="e.g., Premium Cotton Boxy T-Shirt" 
                value={formData.name} 
                onChange={(e) => handleNameChange(e.target.value)} 
                className="h-12 text-lg font-medium bg-muted/20 border-transparent focus:bg-background focus:border-primary/30 transition-all rounded-xl"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold font-mono text-[11px] uppercase tracking-wider text-muted-foreground">URL Slug</label>
                <Input 
                  value={formData.slug} 
                  onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
                  className="font-mono text-sm bg-muted/20 border-transparent rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">Base Price (৳)</label>
                <Input 
                  type="number" 
                  placeholder="0.00" 
                  value={formData.price} 
                  onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                  className="h-11 bg-muted/20 border-transparent rounded-xl"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/40 shadow-sm">
          <CardHeader className="bg-muted/30 pb-4">
            <CardTitle className="text-lg flex items-center gap-2">
              <Settings2 className="h-5 w-5 text-primary" />
              Categorization
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold">Category</label>
              <Select value={formData.category} onValueChange={handleCategoryChange}>
                <SelectTrigger className="h-11 bg-muted/20 border-transparent rounded-xl">
                  <SelectValue placeholder="Select Category" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {categories.map(c => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold">Subcategory</label>
              <Select 
                disabled={!formData.category}
                value={formData.subcategory} 
                onValueChange={v => setFormData(prev => ({ ...prev, subcategory: v }))}
              >
                <SelectTrigger className="h-11 bg-muted/20 border-transparent rounded-xl">
                  <SelectValue placeholder="Select Subcategory" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {availableSubcategories.length === 0 ? (
                    <div className="px-3 py-2 text-xs text-muted-foreground">
                      No subcategories available for this category
                    </div>
                  ) : (
                    availableSubcategories.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)
                  )}
                </SelectContent>
              </Select>
              {formData.subcategory && !availableSubcategories.includes(formData.subcategory) && (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  ⚠️ Saved subcategory &quot;{formData.subcategory}&quot; doesn&apos;t match available options
                </p>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold">Fabric Type</label>
              <Select value={formData.fabric} onValueChange={v => setFormData(prev => ({ ...prev, fabric: v }))}>
                <SelectTrigger className="h-11 bg-muted/20 border-transparent rounded-xl">
                  <SelectValue placeholder="Select Fabric" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {fabrics.map(f => <SelectItem key={f.id} value={f.name}>{f.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card className="rounded-2xl border-border/40 shadow-sm">
          <CardHeader>
            <CardTitle className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">Publication</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-medium">Status</label>
              <Select value={formData.status} onValueChange={(v: 'draft' | 'active' | 'archived') => setFormData(prev => ({ ...prev, status: v }))}>
                <SelectTrigger className="h-10 bg-muted/20 border-transparent rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="active" className="text-green-600">Active</SelectItem>
                  <SelectItem value="draft" className="text-yellow-600">Draft</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="rounded-xl bg-primary/5 p-4 border border-primary/10">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-4 w-4 text-primary mt-0.5" />
                <p className="text-[11px] text-primary/80 leading-relaxed font-medium">
                  Active products are immediately visible to customers after publishing. Drafts are saved only for admin use.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
