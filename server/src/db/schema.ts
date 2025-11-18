import {
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp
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

export const products = pgTable(
  'products',
  {
    id: serial('id').primaryKey(),
    storeId: integer('store_id')
      .notNull()
      .references(() => stores.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    category: productCategoryEnum('category').default('other').notNull(),
    price: numeric('price', { precision: 10, scale: 2 }).default('0').notNull(),
    quantity: integer('quantity').default(0).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
  },
  (table) => ({
    storeIdx: index('products_store_idx').on(table.storeId),
    categoryIdx: index('products_category_idx').on(table.category)
  })
);

export const storeRelations = relations(stores, ({ many }) => ({
  products: many(products)
}));

export const productRelations = relations(products, ({ one }) => ({
  store: one(stores, {
    fields: [products.storeId],
    references: [stores.id]
  })
}));

