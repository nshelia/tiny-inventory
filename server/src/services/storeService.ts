import { and, asc, count, eq, ilike, sql } from 'drizzle-orm';

import { Database } from '../db';
import { products, stores } from '../db/schema';
import { ProductDto, StoreDetail, StoreSummary } from '../types/domain';
import { buildPaginationMeta, normalizePagination } from '../utils/pagination';
import { listProducts } from './productService';

export const LOW_STOCK_THRESHOLD = 10;

const toStoreDto = (
  row: typeof stores.$inferSelect,
  metrics: { productCount: number; inventoryValue: number; lowStockCount: number }
): StoreSummary => ({
  id: row.id,
  name: row.name,
  location: row.location,
  createdAt: row.createdAt?.toISOString() ?? new Date().toISOString(),
  updatedAt: row.updatedAt?.toISOString() ?? new Date().toISOString(),
  metrics
});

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

const buildMetricsSelect = () => ({
  productCount: sql<number>`COUNT(${products.id})`.mapWith(Number),
  inventoryValue: sql<number>`COALESCE(SUM(${products.price}::numeric * ${products.quantity}), 0)::float8`.mapWith(Number),
  lowStockCount: sql<number>`COALESCE(SUM(CASE WHEN ${products.quantity} < ${LOW_STOCK_THRESHOLD} THEN 1 ELSE 0 END), 0)`.mapWith(
    Number
  )
});

export type StoreFilters = {
  page?: number | undefined;
  pageSize?: number | undefined;
  search?: string | undefined;
};

export const listStores = async (db: Database, filters: StoreFilters) => {
  const { limit, offset, page, pageSize } = normalizePagination({
    page: filters.page,
    pageSize: filters.pageSize,
    maxPageSize: 50
  });

  const conditions = filters.search ? [ilike(stores.name, `%${filters.search}%`)] : [];
  const whereClause = conditions.length ? and(...conditions) : undefined;

  const baseTotalQuery = db.select({ value: count() }).from(stores);
  const totalResult = await (whereClause ? baseTotalQuery.where(whereClause) : baseTotalQuery);
  const total = Number(totalResult[0]?.value ?? 0);

  const baseStoreQuery = db
    .select({
      id: stores.id,
      name: stores.name,
      location: stores.location,
      createdAt: stores.createdAt,
      updatedAt: stores.updatedAt,
      ...buildMetricsSelect()
    })
    .from(stores)
    .leftJoin(products, eq(products.storeId, stores.id));

  const rows = await (whereClause ? baseStoreQuery.where(whereClause) : baseStoreQuery)
    .groupBy(stores.id)
    .orderBy(asc(stores.name))
    .limit(limit)
    .offset(offset);
  const data: StoreSummary[] = rows.map((row) =>
    toStoreDto(
      {
        id: row.id,
        name: row.name,
        location: row.location,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt
      },
      {
        productCount: row.productCount ?? 0,
        inventoryValue: row.inventoryValue ?? 0,
        lowStockCount: row.lowStockCount ?? 0
      }
    )
  );

  return {
    data,
    meta: buildPaginationMeta(page, pageSize, total)
  };
};

export const getStoreById = async (db: Database, id: number): Promise<StoreDetail | null> => {
  const storeRow = await db.query.stores.findFirst({
    where: eq(stores.id, id)
  });

  if (!storeRow) {
    return null;
  }

  const metricsRow = await db
    .select({ ...buildMetricsSelect() })
    .from(stores)
    .leftJoin(products, eq(products.storeId, stores.id))
    .where(eq(stores.id, id))
    .groupBy(stores.id);

  const metrics = metricsRow[0] ?? { productCount: 0, inventoryValue: 0, lowStockCount: 0 };

  const productRows = await db
    .select()
    .from(products)
    .where(eq(products.storeId, id))
    .orderBy(asc(products.name));

  return {
    ...toStoreDto(storeRow, {
      productCount: metrics.productCount ?? 0,
      inventoryValue: metrics.inventoryValue ?? 0,
      lowStockCount: metrics.lowStockCount ?? 0
    }),
    products: productRows.map(toProductDto)
  };
};

export type StoreInput = {
  name: string;
  location: string;
};

export const createStore = async (db: Database, input: StoreInput) => {
  const [created] = await db
    .insert(stores)
    .values(input)
    .returning();

  if (!created) {
    throw new Error('Failed to create store');
  }

  const store = await getStoreById(db, created.id);
  if (!store) {
    throw new Error('Failed to load created store');
  }

  return store;
};

export const updateStore = async (db: Database, id: number, input: StoreInput) => {
  const [updated] = await db
    .update(stores)
    .set({
      ...input,
      updatedAt: new Date()
    })
    .where(eq(stores.id, id))
    .returning();

  return updated ? getStoreById(db, updated.id) : null;
};

export const deleteStore = async (db: Database, id: number) => {
  const deleted = await db.delete(stores).where(eq(stores.id, id)).returning({ id: stores.id });
  return deleted.length > 0;
};

export const getStoreProducts = async (db: Database, storeId: number, page?: number, pageSize?: number) => {
  return listProducts(db, { storeId, page, pageSize, sortBy: 'name' });
};


