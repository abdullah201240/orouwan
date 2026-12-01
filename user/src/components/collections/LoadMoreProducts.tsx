'use client';

import { useState } from 'react';
import { getProducts } from '@/services/products.service';
import { getCollectionData } from '@/services/collection-data.service';
import { transformProductsToCardData, ProductCardData } from '@/lib/product-transformers';
import type { Product } from '@/types';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useMemo } from 'react';
import Price from '@/components/common/Price';

interface LoadMoreProductsProps {
  initialCursor: string | null;
  hasMoreInitially: boolean;
  categoryId?: string;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

// Simple Product Card component matching CollectionsGrid styling
function SimpleProductCard({ product }: { product: ProductCardData }) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const allImages = useMemo(() => {
    const images = product.images && product.images.length > 0
      ? product.images.filter(img => img)
      : [product.image, ...(product.hoverImage ? [product.hoverImage] : [])].filter(img => img);
    
    return images.length > 0 ? images : ['/placeholder-product.svg'];
  }, [product.images, product.image, product.hoverImage]);

  const goNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev + 1) % allImages.length);
  };

  const goPrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev - 1 + allImages.length) % allImages.length);
  };

  return (
    <Link href={`/products/${product.slug}`} className="group block">
      <div className="relative aspect-3/4 overflow-hidden bg-[#f4f4f4]">
        {product.soldOut && (
          <div className="absolute top-2.5 left-2.5 z-10 bg-white px-2.5 py-1 text-[10px] font-bold tracking-widest uppercase text-black">
            Sold Out
          </div>
        )}

        {!product.soldOut && product.discountedPrice && product.discountValue && (
          <div className="absolute top-2.5 left-2.5 z-10 bg-red-600 px-2.5 py-1 text-[10px] font-bold tracking-widest uppercase text-white shadow-sm">
            Save {product.discountValue}{product.discountValue < 100 ? '%' : ''}
          </div>
        )}

        {allImages[currentImageIndex] && (
          <Image
            src={allImages[currentImageIndex]}
            alt={product.name}
            fill
            className="object-cover transition-opacity duration-300"
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
          />
        )}

        {allImages.length > 1 && (
          <>
            <button
              onClick={goPrev}
              className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 flex items-center justify-center opacity-0 group-hover:opacity-100 text-gray-500"
              aria-label="Previous image"
            >
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>

            <button
              onClick={goNext}
              className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 flex items-center justify-center opacity-0 group-hover:opacity-100 text-gray-500"
              aria-label="Next image"
            >
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </button>

            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-10 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
              {allImages.map((img, idx) => (
                <div
                  key={`${product.variantId}-${idx}`}
                  className={`w-1.5 h-1.5 rounded-full transition-all duration-200 ${idx === currentImageIndex ? 'bg-white' : 'bg-white/50'}`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <div className="mt-3 pl-2 pr-2">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[12.5px] font-medium text-black leading-snug line-clamp-2 flex-1">
            {product.name}
          </p>
          <div className="mt-1 text-[14px] font-semibold whitespace-nowrap flex flex-col items-end">
            {product.soldOut ? (
              <Price amount={product.price} className="text-[#999] line-through text-[12px]" />
            ) : product.discountedPrice ? (
              <>
                <Price amount={product.discountedPrice} className="text-red-600 font-bold tracking-tight" />
                <Price amount={product.price} className="text-[11px] text-zinc-400 line-through font-normal" />
              </>
            ) : (
              <Price amount={product.price} className="text-black" />
            )}
          </div>
        </div>
        
        {product.colors > 1 && (
          <p className="mt-0.75 text-[12px] text-[#999]">
            {product.colors} colors available
          </p>
        )}
      </div>
    </Link>
  );
}

export default function LoadMoreProducts({
  initialCursor,
  hasMoreInitially,
  categoryId,
  sortBy,
  sortOrder,
}: LoadMoreProductsProps) {
  const [cursor, setCursor] = useState<string | null>(initialCursor);
  const [hasMore, setHasMore] = useState(hasMoreInitially);
  const [loadingMore, setLoadingMore] = useState(false);
  const [additionalProducts, setAdditionalProducts] = useState<ProductCardData[]>([]);

  const loadMore = async () => {
    if (!cursor || !hasMore) return;

    setLoadingMore(true);
    try {
      let productsList: Product[] = [];
      let nextCursor: string | null = null;
      let hasNext: boolean = false;

      if (categoryId === 'new-arrivals') {
        const response = await getCollectionData({
          slug: 'new-arrivals',
          cursor: cursor || undefined,
          take: 24,
          daysAgo: 90,
        });
        productsList = response.products || [];
        nextCursor = response.meta?.cursor || null;
        hasNext = response.meta?.hasNextPage || false;
      } else {
        const response = await getProducts({
          status: 'active',
          cursor,
          take: 24,
          sortBy,
          sortOrder,
          categoryId,
        });
        productsList = response.data || [];
        const meta = response.meta as any;
        nextCursor = meta?.cursor || null;
        hasNext = meta?.hasNextPage || false;
      }

      const cardData = transformProductsToCardData(productsList);
      setAdditionalProducts(prev => [...prev, ...cardData]);
      setCursor(nextCursor);
      setHasMore(hasNext);
    } catch (error) {
      console.error('Error loading more products:', error);
    } finally {
      setLoadingMore(false);
    }
  };

  if (!hasMoreInitially && additionalProducts.length === 0) return null;

  return (
    <>
      {/* Additional products loaded via cursor pagination */}
      {additionalProducts.length > 0 && (
        <div className="px-0 py-6 grid grid-cols-2 md:grid-cols-4 gap-px gap-y-8 mt-4">
          {additionalProducts.map((product) => (
            <SimpleProductCard key={product.variantId} product={product} />
          ))}
        </div>
      )}

      {/* Load More Button - Matching CollectionsGrid styling */}
      {hasMore && (
        <div className="flex justify-center mt-12 mb-16">
          <button
            onClick={loadMore}
            disabled={loadingMore}
            className="bg-primary text-white px-12 py-3.5 text-sm font-semibold tracking-wide hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loadingMore ? (
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Loading...
              </span>
            ) : (
              'Load More Products'
            )}
          </button>
        </div>
      )}
    </>
  );
}
