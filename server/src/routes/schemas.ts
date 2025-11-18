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
  totalPages: z.number().int().min(1),
  hasNext: z.boolean(),
  hasPrevious: z.boolean()
});

export const storeInputSchema = z.object({
  name: z.string().min(2).max(120),
  location: z.string().min(2).max(160)
});

export const productSchema = z.object({
  id: z.number().int().positive(),
  storeId: z.number().int().positive(),
  name: z.string(),
  category: z.enum(productCategories),
  price: z.number(),
  quantity: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string()
});

export const productInputSchema = productSchema
  .pick({
    storeId: true,
    name: true,
    category: true,
    price: true,
    quantity: true
  })
  .extend({
    price: z.number().nonnegative().max(100000),
    quantity: z.number().int().nonnegative().max(100000)
  });

export const productUpdateSchema = productInputSchema.partial().extend({
  storeId: z.number().int().positive().optional()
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
  storeId: z.number().int().positive().optional(),
  category: z.enum(productCategories).optional(),
  minPrice: z.number().nonnegative().optional(),
  maxPrice: z.number().nonnegative().optional(),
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
  products: z.array(productSchema)
});


