import {
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  unique
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const productCategoryEnum = pgEnum('product_category', [
  'grocery',
  'electronics',
  'apparel',
  'home',
  'other'
]);
export const productCategories = productCategoryEnum.enumValues;
export type ProductCategory = (typeof productCategories)[number];

export const stores = pgTable('stores', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  location: text('location').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
});

// Products table - master product data
export const products = pgTable(
  'products',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull(),
    category: productCategoryEnum('category').default('other').notNull(),
    price: numeric('price', { precision: 10, scale: 2 }).default('0').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => ({
    categoryIdx: index('products_category_idx').on(table.category),
    nameIdx: index('products_name_idx').on(table.name)
  })
);

// Junction table for many-to-many relationship between stores and products
export const storeProducts = pgTable(
  'store_products',
  {
    storeId: integer('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    quantity: integer('quantity').default(0).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => ({
    pk: primaryKey({ columns: [table.storeId, table.productId] }),
    storeIdx: index('store_products_store_idx').on(table.storeId),
    productIdx: index('store_products_product_idx').on(table.productId)
  })
);

export const storeRelations = relations(stores, ({ many }) => ({
  storeProducts: many(storeProducts)
}));

export const productRelations = relations(products, ({ many }) => ({
  storeProducts: many(storeProducts)
}));

export const storeProductRelations = relations(storeProducts, ({ one }) => ({
  store: one(stores, {
    fields: [storeProducts.storeId],
    references: [stores.id]
  }),
  product: one(products, {
    fields: [storeProducts.productId],
    references: [products.id]
  })
}));

