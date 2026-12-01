"use client";
import React, { useCallback, useRef } from 'react';
import {
  Plus, QrCode, Ruler, X, GripVertical, Star,
  ImageIcon, Trash2, Link, CheckCircle2, AlertCircle,
} from 'lucide-react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from '@/components/ui/card';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { clsx } from 'clsx';
import { ColorVariant, SizeChart } from './types';

interface VariantsTabProps {
  colorVariants: ColorVariant[];
  setColorVariants: React.Dispatch<React.SetStateAction<ColorVariant[]>>;
  formData: { category: string; sizeChart: string };
  sizeChartsByCategory: Record<string, SizeChart[]>;
  colorsList: { id: string; name: string; hex: string }[];
  handleSizeChartChange: (value: string) => void;
  addColorVariant: () => void;
  updateColorVariant: (id: string, colorName: string) => void;
  removeColorVariant: (id: string) => void;
  showSKUPreview: boolean;
  setShowSKUPreview: (show: boolean) => void;
  handleImageUploadForVariant: (variantId: string, e: React.ChangeEvent<HTMLInputElement>) => void;
  setDefaultImage: (variantId: string, index: number) => void;
  moveImage: (variantId: string, index: number, direction: 'up' | 'down') => void;
  draggedImage: { variantId: string; index: number } | null;
  dragOverImage: { variantId: string; index: number } | null;
  handleDragStart: (variantId: string, index: number) => void;
  handleDragOver: (e: React.DragEvent, variantId: string, index: number) => void;
  handleDragLeave: () => void;
  handleDrop: (e: React.DragEvent, variantId: string, index: number) => void;
  handleDragEnd: () => void;
}

// ─── Image count badge ──────────────────────────────────────────────────────
const ImageBadge = ({ count, required }: { count: number; required: boolean }) => {
  if (count === 0 && required) {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-600 dark:bg-red-950/40 dark:text-red-400">
        <AlertCircle className="h-3 w-3" />
        No images — required
      </span>
    );
  }
  if (count > 0) {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
        <CheckCircle2 className="h-3 w-3" />
        {count} image{count !== 1 ? 's' : ''} ready
      </span>
    );
  }
  return null;
};

// ─── Drop Zone ──────────────────────────────────────────────────────────────
const DropZone = ({
  variantId,
  onFiles,
  disabled,
}: {
  variantId: string;
  onFiles: (variantId: string, files: File[]) => void;
  disabled?: boolean;
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = React.useState(false);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragOver(false);
      if (disabled) return;
      const files = Array.from(e.dataTransfer.files).filter((f) =>
        f.type.startsWith('image/'),
      );
      if (files.length) onFiles(variantId, files);
    },
    [variantId, onFiles, disabled],
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length) onFiles(variantId, files);
    // Reset so same file can be re-selected
    e.target.value = '';
  };

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
      onClick={() => !disabled && fileInputRef.current?.click()}
      className={clsx(
        'relative flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-200 py-8 px-4',
        isDragOver
          ? 'border-violet-500 bg-violet-50 dark:bg-violet-950/20 scale-[1.01] shadow-lg shadow-violet-500/10'
          : 'border-border/50 hover:border-violet-400/60 hover:bg-muted/30',
        disabled && 'opacity-50 pointer-events-none',
      )}
    >
      {/* Animated gradient blob */}
      <div
        className={clsx(
          'absolute inset-0 rounded-2xl transition-opacity duration-300',
          isDragOver ? 'opacity-100' : 'opacity-0',
          'bg-gradient-to-br from-violet-500/5 to-pink-500/5',
        )}
      />

      <div className="relative flex flex-col items-center gap-2 pointer-events-none">
        <div
          className={clsx(
            'h-12 w-12 rounded-2xl flex items-center justify-center transition-all duration-200',
            isDragOver
              ? 'bg-violet-500 text-white scale-110'
              : 'bg-muted text-muted-foreground',
          )}
        >
          <ImageIcon className="h-6 w-6" />
        </div>
        <div className="text-center">
          <p className="text-sm font-semibold text-foreground">
            {isDragOver ? 'Drop images here' : 'Drag & drop images'}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            or <span className="text-violet-600 font-medium">browse files</span>
          </p>
          <p className="text-[10px] text-muted-foreground/60 mt-1">
            PNG, JPG, WEBP · Max 10 MB each
          </p>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*"
        className="hidden"
        onChange={handleChange}
      />
    </div>
  );
};

