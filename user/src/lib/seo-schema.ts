/**
 * JSON-LD Schema Generators for SEO
 * Generates structured data for search engines (Google, Bing, etc.)
 * Based on schema.org vocabulary
 */

export interface ProductSchemaData {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  currency: string;
  availability: 'InStock' | 'OutOfStock' | 'PreOrder';
  images: string[];
  category?: string;
  brand?: string;
  sku?: string;
  url: string;
  rating?: {
    value: number;
    count: number;
  };
  // Product variant attributes
  color?: string; // Product color (e.g., "Sky Blue", "Red")
  size?: string; // Product size (e.g., "Twin", "XL", "Medium")
  // Size-level stock information
  sizes?: {
    size: string; // Size name (e.g., "Twin", "Queen")
    stock: number; // Stock quantity for this size
    availability: 'InStock' | 'OutOfStock'; // Stock status for this size
  }[];
  // Discount/Sale pricing support
  discount?: {
    type: 'percentage' | 'fixed_amount' | 'first_order' | 'bogo' | 'tiered' | 'cart_total';
    value?: number; // Discount percentage or fixed amount
    salePrice: number; // Calculated sale price
    validFrom?: string; // ISO date string
    validThrough?: string; // ISO date string
    description?: string;
  };
  // Shipping details
  shipping?: {
    // Individual zone rates
    dhakaRate: number; // Dhaka shipping cost
    subDhakaRate: number; // Sub Dhaka shipping cost
    outsideDhakaRate: number; // Outside Dhaka shipping cost
    shippingCurrency: string; // ISO 4217 currency code
    deliveryTime: {
      dhaka: {
        min: number; // Minimum delivery time for Dhaka
        max: number; // Maximum delivery time for Dhaka
      };
      outsideDhaka: {
        min: number; // Minimum delivery time for outside Dhaka
        max: number; // Maximum delivery time for outside Dhaka
      };
    };
    handlingTime: {
      min: number; // Minimum handling time in days
      max: number; // Maximum handling time in days
    };
    shippingDestination?: string; // ISO 3166 country code (e.g., "BD")
    freeShippingThreshold?: number; // Order amount for free shipping
  };
  // Return policy
  returnPolicy?: {
    returnPolicyCategory: 'MerchantReturnFiniteReturnWindow' | 'MerchantReturnUnlimitedWindow' | 'MerchantReturnUnspecified';
    merchantReturnDays: number; // Number of days for returns
    applicableCountry: string; // ISO 3166 country code
    returnMethod: 'ReturnByMail' | 'ReturnInStore' | 'ReturnAtKiosk';
    returnFees: 'FreeReturn' | 'ReturnShippingFees' | 'ReturnFeesCustomerResponsibility';
    returnShippingFeesAmount?: {
      value: number;
      currency: string;
    };
  };
}

export interface OrganizationSchemaData {
  name: string;
  url: string;
  logo?: string;
  description: string;
  sameAs?: string[]; // Social media profiles
  contactPoint?: {
    telephone: string;
    contactType: string;
  };
}

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export interface ItemListItem {
  position: number;
  name: string;
  url: string;
  image?: string;
  images?: string[]; // All product images
  price?: number;
  salePrice?: number; // Discounted price if applicable
  currency?: string;
  availability?: 'InStock' | 'OutOfStock' | 'PreOrder';
  sku?: string;
  brand?: string;
  category?: string;
  color?: string;
  size?: string;
  rating?: {
    value: number;
    count: number;
  };
}

export interface ItemListSchemaData {
  name: string; // List name (e.g., "Bedding Collection", "New Arrivals")
  description?: string; // List description
  url: string; // Collection page URL
  items: ItemListItem[];
  numberOfItems?: number; // Total number of items
}

/**
 * Build shipping details for all zones (Dhaka, Sub-Dhaka, Outside Dhaka)
 * Extracted to avoid duplication in discount/non-discount branches
 */
