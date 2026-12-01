import React from 'react';
import { Box, Save, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';

interface ProductHeaderProps {
  name: string;
  status: string;
  isSubmitting: boolean;
  onSaveDraft: () => void;
}

export const ProductHeader: React.FC<ProductHeaderProps> = ({ 
  name, 
  status, 
  isSubmitting,
  onSaveDraft
}) => {
  const router = useRouter();

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sticky top-16 z-20 bg-background/80 backdrop-blur-md py-4 border-b">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
           <Box className="h-4 w-4" />
           <span>Products</span>
           <span>/</span>
           <span className="text-foreground font-medium">Create New</span>
        </div>
        <h2 className="text-2xl lg:text-3xl font-bold tracking-tight px-1">
          {name || 'Untitled Product'}
          {status === 'draft' && (
            <span className="ml-3 text-[10px] uppercase tracking-wider bg-yellow-500/10 text-yellow-600 px-2 py-0.5 rounded-full border border-yellow-500/20">
              Draft
            </span>
          )}
        </h2>
      </div>
      
      <div className="flex items-center gap-3">
        <Button variant="ghost" type="button" onClick={() => router.back()} className="rounded-xl">Cancel</Button>
        <Button 
          variant="outline" 
          type="button" 
          className="rounded-xl border-primary/20 hover:bg-primary/5 text-primary"
          onClick={onSaveDraft}
        >
          <Save className="mr-2 h-4 w-4" />
          Save Draft
        </Button>
        <Button 
          type="submit" 
          form="product-form"
          className="rounded-xl px-6 shadow-lg shadow-primary/20"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Processing...
            </span>
          ) : (
            <>
              <CheckCircle2 className="mr-2 h-4 w-4" />
              Publish Product
            </>
          )}
        </Button>
      </div>
    </div>
  );
};
