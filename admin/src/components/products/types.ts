
export interface ColorVariant {
  id: string;
  color: string;
  colorHex: string;
  slug: string; // Color-specific slug (e.g., 'wr-classic-tshirt-black')
  images: Array<
    string | 
    { 
      url: string; 
      uploading: boolean; 
      preview?: string;
      file?: File; // Store File object for upload on save
    }
  >;
  defaultImageIndex: number;
  sizes: {
    size: string;
    sku: string;
  }[];
}

export interface SizeChart {
  id: string;
  name: string;
  sizes: string[];
}

export interface DescriptionSection {
  id: string;
  icon: string;
  image: string;
  title: string;
  content: string;
}

export interface ProductFormData {
  name: string;
  slug: string;
  category: string;
  subcategory: string;
  fabric: string;
  sizeChart: string;
  price: string;
  status: 'draft' | 'active' | 'archived';
  shortDescription: string;
  longDescription: string;
  pageTitle: string;
  metaDescription: string;
  metaKeywords: string;
}