function buildShippingDetails(shipping: NonNullable<ProductSchemaData['shipping']>): object[] {
  const shippingDetailsArray = [];

  // Dhaka shipping
  shippingDetailsArray.push({
    '@type': 'OfferShippingDetails',
    shippingRate: {
      '@type': 'MonetaryAmount',
      value: shipping.dhakaRate,
      currency: shipping.shippingCurrency,
    },
    shippingDestination: {
      '@type': 'DefinedRegion',
      addressCountry: shipping.shippingDestination || 'BD',
      addressRegion: 'BD-C', // ISO 3166-2: Dhaka Division
    },
    deliveryTime: {
      '@type': 'ShippingDeliveryTime',
      handlingTime: {
        '@type': 'QuantitativeValue',
        minValue: shipping.handlingTime.min,
        maxValue: shipping.handlingTime.max,
        unitCode: 'DAY',
      },
      transitTime: {
        '@type': 'QuantitativeValue',
        minValue: shipping.deliveryTime.dhaka.min,
        maxValue: shipping.deliveryTime.dhaka.max,
        unitCode: 'DAY',
      },
    },
  });

  // Sub Dhaka shipping
  shippingDetailsArray.push({
    '@type': 'OfferShippingDetails',
    shippingRate: {
      '@type': 'MonetaryAmount',
      value: shipping.subDhakaRate,
      currency: shipping.shippingCurrency,
    },
    shippingDestination: {
      '@type': 'DefinedRegion',
      addressCountry: shipping.shippingDestination || 'BD',
      // Sub-Dhaka has no ISO 3166-2 code — merged into nationwide (no addressRegion restriction)
    },
    deliveryTime: {
      '@type': 'ShippingDeliveryTime',
      handlingTime: {
        '@type': 'QuantitativeValue',
        minValue: shipping.handlingTime.min,
        maxValue: shipping.handlingTime.max,
        unitCode: 'DAY',
      },
      transitTime: {
        '@type': 'QuantitativeValue',
        minValue: shipping.deliveryTime.dhaka.min,
        maxValue: shipping.deliveryTime.dhaka.max,
        unitCode: 'DAY',
      },
    },
  });

  // Outside Dhaka shipping
  shippingDetailsArray.push({
    '@type': 'OfferShippingDetails',
    shippingRate: {
      '@type': 'MonetaryAmount',
      value: shipping.outsideDhakaRate,
      currency: shipping.shippingCurrency,
    },
    shippingDestination: {
      '@type': 'DefinedRegion',
      addressCountry: shipping.shippingDestination || 'BD',
    },
    deliveryTime: {
      '@type': 'ShippingDeliveryTime',
      handlingTime: {
        '@type': 'QuantitativeValue',
        minValue: shipping.handlingTime.min,
        maxValue: shipping.handlingTime.max,
        unitCode: 'DAY',
      },
      transitTime: {
        '@type': 'QuantitativeValue',
        minValue: shipping.deliveryTime.outsideDhaka.min,
        maxValue: shipping.deliveryTime.outsideDhaka.max,
        unitCode: 'DAY',
      },
    },
  });

  return shippingDetailsArray;
}

/**
 * Build return policy schema
 * Extracted to avoid duplication in discount/non-discount branches
 */
function buildReturnPolicy(returnPolicy: NonNullable<ProductSchemaData['returnPolicy']>): object {
  return {
    '@type': 'MerchantReturnPolicy',
    applicableCountry: returnPolicy.applicableCountry,
    returnPolicyCategory: `https://schema.org/${returnPolicy.returnPolicyCategory}`,
    merchantReturnDays: returnPolicy.merchantReturnDays,
    returnMethod: `https://schema.org/${returnPolicy.returnMethod}`,
    returnFees: `https://schema.org/${returnPolicy.returnFees}`,
    // Add return shipping fees if applicable
    ...(returnPolicy.returnFees === 'ReturnShippingFees' && 
        returnPolicy.returnShippingFeesAmount && {
      returnShippingFeesAmount: {
        '@type': 'MonetaryAmount',
        value: returnPolicy.returnShippingFeesAmount.value,
        currency: returnPolicy.returnShippingFeesAmount.currency,
      },
    }),
  };
}

/**
 * Generate Product Schema for rich snippets
 * Shows price, availability, images in search results
 * Supports discount/sale pricing for better SEO
 * Includes color, size, shipping, and return policy per Google Merchant standards
 */