// ─── Single image thumbnail card ─────────────────────────────────────────────
const ImageThumb = ({
  img,
  index,
  variantId,
  isDefault,
  isDragging,
  isDragTarget,
  onSetDefault,
  onRemove,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragEnd,
}: {
  img: string | { url: string; preview?: string; file?: File; uploading?: boolean };
  index: number;
  variantId: string;
  isDefault: boolean;
  isDragging: boolean;
  isDragTarget: boolean;
  onSetDefault: () => void;
  onRemove: () => void;
  onDragStart: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
  onDragEnd: () => void;
}) => {
  const src = typeof img === 'string' ? img : (img.preview || img.url || '');

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      className={clsx(
        'group relative rounded-xl overflow-hidden border-2 cursor-move transition-all duration-150 bg-muted',
        'aspect-square',
        isDefault
          ? 'border-violet-500 ring-2 ring-violet-500/20'
          : 'border-border/40 hover:border-violet-400/40',
        isDragging && 'opacity-40 scale-95 ring-2 ring-dashed ring-violet-400',
        isDragTarget && 'border-violet-500 scale-[1.04] shadow-xl shadow-violet-500/20',
      )}
    >
      {src && (
        <Image
          src={src}
          alt={`Image ${index + 1}`}
          fill
          className="object-cover"
          sizes="160px"
          unoptimized={src.startsWith('blob:')}
        />
      )}

      {/* Default badge */}
      {isDefault && (
        <div className="absolute top-1.5 left-1.5 flex items-center gap-1 bg-violet-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
          <Star className="h-2.5 w-2.5 fill-white" />
          HERO
        </div>
      )}

      {/* Index badge */}
      <div className="absolute top-1.5 right-1.5 bg-black/50 text-white text-[10px] font-semibold w-5 h-5 rounded-full flex items-center justify-center">
        {index + 1}
      </div>

      {/* Drag handle */}
      <div className="absolute bottom-1 left-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="bg-black/50 rounded p-0.5">
          <GripVertical className="h-3 w-3 text-white" />
        </div>
      </div>

      {/* Hover overlay */}
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
        <div className="flex gap-1.5">
          {!isDefault && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onSetDefault(); }}
              className="h-7 w-7 rounded-full bg-violet-600 text-white flex items-center justify-center hover:bg-violet-700 transition-colors"
              title="Set as hero image"
            >
              <Star className="h-3.5 w-3.5 fill-white" />
            </button>
          )}
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onRemove(); }}
            className="h-7 w-7 rounded-full bg-red-600 text-white flex items-center justify-center hover:bg-red-700 transition-colors"
            title="Remove image"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Main VariantsTab ────────────────────────────────────────────────────────
