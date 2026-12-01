"use client";
import { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

interface BarcodeGeneratorProps {
  value: string;
  width?: number;
  height?: number;
  fontSize?: number;
  showValue?: boolean;
  format?: 'CODE128' | 'EAN13' | 'UPC' | 'CODE39';
  className?: string;
}

export default function BarcodeGenerator({
  value,
  width = 2,
  height = 100,
  fontSize = 14,
  showValue = true,
  format = 'CODE128',
  className = '',
}: BarcodeGeneratorProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (svgRef.current && value) {
      try {
        JsBarcode(svgRef.current, value, {
          format,
          width,
          height,
          fontSize,
          displayValue: showValue,
          text: value,
          background: '#ffffff',
          lineColor: '#000000',
          margin: 10,
        });
      } catch (error) {
        // Silently handle barcode generation errors
      }
    }
  }, [value, width, height, fontSize, showValue, format]);

  if (!value) return null;

  return (
    <svg
      ref={svgRef}
      className={className}
      aria-label={`Barcode for ${value}`}
    />
  );
}
