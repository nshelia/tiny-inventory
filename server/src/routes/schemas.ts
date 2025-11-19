import { z } from 'zod';

import { productCategories } from '../db/schema';

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional()
});

export const paginationMetaSchema = z.object({
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  total: z.number().int().min(0),
  totalPages: z.number().int().min(0),
  hasNext: z.boolean(),
  hasPrevious: z.boolean()
});

export const storeInputSchema = z.object({
  name: z.string().min(2).max(120),
  location: z.string().min(2).max(160)
});

export const productSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  category: z.enum(productCategories),
  price: z.number(),
  createdAt: z.string(),
  updatedAt: z.string()
});

// Product with store-specific data (quantity)
// Note: quantity is always present - for store-specific views it's the quantity in that store,
// for global views it's the total quantity across all stores
export const storeProductSchema = productSchema.extend({
  quantity: z.number().int()
});

export const productInputSchema = z.object({
  name: z.string().min(2).max(120),
  category: z.enum(productCategories),
  price: z.number().nonnegative().max(100000)
});

export const productUpdateSchema = productInputSchema.partial();

// Schema for adding a product to a store
export const addProductToStoreSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().nonnegative().max(100000).default(0)
});

// Schema for updating product quantity in a store
export const updateStoreProductSchema = z.object({
  quantity: z.number().int().nonnegative().max(100000)
});

export const storeIdParamsSchema = z.object({
  storeId: z.coerce.number().int().positive()
});

export const productIdParamsSchema = z.object({
  productId: z.coerce.number().int().positive()
});

export const storeSearchSchema = paginationQuerySchema.extend({
  search: z.string().trim().min(1).max(120).optional()
});

export const productListQuerySchema = paginationQuerySchema.extend({
  storeId: z.coerce.number().int().positive().optional(),
  excludeStore: z.coerce.number().int().positive().optional(),
  category: z.enum(productCategories).optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  inStock: z.enum(['true', 'false']).optional(),
  search: z.string().trim().min(1).max(160).optional(),
  sortBy: z.enum(['name', 'price', 'quantity', 'createdAt']).optional(),
  sortDirection: z.enum(['asc', 'desc']).optional()
});

export const storeMetricsSchema = z.object({
  productCount: z.number().int().nonnegative(),
  inventoryValue: z.number().nonnegative(),
  lowStockCount: z.number().int().nonnegative()
});

export const storeSummarySchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  location: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  metrics: storeMetricsSchema
});

export const storeDetailSchema = storeSummarySchema.extend({
  products: z.array(storeProductSchema)
});


