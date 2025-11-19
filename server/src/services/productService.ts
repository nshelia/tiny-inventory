import { and, asc, count, desc, eq, gt, gte, ilike, lte, sql } from 'drizzle-orm';

import { Database } from '../db';
import { ProductCategory, productCategories, products, storeProducts } from '../db/schema';
import { ProductDto, StoreProductDto } from '../types/domain';
import { buildPaginationMeta, normalizePagination } from '../utils/pagination';

export type ProductFilters = {
  page?: number | undefined;
  pageSize?: number | undefined;
  storeId?: number | undefined;
  excludeStore?: number | undefined;
  category?: ProductCategory | undefined;
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
  inStock?: boolean | undefined;
  search?: string | undefined;
  sortBy?: 'name' | 'price' | 'quantity' | 'createdAt' | undefined;
  sortDirection?: 'asc' | 'desc' | undefined;
};

export const PRODUCT_SORT_COLUMNS: Record<
  NonNullable<ProductFilters['sortBy']>,
  typeof products.name | typeof products.price | typeof products.createdAt
> = {
  name: products.name,
  price: products.price,
  createdAt: products.createdAt
};

const toPriceString = (value: number) => value.toFixed(2);

const toProductDto = (row: typeof products.$inferSelect): ProductDto => ({
  id: row.id,
  name: row.name,
  category: row.category,
  price: Number(row.price),
  createdAt: row.createdAt?.toISOString() ?? new Date().toISOString(),
  updatedAt: row.updatedAt?.toISOString() ?? new Date().toISOString()
});

const toStoreProductDto = (
  product: typeof products.$inferSelect,
  storeProduct: typeof storeProducts.$inferSelect
): StoreProductDto => ({
  ...toProductDto(product),
  quantity: storeProduct.quantity
});

export const listProducts = async (db: Database, filters: ProductFilters) => {
  const { limit, offset, page, pageSize } = normalizePagination({
    page: filters.page,
    pageSize: filters.pageSize,
    maxPageSize: 100
  });

  // If storeId is provided, we need to join with store_products and include quantity
  if (filters.storeId) {
    const conditions = [
      eq(storeProducts.storeId, filters.storeId),
      filters.category ? eq(products.category, filters.category) : undefined,
      filters.search ? ilike(products.name, `%${filters.search}%`) : undefined,
      typeof filters.minPrice === 'number' ? gte(products.price, toPriceString(filters.minPrice)) : undefined,
      typeof filters.maxPrice === 'number' ? lte(products.price, toPriceString(filters.maxPrice)) : undefined,
      typeof filters.inStock === 'boolean' 
        ? (filters.inStock ? gt(storeProducts.quantity, 0) : eq(storeProducts.quantity, 0))
        : undefined
    ].filter(Boolean);

    const whereClause = conditions.length ? and(...conditions) : undefined;

    // Count total matching products for this store
    const baseTotalQuery = db
      .select({ value: count() })
      .from(storeProducts)
      .innerJoin(products, eq(storeProducts.productId, products.id));
    const totalResult = await (whereClause ? baseTotalQuery.where(whereClause) : baseTotalQuery);
    const total = Number(totalResult[0]?.value ?? 0);

    // Determine sort column - for store products, we can also sort by quantity
    let order;
    if (filters.sortBy === 'quantity') {
      order = filters.sortDirection === 'desc' ? desc(storeProducts.quantity) : asc(storeProducts.quantity);
    } else {
      const sortColumn = PRODUCT_SORT_COLUMNS[filters.sortBy ?? 'name'];
      order = filters.sortDirection === 'desc' ? desc(sortColumn) : asc(sortColumn);
    }

    const baseDataQuery = db
      .select()
      .from(storeProducts)
      .innerJoin(products, eq(storeProducts.productId, products.id));
    
    const rows = await (whereClause ? baseDataQuery.where(whereClause) : baseDataQuery)
      .orderBy(order)
      .limit(limit)
      .offset(offset);

    return {
      data: rows.map(row => toStoreProductDto(row.products, row.store_products)),
      meta: buildPaginationMeta(page, pageSize, total)
    };
  }

  // Original logic for products without store filter
  const conditions = [
    filters.category ? eq(products.category, filters.category) : undefined,
    filters.search ? ilike(products.name, `%${filters.search}%`) : undefined,
    typeof filters.minPrice === 'number' ? gte(products.price, toPriceString(filters.minPrice)) : undefined,
    typeof filters.maxPrice === 'number' ? lte(products.price, toPriceString(filters.maxPrice)) : undefined
  ].filter(Boolean);

  const whereClause = conditions.length ? and(...conditions) : undefined;

  // If excludeStore is provided, we need to filter out products in that store
  let productsToExclude: Set<number> = new Set();
  if (filters.excludeStore) {
    const storeProductsResult = await db
      .select({ productId: storeProducts.productId })
      .from(storeProducts)
      .where(eq(storeProducts.storeId, filters.excludeStore));
    productsToExclude = new Set(storeProductsResult.map(sp => sp.productId));
  }

  const baseTotalQuery = db.select({ value: count() }).from(products);
  const totalResult = await (whereClause ? baseTotalQuery.where(whereClause) : baseTotalQuery);
  let total = Number(totalResult[0]?.value ?? 0);

  const sortColumn = PRODUCT_SORT_COLUMNS[filters.sortBy ?? 'name'];
  const order =
    filters.sortDirection === 'desc'
      ? desc(sortColumn)
      : asc(sortColumn);

  const baseDataQuery = db.select().from(products);
  let rows = await (whereClause ? baseDataQuery.where(whereClause) : baseDataQuery)
    .orderBy(order)
    .limit(limit)
    .offset(offset);

  // Filter out excluded products if needed
  if (productsToExclude.size > 0) {
    rows = rows.filter(row => !productsToExclude.has(row.id));
    // Adjust total to exclude products in the specified store
    total = total - productsToExclude.size;
  }

  // Fetch aggregated quantities across all stores for each product
  const productIds = rows.map(row => row.id);
  const quantitiesMap = new Map<number, number>();
  
  if (productIds.length > 0) {
    const quantityResults = await db
      .select({
        productId: storeProducts.productId,
        totalQuantity: sql<number>`CAST(SUM(${storeProducts.quantity}) AS INTEGER)`
      })
      .from(storeProducts)
      .where(sql`${storeProducts.productId} IN (${sql.join(productIds.map(id => sql`${id}`), sql`, `)})`)
      .groupBy(storeProducts.productId);
    
    quantityResults.forEach(result => {
      quantitiesMap.set(result.productId, result.totalQuantity);
    });
  }

  return {
    data: rows.map(row => ({
      ...toProductDto(row),
      quantity: quantitiesMap.get(row.id) ?? 0
    })),
    meta: buildPaginationMeta(page, pageSize, total)
  };
};

