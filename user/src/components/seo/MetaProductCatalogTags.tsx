import React from "react";

interface MetaProductCatalogTagsProps {
  id: string;
  name: string;
  description: string;
  url: string;
  imageUrl: string;
  additionalImages?: string[];
  price: number;
  currency?: string;
  availability: 'in stock' | 'out of stock' | 'InStock' | 'OutOfStock';
  brand?: string;
  condition?: string;
  itemGroupId?: string;
  category?: string;
}

/**
 * Meta (Facebook) Catalog Microdata Head Tags
 * Explicitly renders property="..." meta tags so Meta's scraper can parse:
 * - id (product:retailer_item_id / og:retailer_item_id / product:id)
 * - price (product:price:amount / og:price:amount)
 * - currency (product:price:currency / og:price:currency)
 * - availability (product:availability / og:availability)
 * - brand (product:brand)
 * - condition (product:condition)
 */
export default function MetaProductCatalogTags({
  id,
  price,
  currency = "BDT",
  availability,
  brand = "Orouwan",
  condition = "new",
  itemGroupId,
  category,
}: MetaProductCatalogTagsProps) {
  const isAvailable = availability === "InStock" || availability === "in stock";
  const stockStatus = isAvailable ? "in stock" : "out of stock";
  // Format price to 2 decimal places or clean number string without currency symbol
  const priceString = price.toString();

  return (
    <>
      {/* Meta / Facebook OpenGraph Product Catalog Tags */}
      <meta property="og:type" content="product" />
      <meta property="product:retailer_item_id" content={id} />
      <meta property="og:retailer_item_id" content={id} />
      <meta property="product:id" content={id} />
      <meta property="og:product:id" content={id} />

      <meta property="product:price:amount" content={priceString} />
      <meta property="og:price:amount" content={priceString} />

      <meta property="product:price:currency" content={currency} />
      <meta property="og:price:currency" content={currency} />

      <meta property="product:availability" content={stockStatus} />
      <meta property="og:availability" content={stockStatus} />

      <meta property="product:brand" content={brand} />
      <meta property="og:brand" content={brand} />

      <meta property="product:condition" content={condition} />

      {itemGroupId && <meta property="product:item_group_id" content={itemGroupId} />}
      {category && <meta property="product:category" content={category} />}
    </>
  );
}
