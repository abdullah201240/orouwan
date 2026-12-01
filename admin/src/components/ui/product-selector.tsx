'use client';

import { useState, useRef, useEffect } from 'react';
import { Search, X, Package, Check, ChevronDown, Image as ImageIcon } from 'lucide-react';
import Image from 'next/image';
import { Badge } from '@/components/ui/badge';
import { productsService } from '@/services/products.service';
import type { Product } from '@/types/models';

interface ProductSelectorProps {
  selectedProducts: string[]; // Array of product IDs
  onChange: (productIds: string[]) => void;
  maxSelections?: number; // Maximum number of products that can be selected
  placeholder?: string;
}

export default function ProductSelector({
  selectedProducts,
  onChange,
  maxSelections,
  placeholder = 'Search products...',
}: ProductSelectorProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Fetch products from API
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        const response = await productsService.getAll({ limit: 100 });
        setProducts(response.data);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  // Get unique categories
  const categories = ['all', ...Array.from(new Set(products.map((p) => p.categoryId).filter(Boolean)))];

  // Filter products
  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.slug.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.category?.name?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory =
      selectedCategory === 'all' || product.categoryId === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  // Get selected product objects
  const selectedProductObjects = products.filter((p) =>
    selectedProducts.includes(p.id)
  );

  // Toggle product selection
  const toggleProduct = (productId: string) => {
    if (selectedProducts.includes(productId)) {
      onChange(selectedProducts.filter((id) => id !== productId));
    } else {
      if (maxSelections && selectedProducts.length >= maxSelections) {
        return; // Don't allow more selections
      }
      onChange([...selectedProducts, productId]);
    }
  };

  // Remove selected product
  const removeProduct = (productId: string) => {
    onChange(selectedProducts.filter((id) => id !== productId));
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleDropdownToggle = () => {
    setIsDropdownOpen(!isDropdownOpen);
    if (isDropdownOpen) {
      setSearchTerm('');
      setSelectedCategory('all');
    }
  };

  return (
    <div className="space-y-3" ref={dropdownRef}>
      {/* Selected Products Display */}
      {selectedProductObjects.length > 0 && (
        <div className="space-y-2">
          <label className="text-sm font-medium">Selected Products</label>
          <div className="flex flex-wrap gap-2">
            {selectedProductObjects.map((product) => (
              <Badge
                key={product.id}
                variant="secondary"
                className="px-3 py-1.5 flex items-center gap-2"
              >
                <Package className="h-3 w-3" />
                <span className="text-sm">{product.name}</span>
                <button
                  type="button"
                  onClick={() => removeProduct(product.id)}
                  className="ml-1 hover:text-destructive transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Dropdown Trigger */}
      <div className="relative">
        <button
          type="button"
          onClick={handleDropdownToggle}
          className="w-full px-4 py-2.5 border rounded-md bg-background/50 hover:bg-background/80 transition-colors flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2 text-muted-foreground">
            <Search className="h-4 w-4" />
            <span className="text-sm">
              {selectedProducts.length > 0
                ? `${selectedProducts.length} product(s) selected`
                : placeholder}
            </span>
          </div>
          <ChevronDown
            className={`h-4 w-4 transition-transform ${
              isDropdownOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {/* Dropdown */}
        {isDropdownOpen && (
          <div className="absolute z-50 w-full mt-2 bg-card border rounded-lg shadow-lg max-h-100 flex flex-col">
            {/* Search & Filter Bar */}
            <div className="p-3 border-b space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by name, slug, or category..."
                  className="w-full pl-10 pr-4 py-2 border rounded-md text-sm bg-background/50"
                  autoFocus
                />
              </div>

              <div className="flex gap-2 flex-wrap">
                {categories.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                      selectedCategory === category
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted hover:bg-muted/80'
                    }`}
                  >
                    {category === 'all' ? 'All' : category}
                  </button>
                ))}
              </div>

              {maxSelections && (
                <div className="text-xs text-muted-foreground">
                  {selectedProducts.length}/{maxSelections} products selected
                </div>
              )}
            </div>

            {/* Product List */}
            <div className="overflow-y-auto flex-1 p-2 space-y-1">
              {filteredProducts.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Package className="h-12 w-12 mx-auto mb-3 opacity-20" />
                  <p className="text-sm">No products found</p>
                </div>
              ) : (
                filteredProducts.map((product) => {
                  const isSelected = selectedProducts.includes(product.id);
                  const isDisabled =
                    !isSelected && maxSelections && selectedProducts.length >= maxSelections;

                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => !isDisabled && toggleProduct(product.id)}
                      disabled={Boolean(isDisabled)}
                      className={`w-full p-3 rounded-lg border transition-all text-left ${
                        isDisabled
                          ? 'opacity-50 cursor-not-allowed'
                          : isSelected
                          ? 'border-primary bg-primary/5'
                          : 'hover:border-primary/50 hover:bg-muted/30'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {/* Product Image Placeholder */}
                        <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center shrink-0 relative">
                          {product.variants[0]?.images?.[0]?.imageUrl ? (
                            <Image
                              src={product.variants[0].images[0].imageUrl}
                              alt={product.name}
                              fill
                              className="rounded-lg object-cover"
                            />
                          ) : (
                            <ImageIcon className="h-6 w-6 text-muted-foreground opacity-50" />
                          )}
                        </div>

                        {/* Product Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1">
                              <p className="font-semibold text-sm truncate">
                                {product.name}
                              </p>
                              <p className="text-xs text-muted-foreground mt-0.5">
                                {product.category?.name || 'N/A'} • {product.variants.reduce((sum, v) => sum + v.inventory.length, 0)} SKUs
                              </p>
                            </div>

                            {/* Selection Indicator */}
                            <div
                              className={`h-5 w-5 rounded border-2 flex items-center justify-center shrink-0 ${
                                isSelected
                                  ? 'border-primary bg-primary'
                                  : 'border-border'
                              }`}
                            >
                              {isSelected && <Check className="h-3 w-3 text-primary-foreground" />}
                            </div>
                          </div>

                          {/* Price & SKU */}
                          <div className="flex items-center gap-3 mt-2 text-xs">
                            <span className="font-bold text-primary">
                              ৳{product.price.toFixed(2)}
                            </span>
                            <span className="text-muted-foreground font-mono">
                              {product.variants[0]?.inventory[0]?.sku || 'N/A'}
                            </span>
                            <Badge
                              variant={product.status === 'active' ? 'default' : 'secondary'}
                              className="text-[10px] px-1.5 py-0"
                            >
                              {product.status}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer */}
            {filteredProducts.length > 0 && (
              <div className="p-3 border-t bg-muted/10 text-xs text-muted-foreground text-center">
                Showing {filteredProducts.length} of {products.length} products
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
