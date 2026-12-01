// SKU Export Utility - Generate CSV/Excel files for SKU data

import type { Product } from '@/types/models';

export interface ExportOptions {
  format: 'csv' | 'excel';
  includeStock?: boolean;
  includePricing?: boolean;
}

/**
 * Convert product data to CSV format
 */
export const exportProductsToCSV = (
  products: Product[],
): string => {
  const headers = [
    'Product ID',
    'Product Name',
    'Category',
    'SKU',
    'Color',
    'Size',
    'Stock',
    'Price',
    'Status',
    'Created At',
  ];

  const rows: string[][] = [];

  products.forEach(product => {
    product.variants.forEach(variant => {
      // Each variant can have multiple inventory items
      variant.inventory.forEach(inv => {
        const row = [
          product.id,
          product.name,
          product.category?.name || 'N/A',
          inv.sku,
          variant.color?.name || 'N/A',
          inv.size,
          String(inv.stock),
          String(product.price),
          product.status,
          product.createdAt,
        ];
        rows.push(row);
      });
    });
  });

  return convertToCSV(headers, rows);
};

/**
 * Helper function to convert headers and rows to CSV string
 */
const convertToCSV = (headers: string[], rows: string[][]): string => {
  const escapeCSV = (value: string): string => {
    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  };

  const headerRow = headers.map(escapeCSV).join(',');
  const dataRows = rows.map(row => row.map(escapeCSV).join(','));

  return [headerRow, ...dataRows].join('\n');
};

/**
 * Download CSV file
 */
export const downloadCSV = (csvContent: string, filename: string): void => {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  link.style.visibility = 'hidden';

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

/**
 * Export product SKUs for printing
 */
export const exportSKUsToPrint = (products: Product[]): string => {
  let html = `
<!DOCTYPE html>
<html>
<head>
  <title>SKU List - ${new Date().toLocaleDateString()}</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      padding: 20px;
      background: #f5f5f5;
    }
    .sku-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 20px;
      max-width: 900px;
      margin: 0 auto;
    }
    .sku-card {
      background: white;
      padding: 20px;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      text-align: center;
      page-break-inside: avoid;
    }
    .sku-card h3 {
      margin: 0 0 10px 0;
      font-size: 14px;
      color: #333;
    }
    .sku-card .sku {
      font-family: monospace;
      font-size: 16px;
      font-weight: bold;
      color: #2563eb;
      margin-bottom: 10px;
    }
    .sku-card .details {
      font-size: 12px;
      color: #666;
      margin-top: 10px;
    }
    @media print {
      body {
        background: white;
        padding: 0;
      }
      .sku-grid {
        grid-template-columns: repeat(3, 1fr);
      }
      .sku-card {
        box-shadow: none;
        border: 1px solid #ddd;
      }
    }
  </style>
</head>
<body>
  <h1 style="text-align: center; margin-bottom: 30px;">Product SKU List</h1>
  <div class="sku-grid">
`;

  products.forEach(product => {
    product.variants.forEach(variant => {
      variant.inventory.forEach(inv => {
        html += `
    <div class="sku-card">
      <h3>${product.name}</h3>
      <div class="sku">${inv.sku}</div>
      <div class="details">
        ${variant.color?.name || 'N/A'} / ${inv.size} • Stock: ${inv.stock}
      </div>
    </div>
`;
      });
    });
  });

  html += `
  </div>
</body>
</html>
`;

  return html;
};

/**
 * Download HTML file with SKUs for printing
 */
export const downloadSKUsToPrint = (products: Product[]) => {
  const html = exportSKUsToPrint(products);
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sku-list-${new Date().toISOString().split('T')[0]}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
