import JsBarcode from 'jsbarcode';

// Label Printer Utility - Generate print-ready barcode labels
// Supports: Thermal printers (80mm), A4 label sheets, PDF export

export interface LabelData {
  productName: string;
  variant: string; // e.g., "Black / M"
  sku: string;
  price: number | string;
  currency: string;
  quantity?: number;
}

export interface LabelSize {
  name: string;
  width: number; // mm
  height: number; // mm;
  className: string;
}

export const LABEL_SIZES: Record<string, LabelSize> = {
  small: {
    name: 'Small (30x20mm)',
    width: 30,
    height: 20,
    className: 'label-small',
  },
  medium: {
    name: 'Medium (50x30mm)',
    width: 50,
    height: 30,
    className: 'label-medium',
  },
  large: {
    name: 'Large (80x50mm)',
    width: 80,
    height: 50,
    className: 'label-large',
  },
};

/**
 * Generate barcode SVG using JsBarcode
 */
const generateBarcodeSVG = (value: string): string => {
  return `<svg class="barcode" data-value="${value}"></svg>`;
};

/**
 * Generate HTML for printing labels
 */
export const generateLabelHTML = (
  labels: LabelData[],
  size: 'small' | 'medium' | 'large' = 'medium',
  layout: 'single' | 'grid' = 'grid'
): string => {
  const labelSize = LABEL_SIZES[size];
  
  const html = `
<!DOCTYPE html>
<html>
<head>
  <title>Product Labels - ${new Date().toLocaleDateString()}</title>
  <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js"><\/script>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: Arial, sans-serif;
      padding: 10mm;
      background: #f5f5f5;
    }
    
    .label-container {
      display: ${layout === 'grid' ? 'grid' : 'flex'};
      ${layout === 'grid' ? `
        grid-template-columns: repeat(auto-fill, minmax(${labelSize.width}mm, 1fr));
        gap: 5mm;
      ` : `
        flex-direction: column;
        gap: 5mm;
      `}
      max-width: 210mm;
      margin: 0 auto;
    }
    
    .label {
      width: ${labelSize.width}mm;
      height: ${labelSize.height}mm;
      background: white;
      border: 1px solid #e5e7eb;
      padding: 3mm;
      page-break-inside: avoid;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
    }
    
    .label-header {
      text-align: center;
      margin-bottom: 2mm;
    }
    
    .label-product-name {
      font-size: ${size === 'small' ? '8pt' : size === 'medium' ? '10pt' : '12pt'};
      font-weight: bold;
      color: #111827;
      margin-bottom: 1mm;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    
    .label-variant {
      font-size: ${size === 'small' ? '7pt' : size === 'medium' ? '8pt' : '9pt'};
      color: #6b7280;
    }
    
    .label-sku {
      text-align: center;
      margin: 2mm 0;
      font-family: monospace;
      font-size: 12pt;
      font-weight: bold;
      color: #2563eb;
    }
    
    .label-price {
      text-align: center;
      font-size: ${size === 'small' ? '9pt' : size === 'medium' ? '11pt' : '14pt'};
      font-weight: bold;
      color: #059669;
      margin-top: 2mm;
    }
    
    .label-barcode {
      text-align: center;
      margin: 2mm 0;
    }
    
    .label-barcode svg {
      max-width: 100%;
      height: auto;
    }
    
    @media print {
      body {
        background: white;
        padding: 0;
      }
      
      .label-container {
        gap: 0;
      }
      
      .label {
        border: none;
        box-shadow: none;
      }
      
      @page {
        margin: 10mm;
        size: auto;
      }
    }
  </style>
</head>
<body>
  <div class="label-container">
    ${labels
      .map(
        (label) => `
    <div class="label">
      ${size !== 'small' ? `
      <div class="label-header">
        <div class="label-product-name">${label.productName}</div>
        <div class="label-variant">${label.variant}</div>
      </div>
      ` : ''}
      
      <div class="label-sku">${label.sku}</div>
      
      <div class="label-barcode">
        ${generateBarcodeSVG(label.sku)}
      </div>
      
      <div class="label-price">
        ${label.currency} ${Number(label.price).toFixed(2)}
      </div>
      
    </div>
    `
      )
      .join('')}
  </div>
  
  <script>
    // Generate barcodes after page loads
    document.querySelectorAll('.barcode').forEach(function(svg) {
      var value = svg.getAttribute('data-value');
      if (value) {
        try {
          JsBarcode(svg, value, {
            format: 'CODE128',
            width: 2,
            height: ${size === 'small' ? 30 : size === 'medium' ? 40 : 50},
            fontSize: ${size === 'small' ? 10 : size === 'medium' ? 11 : 12},
            displayValue: true,
            background: '#ffffff',
            lineColor: '#000000',
            margin: 5,
          });
        } catch (e) {
        }
      }
    });
  <\/script>
</body>
</html>
  `;
  
  return html;
};

/**
 * Download label HTML file for printing
 */
export const downloadLabels = (html: string, filename: string): void => {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.html`);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

/**
 * Print labels directly (opens print dialog)
 */
export const printLabels = (html: string): void => {
  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);
  }
};

/**
 * Generate CSV export for labels
 */
export const exportLabelsToCSV = (labels: LabelData[]): string => {
  const headers = [
    'Product Name',
    'Variant',
    'SKU',
    'Price',
    'Currency',
  ];
  
  const rows = labels.map((label) => [
    label.productName,
    label.variant,
    label.sku,
    String(Number(label.price).toFixed(2)),
    label.currency,
  ]);
  
  const escapeCSV = (value: string): string => {
    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  };
  
  const headerRow = headers.map(escapeCSV).join(',');
  const dataRows = rows.map((row) => row.map(escapeCSV).join(','));
  
  return [headerRow, ...dataRows].join('\n');
};