export function generateProductSchema(data: ProductSchemaData): object {
  const baseSchema: any = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: data.name,
    description: data.description,
    image: data.images.length > 0 ? data.images : undefined,
    url: data.url,
    productID: data.id, // Facebook catalog requires productID (retailer's ID)
    sku: data.id,
    brand: {
      '@type': 'Brand',
      name: data.brand || 'Orouwan',
    },
  };

  // Add color if available
  if (data.color) {
    baseSchema.color = data.color;
  }

  // Add size if available (single size)
  if (data.size) {
    baseSchema.size = data.size;
  }

  // Note: Size-level stock variations are handled in the main offers object
  // We don't use hasVariant here because hasVariant requires ProductGroup type
  // For single product pages, we use the main Product with its offers

  // Build offer object (with or without discount)
  const hasDiscount = data.discount && data.discount.salePrice < data.price;
  
  baseSchema.offers = {
    '@type': 'Offer',
    url: data.url,
    priceCurrency: data.currency,
    price: hasDiscount ? data.discount!.salePrice : data.price,
    priceValidUntil: hasDiscount
      ? (data.discount!.validThrough || `${new Date().getFullYear() + 1}-12-31`)
      : `${new Date().getFullYear() + 1}-12-31`,
    availability: `https://schema.org/${data.availability}`,
    itemCondition: 'https://schema.org/NewCondition',
  };

  // Add strikethrough pricing if on sale
  if (hasDiscount) {
    baseSchema.offers.priceSpecification = {
      '@type': 'UnitPriceSpecification',
      priceType: 'https://schema.org/StrikethroughPrice',
      price: data.price,
      priceCurrency: data.currency,
    };

    // Add discount description if available
    if (data.discount!.description) {
      baseSchema.offers.description = data.discount!.description;
    }

    // Add validFrom if specified
    if (data.discount!.validFrom) {
      baseSchema.offers.validFrom = data.discount!.validFrom;
    }
  }

  // Add shipping details if available (with all zones)
  if (data.shipping) {
    const shippingDetailsArray = buildShippingDetails(data.shipping);
    baseSchema.offers.shippingDetails = shippingDetailsArray.length === 1 
      ? shippingDetailsArray[0] 
      : shippingDetailsArray;
  }

  // Add return policy if available
  if (data.returnPolicy) {
    baseSchema.offers.hasMerchantReturnPolicy = buildReturnPolicy(data.returnPolicy);
  }

  // Add rating if available
  if (data.rating) {
    baseSchema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: data.rating.value.toString(),
      reviewCount: data.rating.count.toString(),
    };
  }

  return baseSchema;
}

/**
 * Generate ProductGroup Schema for product variants
 * Use this for single product pages that have multiple variants (colors, sizes)
 * Google Merchant compliant with proper hasVariant structure
 */
export function generateProductGroupSchema(data: ProductSchemaData & { variants?: Array<{ sku?: string; color?: string; size?: string; images?: string[]; stock?: number; price?: number }> }): object {
  const baseSchema: any = {
    '@context': 'https://schema.org',
    '@type': 'ProductGroup',
    name: data.name,
    description: data.description,
    url: data.url,
    brand: {
      '@type': 'Brand',
      name: data.brand || 'Orouwan',
    },
    // Use productGroupID to group variants
    productGroupID: data.id,
    // Specify what properties vary between products
    variesBy: [
      'https://schema.org/size',
      'https://schema.org/color',
    ],
  };

  // Add color if common across all variants
  if (data.color) {
    baseSchema.color = data.color;
  }

  // Add variant products using hasVariant
  if (data.variants && data.variants.length > 0) {
    baseSchema.hasVariant = data.variants.map(variant => {
      const variantStock = variant.stock || 0;
      const variantPrice = variant.price || data.price;
      
      const variantProduct: any = {
        '@type': 'Product',
        productID: variant.sku || variant.color || undefined,
        ...(variant.sku && { sku: variant.sku }),
        ...(variant.color && { color: variant.color }),
        ...(variant.size && { size: variant.size }),
        ...(variant.images && variant.images.length > 0 && { image: variant.images }),
        offers: {
          '@type': 'Offer',
          url: data.url,
          priceCurrency: data.currency,
          price: variantPrice,
          availability: variantStock > 0 
            ? 'https://schema.org/InStock' 
            : 'https://schema.org/OutOfStock',
          itemCondition: 'https://schema.org/NewCondition',
        },
      };

      // Add shipping details to each variant (Google Merchant requirement)
      if (data.shipping) {
        const shippingDetailsArray = buildShippingDetails(data.shipping);
        variantProduct.offers.shippingDetails = shippingDetailsArray.length === 1
          ? shippingDetailsArray[0]
          : shippingDetailsArray;
      }

      // Add return policy to each variant (Google Merchant requirement)
      if (data.returnPolicy) {
        variantProduct.offers.hasMerchantReturnPolicy = buildReturnPolicy(data.returnPolicy);
      }

      return variantProduct;
    });
  }

  return baseSchema;
}