export const VariantsTab: React.FC<VariantsTabProps> = ({
  colorVariants,
  setColorVariants,
  formData,
  sizeChartsByCategory,
  colorsList,
  handleSizeChartChange,
  addColorVariant,
  updateColorVariant,
  removeColorVariant,
  showSKUPreview,
  setShowSKUPreview,
  handleImageUploadForVariant,
  setDefaultImage,
  moveImage,
  draggedImage,
  dragOverImage,
  handleDragStart,
  handleDragOver,
  handleDragLeave,
  handleDrop,
  handleDragEnd,
}) => {
  // Drop zone handler: accepts File[] directly (from both drag-drop and file picker)
  const handleDropZoneFiles = useCallback(
    (variantId: string, files: File[]) => {
      const previews = files.map((file) => ({
        url: URL.createObjectURL(file),
        preview: URL.createObjectURL(file),
        file,
        uploading: false,
      }));
      setColorVariants((prev) =>
        prev.map((v) =>
          v.id === variantId
            ? { ...v, images: [...v.images, ...previews] }
            : v,
        ),
      );
    },
    [setColorVariants],
  );

  const handleRemoveImage = (variantId: string, index: number) => {
    setColorVariants((prev) =>
      prev.map((v) => {
        if (v.id !== variantId) return v;
        const newImgs = [...v.images];
        // Revoke blob URL to free memory
        const img = newImgs[index];
        if (typeof img !== 'string' && img.preview?.startsWith('blob:')) {
          URL.revokeObjectURL(img.preview);
        }
        newImgs.splice(index, 1);
        const wasDefault = v.defaultImageIndex === index;
        let newDefaultIndex = v.defaultImageIndex;
        if (wasDefault) newDefaultIndex = 0;
        else if (index < v.defaultImageIndex) newDefaultIndex = v.defaultImageIndex - 1;
        return { ...v, images: newImgs, defaultImageIndex: Math.max(0, newDefaultIndex) };
      }),
    );
  };

  return (
    <div className="space-y-8">
      <Card className="rounded-2xl border-border/40 overflow-hidden shadow-sm">
        {/* ── Header ──────────────────────────────────────────────── */}
        <CardHeader className="bg-gradient-to-r from-violet-50/60 to-pink-50/40 dark:from-violet-950/20 dark:to-pink-950/10 flex flex-row items-center justify-between pb-6 border-b border-border/30">
          <div className="space-y-1">
            <CardTitle className="text-lg flex items-center gap-2">
              Variants & Media
              <span className="text-[10px] font-normal text-muted-foreground bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded-full border border-amber-200/50">
                Images required per variant
              </span>
            </CardTitle>
            <CardDescription>
              Each colour variant must have at least one product image before saving.
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              type="button"
              onClick={() => setShowSKUPreview(!showSKUPreview)}
              className="rounded-xl h-9 border-indigo-200 text-indigo-600 hover:bg-indigo-50 dark:border-indigo-800 dark:text-indigo-400 dark:hover:bg-indigo-950/30"
            >
              <QrCode className="mr-2 h-4 w-4" />
              SKU Preview
            </Button>
            <Button
              type="button"
              onClick={addColorVariant}
              className="rounded-xl h-9 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white border-0 shadow-md shadow-violet-500/20"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Variant
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {/* ── Size Chart selector ─────────────────────────────── */}
          <div className="bg-muted/10 px-8 py-5 border-b border-border/30">
            <div className="max-w-sm space-y-2">
              <label className="text-sm font-semibold flex items-center gap-2">
                <Ruler className="h-4 w-4 text-violet-500" />
                Common Size Chart
                <span className="text-destructive">*</span>
              </label>
              <Select value={formData.sizeChart} onValueChange={handleSizeChartChange}>
                <SelectTrigger className="h-11 bg-background border-border/60 rounded-xl shadow-sm">
                  <SelectValue placeholder="Select Size Chart" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {Object.keys(sizeChartsByCategory).length > 0 ? (
                    Object.entries(sizeChartsByCategory).map(([catName, charts]) =>
                      charts.length > 0 ? (
                        <div key={catName}>
                          <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            {catName}
                          </div>
                          {charts.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name}
                              <span className="text-muted-foreground ml-1">
                                ({c.sizes.join(', ')})
                              </span>
                            </SelectItem>
                          ))}
                        </div>
                      ) : null,
                    )
                  ) : (
                    <SelectItem disabled value="none">
                      No size charts available
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* ── Variants ────────────────────────────────────────── */}
          <div className="divide-y divide-border/30">
            {colorVariants.map((variant, vIdx) => {
              const hasImages = variant.images.length > 0;
              const hasColor = !!variant.color;

              return (
                <div
                  key={variant.id}
                  className="p-8 group relative transition-colors hover:bg-muted/5"
                >
                  {/* Remove variant button */}
                  {vIdx > 0 && (
                    <button
                      type="button"
                      onClick={() => removeColorVariant(variant.id)}
                      className="absolute top-5 right-5 h-8 w-8 rounded-full bg-red-100 text-red-500 opacity-0 group-hover:opacity-100 transition-all hover:bg-red-500 hover:text-white flex items-center justify-center"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}

                  <div className="grid grid-cols-1 xl:grid-cols-5 gap-10">
                    {/* ── LEFT COLUMN: Colour + Images ──────────────── */}
                    <div className="xl:col-span-2 space-y-6">
                      {/* Colour picker */}
                      <div className="space-y-3">
                        <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                          Colour
                        </label>
                        <Select
                          value={variant.color}
                          onValueChange={(v) => updateColorVariant(variant.id, v)}
                        >
                          <SelectTrigger className="h-11 bg-background border-border/60 rounded-xl shadow-sm">
                            <SelectValue placeholder="Select colour…">
                              {variant.color && (
                                <div className="flex items-center gap-2">
                                  <div
                                    className="h-4 w-4 rounded-full border border-black/10 shadow-inner flex-shrink-0"
                                    style={{ backgroundColor: variant.colorHex }}
                                  />
                                  {variant.color}
                                </div>
                              )}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent className="rounded-xl">
                            {colorsList.map((c) => (
                              <SelectItem key={c.id} value={c.name}>
                                <div className="flex items-center gap-3">
                                  <div
                                    className="h-4 w-4 rounded-full border border-black/10 shadow-inner"
                                    style={{ backgroundColor: c.hex }}
                                  />
                                  {c.name}
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Slug preview */}
                      {variant.slug && (
                        <div className="px-3 py-2.5 rounded-xl bg-violet-50 dark:bg-violet-950/20 border border-violet-200/50 dark:border-violet-800/30">
                          <p className="text-[10px] font-semibold text-violet-400 uppercase tracking-wider mb-0.5 flex items-center gap-1">
                            <Link className="h-3 w-3" />
                            URL Slug
                          </p>
                          <code className="text-xs font-mono text-violet-700 dark:text-violet-300 break-all">
                            /products/{variant.slug}
                          </code>
                        </div>
                      )}

                      {/* ── IMAGE UPLOAD SECTION ───────────────────── */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                            Product Images
                          </label>
                          <ImageBadge count={variant.images.length} required={hasColor} />
                        </div>

                        {/* Image grid */}
                        {variant.images.length > 0 && (
                          <div className="grid grid-cols-3 gap-2">
                            {variant.images.map((img, iIdx) => (
                              <ImageThumb
                                key={iIdx}
                                img={img}
                                index={iIdx}
                                variantId={variant.id}
                                isDefault={variant.defaultImageIndex === iIdx}
                                isDragging={
                                  draggedImage?.variantId === variant.id &&
                                  draggedImage?.index === iIdx
                                }
                                isDragTarget={
                                  dragOverImage?.variantId === variant.id &&
                                  dragOverImage?.index === iIdx
                                }
                                onSetDefault={() => setDefaultImage(variant.id, iIdx)}
                                onRemove={() => handleRemoveImage(variant.id, iIdx)}
                                onDragStart={() => handleDragStart(variant.id, iIdx)}
                                onDragOver={(e) => handleDragOver(e, variant.id, iIdx)}
                                onDragLeave={handleDragLeave}
                                onDrop={(e) => handleDrop(e, variant.id, iIdx)}
                                onDragEnd={handleDragEnd}
                              />
                            ))}
                          </div>
                        )}

                        {/* Drop zone */}
                        <DropZone
                          variantId={variant.id}
                          onFiles={handleDropZoneFiles}
                          disabled={!hasColor}
                        />

                        {!hasColor && (
                          <p className="text-[11px] text-muted-foreground/60 text-center">
                            Select a colour first to enable image upload
                          </p>
                        )}

                        {hasColor && !hasImages && (
                          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/30">
                            <AlertCircle className="h-4 w-4 text-amber-500 flex-shrink-0" />
                            <p className="text-[11px] text-amber-700 dark:text-amber-400 font-medium">
                              This variant needs at least one image before the product can be saved.
                            </p>
                          </div>
                        )}

                        {hasImages && (
                          <p className="text-[10px] text-muted-foreground text-center">
                            Drag thumbnails to reorder · Click ★ to set hero image
                          </p>
                        )}
                      </div>
                    </div>

                    {/* ── RIGHT COLUMN: SKU Table ────────────────────── */}
                    <div className="xl:col-span-3 space-y-3">
                      <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                        Inventory & SKUs
                      </label>
                      <div className="rounded-2xl border border-border/40 overflow-hidden shadow-inner bg-muted/5">
                        <table className="w-full text-sm">
                          <thead className="bg-muted/30 border-b border-border/40">
                            <tr>
                              <th className="px-5 py-3 text-left font-semibold text-[11px] uppercase tracking-wider text-muted-foreground">
                                Size
                              </th>
                              <th className="px-5 py-3 text-left font-semibold text-[11px] uppercase tracking-wider text-muted-foreground">
                                Generated SKU
                              </th>
                              <th className="px-5 py-3 text-left font-semibold text-[11px] uppercase tracking-wider text-muted-foreground">
                                Status
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border/30">
                            {variant.sizes.length === 0 ? (
                              <tr>
                                <td
                                  colSpan={3}
                                  className="px-5 py-10 text-center text-muted-foreground italic text-sm"
                                >
                                  Select a size chart above to generate SKUs
                                </td>
                              </tr>
                            ) : (
                              variant.sizes.map((s, idx) => (
                                <tr
                                  key={`${s.size}-${idx}`}
                                  className="hover:bg-background/60 transition-colors"
                                >
                                  <td className="px-5 py-3.5 font-bold text-violet-600 dark:text-violet-400">
                                    {s.size}
                                  </td>
                                  <td className="px-5 py-3.5 font-mono text-[11px] text-muted-foreground">
                                    {s.sku || (
                                      <span className="opacity-40 italic">
                                        pending…
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-5 py-3.5">
                                    <div className="flex items-center gap-2">
                                      <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)]" />
                                      <span className="text-[11px] text-muted-foreground">
                                        Ready
                                      </span>
                                    </div>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>

                      {/* Summary strip */}
                      {variant.sizes.length > 0 && (
                        <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-muted/30 border border-border/30">
                          <div className="flex items-center gap-4 text-[11px] text-muted-foreground">
                            <span>
                              <span className="font-bold text-foreground">{variant.sizes.length}</span> sizes
                            </span>
                            <span>
                              <span className="font-bold text-foreground">{variant.images.length}</span> images
                            </span>
                          </div>
                          <div
                            className="h-3 w-3 rounded-full flex-shrink-0"
                            style={{ backgroundColor: variant.colorHex || '#e5e7eb' }}
                            title={variant.color || 'No colour selected'}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
