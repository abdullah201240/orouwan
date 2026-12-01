import React from 'react';
import { Globe, Eye } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { clsx } from 'clsx';
import { ProductFormData } from './types';

interface SEOTabProps {
  formData: ProductFormData;
  setFormData: React.Dispatch<React.SetStateAction<ProductFormData>>;
}

export const SEOTab: React.FC<SEOTabProps> = ({ formData, setFormData }) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-6">
        <Card className="rounded-3xl border-border/40 shadow-sm">
          <CardHeader className="border-b bg-muted/10 p-8">
            <CardTitle className="flex items-center gap-3">
              <Globe className="h-6 w-6 text-primary" />
              Search Engine Optimization
            </CardTitle>
            <CardDescription>Configure how this product appears on Google and other search engines.</CardDescription>
          </CardHeader>
          <CardContent className="p-8 space-y-8">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-bold">SEO Title Tag</label>
                <span className={clsx("text-[10px] font-bold px-2 py-0.5 rounded-full", formData.pageTitle.length > 50 && formData.pageTitle.length < 60 ? 'bg-green-500/10 text-green-600' : 'bg-muted text-muted-foreground')}>
                  {formData.pageTitle.length} / 60
                </span>
              </div>
              <Input 
                value={formData.pageTitle} 
                onChange={e => setFormData(p => ({ ...p, pageTitle: e.target.value }))}
                className="h-12 bg-muted/20 border-transparent rounded-xl focus:bg-background"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-bold">Meta Description</label>
                <span className={clsx("text-[10px] font-bold px-2 py-0.5 rounded-full", formData.metaDescription.length > 140 && formData.metaDescription.length < 160 ? 'bg-green-500/10 text-green-600' : 'bg-muted text-muted-foreground')}>
                  {formData.metaDescription.length} / 160
                </span>
              </div>
              <Textarea 
                value={formData.metaDescription} 
                onChange={e => setFormData(p => ({ ...p, metaDescription: e.target.value }))}
                className="min-h-30 bg-muted/20 border-transparent rounded-2xl p-4 focus:bg-background"
              />
            </div>

            <div className="space-y-3">
              <label className="text-sm font-bold">Focus Keywords</label>
              <Input 
                value={formData.metaKeywords} 
                onChange={e => setFormData(p => ({ ...p, metaKeywords: e.target.value }))}
                placeholder="e.g. premium t-shirt, mens fashion, streetwear"
                className="h-11 bg-muted/20 border-transparent rounded-xl focus:bg-background"
              />
              <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Comma separated</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card className="rounded-3xl border-border/40 shadow-xl overflow-hidden">
          <CardHeader className="bg-muted/50 pb-4">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Eye className="h-4 w-4" />
              Google Preview
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-1.5 font-sans">
              <div className="flex items-center gap-2 text-[#202124] text-xs">
                <span className="bg-gray-100 rounded-full h-5 w-5 flex items-center justify-center text-[10px]">🛒</span>
                <span className="truncate">orouwan.com &rsaquo; products</span>
              </div>
              <h4 className="text-[#1a0dab] text-lg hover:underline cursor-pointer leading-tight truncate">
                {formData.pageTitle || formData.name || 'Untitled Product page title'}
              </h4>
              <p className="text-[#4d5156] text-xs leading-relaxed line-clamp-3">
                {formData.metaDescription || 'No description provided. Google will try to pull relevant snippets from your content automatically if left blank.'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
