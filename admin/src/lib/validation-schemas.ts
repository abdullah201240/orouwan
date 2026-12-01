/**
 * Zod Validation Schemas
 * Production-grade centralized validation for all forms
 */

import { z } from 'zod';

// ==================== AUTH SCHEMAS ====================

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Invalid email address'),
  password: z
    .string()
    .min(1, 'Password is required')
    .min(6, 'Password must be at least 6 characters'),
});

export type LoginFormData = z.infer<typeof loginSchema>;

export const changePasswordSchema = z.object({
  currentPassword: z
    .string()
    .min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(1, 'New password is required')
    .min(6, 'Password must be at least 6 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain uppercase, lowercase and number'),
  confirmPassword: z
    .string()
    .min(1, 'Please confirm your password'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;

// ==================== EMPLOYEE SCHEMAS ====================

export const createEmployeeSchema = z.object({
  name: z
    .string()
    .min(1, 'Name is required')
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be less than 100 characters'),
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Invalid email address'),
  phone: z
    .string()
    .optional()
    .refine((val) => !val || val.length >= 11, {
      message: 'Phone must be at least 11 digits',
    }),
  status: z.enum(['active', 'inactive']),
  departmentId: z.string().optional(),
  designationId: z.string().optional(),
  joinDate: z.string().optional(),
  salary: z.number().optional(),
  address: z.string().optional(),
  emergencyContact: z.string().optional(),
});

export type CreateEmployeeFormData = z.infer<typeof createEmployeeSchema>;

export const updateEmployeeSchema = createEmployeeSchema.partial();

export type UpdateEmployeeFormData = z.infer<typeof updateEmployeeSchema>;

// ==================== DEPARTMENT SCHEMAS ====================

export const createDepartmentSchema = z.object({
  name: z
    .string()
    .min(1, 'Department name is required')
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be less than 100 characters'),
  code: z
    .string()
    .min(1, 'Code is required')
    .min(2, 'Code must be at least 2 characters')
    .max(10, 'Code must be less than 10 characters')
    .toUpperCase(),
  description: z.string().optional(),
  status: z.enum(['active', 'inactive']),
});

export type CreateDepartmentFormData = z.infer<typeof createDepartmentSchema>;

// ==================== DESIGNATION SCHEMAS ====================

export const createDesignationSchema = z.object({
  title: z
    .string()
    .min(1, 'Title is required')
    .min(2, 'Title must be at least 2 characters')
    .max(100, 'Title must be less than 100 characters'),
  code: z
    .string()
    .min(1, 'Code is required')
    .min(2, 'Code must be at least 2 characters')
    .max(10, 'Code must be less than 10 characters')
    .toUpperCase(),
  departmentId: z.string().min(1, 'Department is required'),
  level: z.string().min(1, 'Level is required'),
  description: z.string().optional(),
  minSalary: z.number().optional(),
  maxSalary: z.number().optional(),
  status: z.enum(['active', 'inactive']),
});

export type CreateDesignationFormData = z.infer<typeof createDesignationSchema>;

// ==================== PRODUCT SCHEMAS ====================

export const productSchema = z.object({
  name: z.string().min(3, 'Product name must be at least 3 characters'),
  slug: z.string().min(3, 'Slug must be at least 3 characters'),
  category: z.string().min(1, 'Category is required'),
  subcategory: z.string().min(1, 'Subcategory is required'),
  fabric: z.string().min(1, 'Fabric is required'),
  sizeChart: z.string().min(1, 'Size chart is required'),
  price: z.string().refine((val) => {
    const num = parseFloat(val);
    return !isNaN(num) && num > 0;
  }, 'Price must be a valid number greater than 0'),
  status: z.enum(['active', 'draft', 'archived']),
  pageTitle: z.string().min(3, 'Page title must be at least 3 characters'),
  metaDescription: z.string().max(160, 'Meta description must be less than 160 characters').optional(),
  metaKeywords: z.string().optional(),
});

export type ProductFormData = z.infer<typeof productSchema>;

export const colorVariantSchema = z.object({
  id: z.string(),
  color: z.string().min(1, 'Color is required'),
  colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid hex color'),
  slug: z.string().min(1, 'Slug is required'),
  images: z.array(z.string()).min(1, 'At least one image is required'),
  defaultImageIndex: z.number().min(0),
  sizes: z.array(z.object({
    size: z.string(),
    sku: z.string().min(1, 'SKU is required'),
  })).min(1, 'At least one size is required'),
});

export type ColorVariantData = z.infer<typeof colorVariantSchema>;

// ==================== ORDER SCHEMAS ====================

export const orderUpdateSchema = z.object({
  status: z.enum(['pending', 'processing', 'shipped', 'delivered', 'cancelled']),
  courier: z.string().optional(),
  trackingNumber: z.string().optional(),
  estimatedDelivery: z.string().optional(),
});

export type OrderUpdateData = z.infer<typeof orderUpdateSchema>;

export const orderEditSchema = z.object({
  customerName: z.string().min(2, 'Name must be at least 2 characters').optional(),
  customerEmail: z.string().email('Invalid email address').optional(),
  customerPhone: z.string().min(11, 'Phone must be at least 11 digits').optional(),
  shippingAddress: z.object({
    address: z.string().min(5, 'Address must be at least 5 characters'),
    apartment: z.string().optional(),
    city: z.string().min(2, 'City must be at least 2 characters'),
    zipCode: z.string().min(4, 'ZIP code must be at least 4 characters'),
    shippingZone: z.enum(['dhaka', 'sub_dhaka', 'outside_dhaka']),
  }).optional(),
  items: z.array(z.object({
    variantId: z.string(),
    quantity: z.number().int().min(1, 'Quantity must be at least 1'),
    size: z.string(),
  })).optional(),
  couponCode: z.string().optional(),
  notes: z.string().optional(),
});

export type OrderEditData = z.infer<typeof orderEditSchema>;

// ==================== CUSTOMER SCHEMAS ====================

export const customerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(11, 'Phone number must be at least 11 digits'),
  status: z.enum(['active', 'inactive', 'blocked']),
});

export type CustomerFormData = z.infer<typeof customerSchema>;

// ==================== CATEGORY SCHEMAS ====================

export const categorySchema = z.object({
  name: z.string().min(2, 'Category name must be at least 2 characters'),
  subcategories: z.array(z.string()).min(1, 'At least one subcategory is required'),
});

export type CategoryFormData = z.infer<typeof categorySchema>;

// ==================== STOCK SCHEMAS ====================

export const stockSchema = z.object({
  sku: z.string().min(1, 'SKU is required'),
  quantity: z.number().min(1, 'Quantity must be greater than 0'),
  buyingPrice: z.number().min(0, 'Buying price must be greater than 0'),
  sellingPrice: z.number().min(0, 'Selling price must be greater than 0'),
});

export type StockData = z.infer<typeof stockSchema>;


// ==================== HELPER FUNCTIONS ====================

export interface ValidationResult<T> {
  success: boolean;
  data?: T;
  errors?: Record<string, string>;
}

export function validateForm<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): ValidationResult<T> {
  const result = schema.safeParse(data);

  if (result.success) {
    return { success: true, data: result.data };
  }

  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const path = issue.path.join('.');
    if (path) {
      errors[path] = issue.message;
    } else {
      errors['_'] = issue.message;
    }
  }

  return { success: false, errors };
}

export function getFirstError(errors?: Record<string, string>): string | undefined {
  if (!errors) return undefined;
  return Object.values(errors)[0];
}

export function formatZodError(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = issue.path.join('.');
    if (path && !errors[path]) {
      errors[path] = issue.message;
    }
  }
  return errors;
}