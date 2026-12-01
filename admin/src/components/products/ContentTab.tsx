import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';

interface ContentTabProps {
  shortDescription: string;
  longDescription: string;
  onShortDescriptionChange: (value: string) => void;
  onLongDescriptionChange: (value: string) => void;
}

export const ContentTab: React.FC<ContentTabProps> = ({
  shortDescription,
  longDescription,
  onShortDescriptionChange,
  onLongDescriptionChange,
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-6">
        <Card className="rounded-2xl border-border/40 shadow-sm overflow-hidden">
          <CardHeader className="bg-muted/30 pb-4">
            <CardTitle className="text-lg">Short Description</CardTitle>
            <CardDescription>Brief summary shown in product listings and search results (150-200 characters recommended)</CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <Textarea
              value={shortDescription}
              onChange={(e) => onShortDescriptionChange(e.target.value)}
              placeholder="Enter a concise product summary that highlights key features and benefits..."
              className="min-h-[120px] resize-none"
              maxLength={500}
            />
            <div className="mt-2 text-xs text-muted-foreground text-right">
              {shortDescription.length} / 500 characters
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/40 shadow-sm overflow-hidden">
          <CardHeader className="bg-muted/30 pb-4">
            <CardTitle className="text-lg">Long Description</CardTitle>
            <CardDescription>Detailed product information for the product details page</CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <Textarea
              value={longDescription}
              onChange={(e) => onLongDescriptionChange(e.target.value)}
              placeholder="Enter comprehensive product details including materials, sizing, care instructions, features, and benefits..."
              className="min-h-[300px] resize-y"
              maxLength={5000}
            />
            <div className="mt-2 text-xs text-muted-foreground text-right">
              {longDescription.length} / 5,000 characters
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tips Sidebar */}
      <div className="space-y-6">
        <Card className="rounded-2xl border-primary/20 bg-primary/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold text-primary">Content Tips</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-primary/70 leading-relaxed">
            <p><strong>Short Description:</strong></p>
            <p>• Keep it concise and compelling</p>
            <p>• Highlight key features and benefits</p>
            <p>• Include material and fit details</p>
            <p className="mt-3"><strong>Long Description:</strong></p>
            <p>• Provide comprehensive product details</p>
            <p>• Include care instructions</p>
            <p>• Mention sizing recommendations</p>
            <p>• List all features and specifications</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
