import { and, asc, count, desc, eq, gt, gte, ilike, lte } from 'drizzle-orm';

import { Database } from '../db';
import { ProductCategory, productCategories, products } from '../db/schema';
import { ProductDto } from '../types/domain';
import { buildPaginationMeta, normalizePagination } from '../utils/pagination';

export type ProductFilters = {
  page?: number | undefined;
  pageSize?: number | undefined;
  storeId?: number | undefined;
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
  typeof products.name | typeof products.price | typeof products.quantity | typeof products.createdAt
> = {
  name: products.name,
  price: products.price,
  quantity: products.quantity,
  createdAt: products.createdAt
};

const toPriceString = (value: number) => value.toFixed(2);

const toProductDto = (row: typeof products.$inferSelect): ProductDto => ({
  id: row.id,
  storeId: row.storeId,
  name: row.name,
  category: row.category,
  price: Number(row.price),
  quantity: row.quantity,
  createdAt: row.createdAt?.toISOString() ?? new Date().toISOString(),
  updatedAt: row.updatedAt?.toISOString() ?? new Date().toISOString()
});

export const listProducts = async (db: Database, filters: ProductFilters) => {
  const { limit, offset, page, pageSize } = normalizePagination({
    page: filters.page,
    pageSize: filters.pageSize,
    maxPageSize: 100
  });

  const conditions = [
    filters.storeId ? eq(products.storeId, filters.storeId) : undefined,
    filters.category ? eq(products.category, filters.category) : undefined,
    filters.search ? ilike(products.name, `%${filters.search}%`) : undefined,
    typeof filters.minPrice === 'number' ? gte(products.price, toPriceString(filters.minPrice)) : undefined,
    typeof filters.maxPrice === 'number' ? lte(products.price, toPriceString(filters.maxPrice)) : undefined,
    filters.inStock === true ? gt(products.quantity, 0) : undefined,
    filters.inStock === false ? eq(products.quantity, 0) : undefined
  ].filter(Boolean);

  const whereClause = conditions.length ? and(...conditions) : undefined;

  const baseTotalQuery = db.select({ value: count() }).from(products);
  const totalResult = await (whereClause ? baseTotalQuery.where(whereClause) : baseTotalQuery);
  const total = Number(totalResult[0]?.value ?? 0);

  const sortColumn = PRODUCT_SORT_COLUMNS[filters.sortBy ?? 'name'];
  const order =
    filters.sortDirection === 'desc'
      ? desc(sortColumn)
      : asc(sortColumn);

  const baseDataQuery = db.select().from(products);
  const rows = await (whereClause ? baseDataQuery.where(whereClause) : baseDataQuery)
    .orderBy(order)
    .limit(limit)
    .offset(offset);

  return {
    data: rows.map(toProductDto),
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
  storeId: number;
  name: string;
  category: ProductCategory;
  price: number;
  quantity: number;
};

export type ProductUpdateInput = {
  storeId?: number | undefined;
  name?: string | undefined;
  category?: ProductCategory | undefined;
  price?: number | undefined;
  quantity?: number | undefined;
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
  if (typeof input.quantity === 'number') updatePayload.quantity = input.quantity;
  if (typeof input.storeId === 'number') updatePayload.storeId = input.storeId;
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


