// Category codes for SKU generation - loaded from API with fallback
// If category not found in DB, fallback to first 3 letters uppercase
let CATEGORY_CODES: Record<string, string> = {};
let COLOR_CODES: Record<string, string> = {};

// Initialize codes from API
export const initializeSkuCodes = async () => {
  try {
    const { categoriesService } = await import('@/services/categories.service');
    const { colorsService } = await import('@/services/colors.service');
    
    const [categoriesRes, colorsRes] = await Promise.all([
      categoriesService.getCategories({ limit: 100 }),
      colorsService.getColors({ limit: 100 }),
    ]);
    
    const categories = categoriesRes.data || [];
    const colors = colorsRes.data || [];
    
    // Build category codes from API data
    CATEGORY_CODES = {};
    categories.forEach((cat: any) => {
      if (cat.name && cat.code) {
        CATEGORY_CODES[cat.name] = cat.code;
      }
    });
    
    // Build color codes from API data
    COLOR_CODES = {};
    colors.forEach((color: any) => {
      if (color.name && color.code) {
        COLOR_CODES[color.name] = color.code;
      }
    });
  } catch {
  }
};

// Get category code from category name
export const getCategoryCode = (categoryName: string): string => {
  if (CATEGORY_CODES[categoryName]) {
    return CATEGORY_CODES[categoryName];
  }
  // Fallback: use first 3 letters uppercase
  return categoryName.substring(0, 3).toUpperCase().replace(/[^A-Z]/g, '');
};

// Get color code from color name
export const getColorCode = (colorName: string): string => {
  if (COLOR_CODES[colorName]) {
    return COLOR_CODES[colorName];
  }
  // Fallback: use first 3 letters uppercase
  return colorName.substring(0, 3).toUpperCase().replace(/[^A-Z]/g, '');
};

// Reverse lookup: Get category name from code
export const getCategoryName = (code: string): string => {
  const entry = Object.entries(CATEGORY_CODES).find(([_, value]) => value === code);
  return entry ? entry[0] : code;
};

// Reverse lookup: Get color name from code
export const getColorName = (code: string): string => {
  const entry = Object.entries(COLOR_CODES).find(([_, value]) => value === code);
  return entry ? entry[0] : code;
};