/**
 * Generate Organization Schema
 * Shows company info in knowledge panel
 */
export function generateOrganizationSchema(data: OrganizationSchemaData): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: data.name,
    url: data.url,
    description: data.description,
    ...(data.logo && {
      logo: {
        '@type': 'ImageObject',
        url: data.logo,
      },
    }),
    ...(data.sameAs && {
      sameAs: data.sameAs,
    }),
    ...(data.contactPoint && {
      contactPoint: {
        '@type': 'ContactPoint',
        telephone: data.contactPoint.telephone,
        contactType: data.contactPoint.contactType,
      },
    }),
  };
}

/**
 * Generate Website Schema with SearchAction
 * Enables sitelinks search box in Google
 */
export function generateWebsiteSchema(siteUrl: string): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    url: siteUrl,
    name: 'Orouwan',
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${siteUrl}/search?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

/**
 * Generate BreadcrumbList Schema
 * Shows breadcrumbs in search results
 */
export function generateBreadcrumbSchema(items: BreadcrumbItem[]): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/**
 * Generate ItemList Schema for product collections
 * Shows list of products in search results
 * Google Merchant compliant with full product details
 */
export function generateItemListSchema(data: ItemListSchemaData | ItemListItem[]): object {
  // Support both old API (array) and new API (object with metadata)
  const items = Array.isArray(data) ? data : data.items;
  const listName = Array.isArray(data) ? 'Product Collection' : data.name;
  const listDescription = Array.isArray(data) ? undefined : data.description;
  const listUrl = Array.isArray(data) ? undefined : data.url;
  const numberOfItems = Array.isArray(data) ? items.length : (data.numberOfItems || items.length);

  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    ...(listName && { name: listName }),
    ...(listDescription && { description: listDescription }),
    ...(listUrl && { url: listUrl }),
    numberOfItems: numberOfItems,
    itemListElement: items.map((item) => {
      // Build product offer
      const hasDiscount = item.salePrice && item.salePrice < (item.price || 0);
      
      const productOffer: any = {
        '@type': 'Offer',
        url: item.url,
        priceCurrency: item.currency || 'BDT',
        price: hasDiscount ? item.salePrice : item.price,
        availability: item.availability 
          ? `https://schema.org/${item.availability}`
          : 'https://schema.org/InStock',
        itemCondition: 'https://schema.org/NewCondition',
      };

      // Add strikethrough pricing if on sale
      if (hasDiscount && item.price) {
        productOffer.priceSpecification = {
          '@type': 'UnitPriceSpecification',
          priceType: 'https://schema.org/StrikethroughPrice',
          price: item.price,
          priceCurrency: item.currency || 'BDT',
        };
      }

      // Build product item
      const productItem: any = {
        '@type': 'Product',
        name: item.name,
        url: item.url,
        ...(item.sku && { productID: item.sku }),
        // Prefer images array over single image; avoid double-setting the key
        ...(item.images && item.images.length > 0
          ? { image: item.images }
          : item.image
            ? { image: item.image }
            : {}),
        ...(item.sku && { sku: item.sku }),
        ...(item.brand && { 
          brand: {
            '@type': 'Brand',
            name: item.brand,
          }
        }),
        ...(item.category && { category: item.category }),
        ...(item.color && { color: item.color }),
        ...(item.size && { size: item.size }),
        offers: productOffer,
      };

      // Add rating if available
      if (item.rating) {
        productItem.aggregateRating = {
          '@type': 'AggregateRating',
          ratingValue: item.rating.value.toString(),
          reviewCount: item.rating.count.toString(),
        };
      }

      return {
        '@type': 'ListItem',
        position: item.position,
        url: item.url,
        item: productItem,
      };
    }),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Optional Schema Generators
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Video Object Schema for product videos
 * Shows video rich snippets in search results
 */
export interface VideoSchemaData {
  name: string;
  description: string;
  thumbnailUrl: string;
  uploadDate: string; // ISO 8601 date format
  duration?: string; // ISO 8601 duration format (e.g., "PT2M30S")
  contentUrl?: string; // Direct video URL
  embedUrl?: string; // Embed URL (YouTube, Vimeo, etc.)
  publisher?: {
    name: string;
    logo?: {
      url: string;
      width: number;
      height: number;
    };
  };
}

export function generateVideoObjectSchema(data: VideoSchemaData): object {
  const schema: any = {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: data.name,
    description: data.description,
    thumbnailUrl: data.thumbnailUrl,
    uploadDate: data.uploadDate,
  };

  if (data.duration) {
    schema.duration = data.duration;
  }

  if (data.contentUrl) {
    schema.contentUrl = data.contentUrl;
  }

  if (data.embedUrl) {
    schema.embedUrl = data.embedUrl;
  }

  if (data.publisher) {
    schema.publisher = {
      '@type': 'Organization',
      name: data.publisher.name,
    };

    if (data.publisher.logo) {
      schema.publisher.logo = {
        '@type': 'ImageObject',
        url: data.publisher.logo.url,
        width: data.publisher.logo.width,
        height: data.publisher.logo.height,
      };
    }
  }

  return schema;
}

/**
 * FAQ Schema for FAQ pages
 * Shows expandable Q&A in search results
 */
export interface FAQItem {
  question: string;
  answer: string;
}

export function generateFAQSchema(faqs: FAQItem[]): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

/**
 * Review Schema for product reviews
 * Shows star ratings and review snippets in search results
 */
export interface ReviewData {
  reviewerName: string;
  reviewDate: string; // ISO 8601 date format
  reviewBody: string;
  ratingValue: number; // 1-5
  bestRating?: number; // Default 5
  worstRating?: number; // Default 1
}

export function generateReviewSchema(
  productName: string,
  productUrl: string,
  reviews: ReviewData[]
): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: productName,
    url: productUrl,
    review: reviews.map((review) => ({
      '@type': 'Review',
      author: {
        '@type': 'Person',
        name: review.reviewerName,
      },
      datePublished: review.reviewDate,
      reviewBody: review.reviewBody,
      reviewRating: {
        '@type': 'Rating',
        ratingValue: review.ratingValue.toString(),
        bestRating: (review.bestRating || 5).toString(),
        worstRating: (review.worstRating || 1).toString(),
      },
    })),
  };
}

