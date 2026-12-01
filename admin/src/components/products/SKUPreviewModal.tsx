import React from 'react';
import { X, QrCode, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import BarcodeGenerator from '@/components/ui/barcode-generator';
import { ColorVariant } from './types';

interface SKUPreviewModalProps {
  show: boolean;
  onClose: () => void;
  colorVariants: ColorVariant[];
  handleExportSKUs: () => void;
}

export const SKUPreviewModal: React.FC<SKUPreviewModalProps> = ({
  show,
  onClose,
  colorVariants,
  handleExportSKUs,
}) => {
  if (!show) return null;

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-card w-full max-w-4xl max-h-[80vh] overflow-hidden rounded-3xl border shadow-2xl flex flex-col">
        <div className="p-6 border-b flex items-center justify-between">
          <div className="flex items-center gap-3">
            <QrCode className="h-6 w-6 text-primary" />
            <div>
              <h3 className="font-bold">System Generated SKUs</h3>
              <p className="text-xs text-muted-foreground">These identifiers will be used for inventory tracking.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full">
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {colorVariants.filter(v => v.color).flatMap(v => v.sizes.map(s => (
              <div key={s.sku} className="p-4 rounded-2xl bg-muted/30 border border-transparent hover:border-primary/20 transition-all">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-full border border-white" style={{ backgroundColor: v.colorHex }} />
                    <span className="text-xs font-bold">{v.color} - {s.size}</span>
                  </div>
                  <BarcodeGenerator value={s.sku} width={1} height={20} fontSize={8} />
                </div>
                <code className="text-[11px] font-mono bg-background px-2 py-1 rounded block truncate text-primary">{s.sku}</code>
              </div>
            )))}
          </div>
        </div>
        <div className="p-6 border-t bg-muted/10 flex justify-end gap-3">
          <Button variant="outline" onClick={handleExportSKUs} className="rounded-xl">
            <Download className="mr-2 h-4 w-4" />
            Export SKU List
          </Button>
          <Button onClick={onClose} className="rounded-xl">Close Preview</Button>
        </div>
      </div>
    </div>
  );
};
