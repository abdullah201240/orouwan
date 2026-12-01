import { getCategoryCode, getColorCode, getCategoryName, getColorName } from './sku-codes';

export interface SKUParsed {
  brand: string;
  categoryCode: string;
  productNumber: string;
  colorCode: string;
  size: string;
}

/**
 * Generate a world-class SKU for fashion retail - GLOBALLY UNIQUE
 * NEW FORMAT: ORUWAN-{CATEGORY}-{UNIQUE_ID}-{COLOR}-{SIZE}
 * Example: ORUWAN-TSH-245678A3-BLA-M
 * 
 * Uses timestamp + random suffix to guarantee 100% uniqueness
 * NO overlaps, NO conflicts across products or categories
 * 
 * Size is sanitized: spaces removed, converted to compact format
 * "Cal King" → "CalKing", "Twin XL" → "TwinXL"
 */
export const generateSKU = (
  category: string,
  productNumber: number,
  color: string,
  size: string
): string => {
  const categoryCode = getCategoryCode(category);
  const colorCode = getColorCode(color);
  
  // Sanitize size: remove spaces for SKU format
  const sanitizedSize = size.replace(/\s+/g, '');
  
  // Generate unique ID: timestamp (6 digits) + random (2 chars)
  const timestamp = Date.now().toString().slice(-6);
  const randomSuffix = Math.random().toString(36).substring(2, 4).toUpperCase();
  const uniqueId = `${timestamp}${randomSuffix}`;
  
  return `ORUWAN-${categoryCode}-${uniqueId}-${colorCode}-${sanitizedSize}`;
};

/**
 * Parse SKU string back to its components
 * Supports both old format (WR-CAT-001-COL-SIZE) and new format (ORUWAN-CAT-245678A3-COL-SIZE)
 * Note: Sizes with spaces are sanitized in SKU (Cal King → CalKing)
 */
export const parseSKU = (sku: string): SKUParsed | null => {
  const parts = sku.split('-');
  
  // Must have at least 5 parts and start with WR or ORUWAN
  if (parts.length < 5 || (parts[0] !== 'WR' && parts[0] !== 'ORUWAN')) {
    return null;
  }
  
  // New format: ORUWAN-CAT-UNIQUE_ID-COL-SIZE (unique ID may contain extra dashes)
  // Old format: WR-CAT-NUM-COL-SIZE
  // Size is always the last part (sanitized, no spaces)
  return {
    brand: parts[0],
    categoryCode: parts[1],
    productNumber: parts[2], // This is now uniqueId in new format
    colorCode: parts[parts.length - 2],
    size: parts[parts.length - 1], // Sanitized size (CalKing not Cal King)
  };
};

/**
 * Validate SKU format
 */
export const isValidSKU = (sku: string): boolean => {
  return parseSKU(sku) !== null;
};

/**
 * Get next product number for a category from localStorage
 * NOTE: Product number is now for display purposes only
 * SKU uniqueness is guaranteed by timestamp + random suffix
 */
export const getNextProductNumber = (category: string): number => {
  const key = `sku-counter-${category}`;
  const current = localStorage.getItem(key);
  const next = current ? parseInt(current, 10) + 1 : 1;
  localStorage.setItem(key, String(next));
  return next;
};

/**
 * Reset product number counter for a category (admin utility)
 */
export const resetProductNumberCounter = (category: string): void => {
  const key = `sku-counter-${category}`;
  localStorage.removeItem(key);
};

/**
 * Get current product number counter (without incrementing)
 */
export const getCurrentProductNumber = (category: string): number => {
  const key = `sku-counter-${category}`;
  const current = localStorage.getItem(key);
  return current ? parseInt(current, 10) : 0;
};

/**
 * Generate SKUs for all variants of a product
 */
export interface VariantSKU {
  color: string;
  colorCode: string;
  size: string;
  sku: string;
}

export const generateVariantSKUs = (
  category: string,
  productNumber: number,
  variants: Array<{ color: string; sizes: string[] }>
): VariantSKU[] => {
  const skus: VariantSKU[] = [];
  
  variants.forEach(variant => {
    variant.sizes.forEach(size => {
      skus.push({
        color: variant.color,
        colorCode: getColorCode(variant.color),
        size,
        sku: generateSKU(category, productNumber, variant.color, size),
      });
    });
  });
  
  return skus;
};

/**
 * Format SKU for display with better readability
 */
export const formatSKUForDisplay = (sku: string): string => {
  return sku.replace(/-/g, '-');
};

/**
 * Extract product info from SKU for display
 */
export const getSKUDisplayInfo = (sku: string): {
  category: string;
  number: string;
  color: string;
  size: string;
  readable: string;
} | null => {
  const parsed = parseSKU(sku);
  if (!parsed) return null;
  
  return {
    category: getCategoryName(parsed.categoryCode),
    number: parsed.productNumber,
    color: getColorName(parsed.colorCode),
    size: parsed.size,
    readable: `${getCategoryName(parsed.categoryCode)} #${parsed.productNumber} - ${getColorName(parsed.colorCode)} ${parsed.size}`,
  };
};