/**
 * LocalBusiness Schema for physical stores
 * Shows business info in local search results and maps
 */
export interface LocalBusinessSchemaData {
  name: string;
  url: string;
  logo?: string;
  image?: string;
  telephone: string;
  email?: string;
  address: {
    streetAddress: string;
    addressLocality: string;
    addressRegion: string;
    postalCode: string;
    addressCountry: string;
  };
  geo?: {
    latitude: number;
    longitude: number;
  };
  openingHours?: string[]; // e.g., ["Mo-Fr 09:00-18:00", "Sa 10:00-16:00"]
  priceRange?: string; // e.g., "$$" or "1000-5000 BDT"
  sameAs?: string[]; // Social media profiles
}

export function generateLocalBusinessSchema(data: LocalBusinessSchemaData): object {
  const schema: any = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: data.name,
    url: data.url,
    telephone: data.telephone,
    address: {
      '@type': 'PostalAddress',
      streetAddress: data.address.streetAddress,
      addressLocality: data.address.addressLocality,
      addressRegion: data.address.addressRegion,
      postalCode: data.address.postalCode,
      addressCountry: data.address.addressCountry,
    },
  };

  if (data.logo) {
    schema.logo = {
      '@type': 'ImageObject',
      url: data.logo,
    };
  }

  if (data.image) {
    schema.image = data.image;
  }

  if (data.email) {
    schema.email = data.email;
  }

  if (data.geo) {
    schema.geo = {
      '@type': 'GeoCoordinates',
      latitude: data.geo.latitude,
      longitude: data.geo.longitude,
    };
  }

  if (data.openingHours && data.openingHours.length > 0) {
    schema.openingHours = data.openingHours;
  }

  if (data.priceRange) {
    schema.priceRange = data.priceRange;
  }

  if (data.sameAs && data.sameAs.length > 0) {
    schema.sameAs = data.sameAs;
  }

  return schema;
}
