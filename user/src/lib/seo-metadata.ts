/**
 * SEO Metadata Generator
 * Standardized metadata creation for all pages
 * Generates Open Graph, Twitter Card, and canonical metadata
 */

import type { Metadata } from 'next';

export interface SEOConfig {
  title: string;
  description: string;
  canonicalPath?: string;
  images?: string[];
  type?: string;
  publishedTime?: string;
  modifiedTime?: string;
  authors?: string[];
  tags?: string[];
  robots?: {
    index?: boolean;
    follow?: boolean;
    googleBot?: {
      index?: boolean;
      follow?: boolean;
      'max-video-preview'?: number;
      'max-image-preview'?: 'none' | 'standard' | 'large';
      'max-snippet'?: number;
    };
  };
}

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL && !process.env.NEXT_PUBLIC_SITE_URL.includes('localhost')
  ? process.env.NEXT_PUBLIC_SITE_URL
  : 'https://orouwan.com';
const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || 'Orouwan';
const DEFAULT_IMAGE = '/og-image.png'; 

/**
 * Ensure an image URL is absolute (required by social platforms)
 */
function toAbsoluteUrl(url: string): string {
  if (url.startsWith('http')) return url;
  return `${SITE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

/**
 * Generate standardized metadata for any page
 */
export function generatePageMetadata(config: SEOConfig): Metadata {
  const {
    title,
    description,
    canonicalPath,
    images = [],
    type = 'website',
    publishedTime,
    modifiedTime,
    authors = [],
    tags = [],
    robots,
  } = config;

  const canonicalUrl = canonicalPath ? `${SITE_URL}${canonicalPath}` : SITE_URL;
  const ogImages = images.length > 0 ? images : [DEFAULT_IMAGE];

  // Build absolute image objects for OG (Facebook, WhatsApp, LinkedIn, etc.)
  const ogImageObjects = ogImages.map((img) => ({
    url: toAbsoluteUrl(img),
    width: 1200,
    height: 630,
    alt: typeof title === 'string' ? title : APP_NAME,
  }));

  // Twitter requires absolute URLs for images
  const twitterImages = ogImages.map((img) => toAbsoluteUrl(img));

  return {
    title,
    description,
    metadataBase: new URL(SITE_URL),
    
    // Open Graph (Facebook, WhatsApp, LinkedIn, Messenger, etc.)
    openGraph: {
      type: type as any,
      title,
      description,
      url: canonicalUrl,
      siteName: APP_NAME,
      images: ogImageObjects,
      locale: 'en_US',
      ...(publishedTime && { publishedTime }),
      ...(modifiedTime && { modifiedTime }),
      ...(authors.length > 0 && { authors }),
    },

    // Twitter Card
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: twitterImages,
      creator: '@orouwan',
      site: '@orouwan',
    },

    // Canonical URL
    alternates: {
      canonical: canonicalUrl,
    },

    // Robots
    robots: robots || {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
  };
}

/**
 * Generate default metadata for homepage
 */
export function generateHomeMetadata(): Metadata {
  return generatePageMetadata({
    title: 'Orouwan – Premium Bedsheets & Home Decor | Free Delivery',
    description: "Upgrade your home with Orouwan's premium bedsheets, decor & accessories. Trusted by thousands. Beautiful designs, unbeatable quality— shop the latest collection now!",
    canonicalPath: '/',
    type: 'website',
  });
}

import { toPlainTextDescription } from './clean-description';

/**
 * Generate metadata for product pages
 * Includes product-specific OG tags for rich social media previews
 * Facebook catalog compliant with all required microdata tags
 */
export function generateProductMetadata(
  productName: string,
  description: string,
  slug: string,
  images: string[] = [],
  options?: {
    price?: number;
    currency?: string;
    availability?: 'InStock' | 'OutOfStock';
    category?: string;
    productId?: string; // Retailer's ID for Facebook catalog matching
    brand?: string; // Product brand name
    itemGroupId?: string; // Groups variants (colors/sizes) for Facebook catalog
    condition?: 'new' | 'refurbished' | 'used'; // Product condition
  }
): Metadata {
  // Clean description of image filenames and format into clean plain text
  const cleanDesc = toPlainTextDescription(description) || `${productName} - Premium Home Decor by Orouwan`;

  const metadata = generatePageMetadata({
    title: `${productName} | Orouwan Premium Home Decor`,
    description: cleanDesc,
    canonicalPath: `/products/${slug}`,
    images,
    type: 'website', // Next.js validates og:type; using website here to bypass check
    tags: ['home decor', 'bedding', 'home textiles', 'bangladesh'],
  });

  // Add product-specific OG tags for Facebook catalog + social platforms
  const otherMeta: Record<string, string> = {
    'og:type': 'product', // Facebook requires og:type = 'product' for catalog matching
  };

  const productId = options?.productId || slug;
  otherMeta['product:retailer_item_id'] = productId;
  otherMeta['og:retailer_item_id'] = productId;
  otherMeta['product:id'] = productId;
  otherMeta['retailer_item_id'] = productId;

  // Price (required by Facebook)
  if (options?.price !== undefined) {
    const priceStr = options.price.toString();
    const curr = options.currency || 'BDT';
    otherMeta['product:price:amount'] = priceStr;
    otherMeta['og:price:amount'] = priceStr;
    otherMeta['product:price:currency'] = curr;
    otherMeta['og:price:currency'] = curr;
  }

  // Availability (required by Facebook)
  if (options?.availability) {
    const avail = options.availability === 'InStock' ? 'in stock' : 'out of stock';
    otherMeta['product:availability'] = avail;
    otherMeta['og:availability'] = avail;
  }

  // Brand (required by Facebook)
  otherMeta['product:brand'] = options?.brand || 'Orouwan';
  otherMeta['og:brand'] = options?.brand || 'Orouwan';

  // Condition (required by Facebook)
  otherMeta['product:condition'] = options?.condition || 'new';

  // Item Group ID (required by Facebook for variant grouping)
  if (options?.itemGroupId) {
    otherMeta['product:item_group_id'] = options.itemGroupId;
    otherMeta['og:item_group_id'] = options.itemGroupId;
  }

  // Category (optional but recommended)
  if (options?.category) {
    otherMeta['product:category'] = options.category;
  }

  if (Object.keys(otherMeta).length > 0) {
    metadata.other = otherMeta;
  }

  return metadata;
}

/**
 * Generate metadata for collection/category pages
 */
export function generateCollectionMetadata(
  collectionName: string,
  description: string,
  slug: string,
  image?: string
): Metadata {
  return generatePageMetadata({
    title: `${collectionName} Collection | Orouwan`,
    description,
    canonicalPath: `/collections/${slug}`,
    images: image ? [image] : [],
    type: 'website',
    tags: [collectionName.toLowerCase(), 'collection', 'home decor', 'bedding'],
  });
}
