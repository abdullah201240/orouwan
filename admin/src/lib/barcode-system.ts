// Enterprise Barcode Generation System
// Supports: Code 128, Internal EAN-13, QR Codes

/**
 * Generate Code 128 barcode value from SKU
 * Code 128 can encode any ASCII character - perfect for SKUs
 */
export const generateProductBarcode = (sku: string): string => {
  // For Code 128, we can use the SKU directly
  // The barcode renderer will handle the encoding
  return sku;
};

/**
 * Generate Internal EAN-13 barcode
 * Uses prefix "2" (reserved for internal/in-store use)
 * Format: 2 + 11 digits + 1 check digit = 13 digits
 */
export const generateEAN13Internal = (sku: string): string => {
  // Convert SKU to numeric representation
  const numericValue = convertSKUToNumeric(sku);
  
  // Ensure we have exactly 11 digits (after prefix "2")
  const baseNumber = numericValue.slice(0, 11).padStart(11, '0');
  
  // Add prefix "2"
  const ean12 = '2' + baseNumber;
  
  // Calculate check digit
  const checkDigit = calculateEAN13CheckDigit(ean12);
  
  return ean12 + checkDigit;
};

/**
 * Convert SKU string to numeric value for EAN-13
 * Uses character codes mapped to digits
 */
const convertSKUToNumeric = (sku: string): string => {
  let numeric = '';
  for (let i = 0; i < sku.length; i++) {
    const charCode = sku.charCodeAt(i);
    // Map each character to a digit (0-9)
    numeric += (charCode % 10).toString();
  }
  return numeric;
};

/**
 * Calculate EAN-13 check digit
 * Algorithm: Sum of odd positions * 1 + even positions * 3, then modulo 10
 */
const calculateEAN13CheckDigit = (code12: string): string => {
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const digit = parseInt(code12[i]);
    if (i % 2 === 0) {
      sum += digit; // Odd position (0-indexed): weight 1
    } else {
      sum += digit * 3; // Even position (0-indexed): weight 3
    }
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  return checkDigit.toString();
};

/**
 * Generate QR Code data payload
 * Contains full product information in JSON format
 */
export interface QRCodePayload {
  type: 'product';
  sku: string;
  productName: string;
  barcode: string;
  price: number;
  variant: {
    color: string;
    size: string;
  };
  timestamp: string;
}

export const generateQRData = (
  sku: string,
  barcode: string,
  productName: string,
  price: number,
  color: string,
  size: string
): string => {
  const payload: QRCodePayload = {
    type: 'product',
    sku,
    productName,
    barcode,
    price,
    variant: {
      color,
      size,
    },
    timestamp: new Date().toISOString(),
  };
  
  return JSON.stringify(payload);
};


/**
 * Validate barcode format
 */
export const validateBarcode = (
  barcode: string,
  format: 'CODE128' | 'EAN13' | 'QR'
): boolean => {
  if (!barcode || barcode.length === 0) return false;
  
  switch (format) {
    case 'CODE128':
      // Code 128 can contain any ASCII characters
      return barcode.length >= 1 && barcode.length <= 80;
      
    case 'EAN13':
      // EAN-13 must be exactly 13 digits
      return /^\d{13}$/.test(barcode);
      
    case 'QR':
      // QR code should be valid JSON for our system
      try {
        const parsed = JSON.parse(barcode);
        return parsed.type === 'product' && !!parsed.sku;
      } catch {
        return false;
      }
      
    default:
      return false;
  }
};

/**
 * Detect barcode format from value
 */
export const detectBarcodeFormat = (barcode: string): 'CODE128' | 'EAN13' | 'QR' | 'UNKNOWN' => {
  // Check if it's EAN-13 (13 digits starting with 2)
  if (/^2\d{12}$/.test(barcode)) {
    return 'EAN13';
  }
  
  // Check if it's QR (JSON payload)
  try {
    const parsed = JSON.parse(barcode);
    if (parsed.type === 'product') {
      return 'QR';
    }
  } catch {
    // Not JSON, continue checking
  }
  
  // If it looks like our SKU format, it's Code 128
  if (barcode.startsWith('WR-')) {
    return 'CODE128';
  }
  
  // Default to Code 128 for anything else
  return 'CODE128';
};

/**
 * Generate all barcode types for a product variant
 */
export interface BarcodeSet {
  code128: string;
  ean13: string;
  qr: string;
}

export const generateAllBarcodes = (
  sku: string,
  productName: string,
  price: number,
  color: string,
  size: string
): BarcodeSet => {
  const code128 = generateProductBarcode(sku);
  const ean13 = generateEAN13Internal(sku);
  const qr = generateQRData(sku, code128, productName, price, color, size);
  
  return {
    code128,
    ean13,
    qr,
  };
};

/**
 * Format barcode for display
 */
export const formatBarcodeDisplay = (
  barcode: string,
  format: 'CODE128' | 'EAN13' | 'QR'
): string => {
  switch (format) {
    case 'EAN13':
      // Format as: 2-XXX-XXXXX-XXXXX-X
      return barcode.replace(/(\d)(\d{3})(\d{5})(\d{5})(\d)/, '$1-$2-$3-$4-$5');
      
    case 'CODE128':
      // Keep as-is (SKU format)
      return barcode;
      
    case 'QR':
      return 'QR Code (Scan for details)';
      
    default:
      return barcode;
  }
};

/**
 * Generate a unique product number for barcode sequencing
 */
export const generateProductSequenceNumber = (productId: string): string => {
  // Convert product ID to zero-padded numeric sequence
  const numericId = productId.replace(/\D/g, '').padStart(6, '0');
  return numericId.slice(0, 6);
};
