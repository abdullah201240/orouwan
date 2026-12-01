'use client';

/**
 * Collection View Tracker Component
 * Tracks collection/page views for analytics via dataLayer
 * Sends view_item_list event to GTM
 * Uses useRef to fire ONCE per collectionId — prevents re-render spam from inline arrays
 */

import { useEffect, useRef } from 'react';
import { trackItemList } from './DataLayer';

interface CollectionViewTrackerProps {
  collectionId: string;
  collectionName: string;
  products: Array<{
    id: string;
    name: string;
    price: number;
    category?: string;
    variant?: string;
  }>;
}

export default function CollectionViewTracker({
  collectionId,
  collectionName,
  products,
}: CollectionViewTrackerProps) {
  const trackedIdRef = useRef<string | null>(null);

  useEffect(() => {
    // Only fire once per unique collectionId — prevents duplicate events
    // when parent component re-renders creating new array references
    if (trackedIdRef.current === collectionId) return;
    if (products.length === 0) return;

    trackedIdRef.current = collectionId;

    trackItemList({
      item_list_id: collectionId,
      item_list_name: collectionName,
      items: products.map((product, index) => ({
        item_id: product.id,
        item_name: product.name,
        price: product.price,
        item_category: product.category,
        item_variant: product.variant,
        index: index + 1, // GA4 uses 1-based indexing
      })),
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collectionId]); // Only depend on collectionId — not the inline array reference

  return null; // This component doesn't render anything
}
