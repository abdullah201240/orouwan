import { MetadataRoute } from 'next';
import { getProducts } from '@/services/products.service';
import { getCategories } from '@/services/categories.service';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  // Static pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${SITE_URL}/collections/all`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/collections/new-arrivals`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/contact`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/pages/faq`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/pages/privacy`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/pages/terms`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/pages/shipping`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/pages/returns`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/pages/refund`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/pages/size-guide`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/order-tracking`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/pages/cookie-settings`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.5,
    },
  ];

  // Fetch categories
  let categoryPages: MetadataRoute.Sitemap = [];
  try {
    const categoriesResponse = await getCategories({ status: 'active', limit: 100 });
    categoryPages = categoriesResponse.data.map((category) => ({
      url: `${SITE_URL}/collections/${category.slug}`,
      lastModified: new Date(category.updatedAt),
      changeFrequency: 'weekly',
      priority: 0.8,
    }));
  } catch (error) {
    // Silently fail - sitemap will still include static pages
  }

  // Fetch products with pagination and include all variant slugs
  const productPages: MetadataRoute.Sitemap = [];
  try {
    const PRODUCTS_PER_PAGE = 100;
    const MAX_PAGES = 10; // Support up to 1000 products
    
    for (let page = 1; page <= MAX_PAGES; page++) {
      const productsResponse = await getProducts({ status: 'active', limit: PRODUCTS_PER_PAGE, page });
      
      for (const product of productsResponse.data) {
        const updatedAt = new Date(product.updatedAt);

        // Add the parent product slug (resolves to first/default variant)
        productPages.push({
          url: `${SITE_URL}/products/${product.slug}`,
          lastModified: updatedAt,
          changeFrequency: 'weekly',
          priority: 0.7,
        });

        // Add each variant's individual slug so Google discovers all color/style pages
        const variants = (product as any).variants || [];
        for (const variant of variants) {
          if (variant.slug && variant.slug !== product.slug) {
            productPages.push({
              url: `${SITE_URL}/products/${variant.slug}`,
              lastModified: updatedAt,
              changeFrequency: 'weekly',
              priority: 0.7,
            });
          }
        }
      }
      
      // Stop if we got less than PRODUCTS_PER_PAGE (no more products)
      if (productsResponse.data.length < PRODUCTS_PER_PAGE) {
        break;
      }
    }
  } catch (error) {
    // Silently fail - sitemap will still include static pages and categories
  }

  return [...staticPages, ...categoryPages, ...productPages];
}