export const getProductById = async (db: Database, id: number) => {
  const row = await db.query.products.findFirst({
    where: eq(products.id, id)
  });
  return row ? toProductDto(row) : null;
};

export type ProductInput = {
  name: string;
  category: ProductCategory;
  price: number;
};

export type ProductUpdateInput = {
  name?: string | undefined;
  category?: ProductCategory | undefined;
  price?: number | undefined;
};

export const createProduct = async (db: Database, input: ProductInput) => {
  const [created] = await db
    .insert(products)
    .values({
      ...input,
      price: toPriceString(input.price)
    })
    .returning();

  if (!created) {
    throw new Error('Failed to create product');
  }

  return toProductDto(created);
};

export const updateProduct = async (db: Database, id: number, input: ProductUpdateInput) => {
  const updatePayload: Partial<typeof products.$inferInsert> = {
    updatedAt: new Date()
  };

  if (typeof input.name === 'string') updatePayload.name = input.name;
  if (typeof input.category === 'string') updatePayload.category = input.category;
  if (typeof input.price === 'number') updatePayload.price = toPriceString(input.price);

  const [updated] = await db
    .update(products)
    .set(updatePayload)
    .where(eq(products.id, id))
    .returning();

  if (!updated) {
    return null;
  }

  return toProductDto(updated);
};

export const deleteProduct = async (db: Database, id: number) => {
  const deleted = await db.delete(products).where(eq(products.id, id)).returning({ id: products.id });
  return deleted.length > 0;
};

// Store-specific product operations
export const addProductToStore = async (
  db: Database,
  storeId: number,
  productId: number,
  quantity: number = 0
) => {
  const [created] = await db
    .insert(storeProducts)
    .values({
      storeId,
      productId,
      quantity
    })
    .returning();

  if (!created) {
    throw new Error('Failed to add product to store');
  }

  const productRow = await db.query.products.findFirst({
    where: eq(products.id, productId)
  });
  
  if (!productRow) {
    throw new Error('Product not found after insertion');
  }

  return toStoreProductDto(productRow, created);
};

export const updateStoreProductQuantity = async (
  db: Database,
  storeId: number,
  productId: number,
  quantity: number
) => {
  const [updated] = await db
    .update(storeProducts)
    .set({
      quantity,
      updatedAt: new Date()
    })
    .where(and(eq(storeProducts.storeId, storeId), eq(storeProducts.productId, productId)))
    .returning();

  if (!updated) {
    return null;
  }

  const productRow = await db.query.products.findFirst({
    where: eq(products.id, productId)
  });
  
  if (!productRow) {
    return null;
  }

  return toStoreProductDto(productRow, updated);
};

export const removeProductFromStore = async (
  db: Database,
  storeId: number,
  productId: number
) => {
  const deleted = await db
    .delete(storeProducts)
    .where(and(eq(storeProducts.storeId, storeId), eq(storeProducts.productId, productId)))
    .returning({ storeId: storeProducts.storeId, productId: storeProducts.productId });
  return deleted.length > 0;
};

export const getStoreProduct = async (db: Database, storeId: number, productId: number) => {
  const result = await db
    .select()
    .from(storeProducts)
    .innerJoin(products, eq(storeProducts.productId, products.id))
    .where(and(eq(storeProducts.storeId, storeId), eq(storeProducts.productId, productId)))
    .limit(1);

  if (!result[0]) {
    return null;
  }

  return toStoreProductDto(result[0].products, result[0].store_products);
};


