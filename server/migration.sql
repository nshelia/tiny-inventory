-- Migration: Refactor to Many-to-Many relationship between Stores and Products
-- This allows products to exist in multiple stores simultaneously
-- 
-- WARNING: This migration will drop all existing data. 
-- For development purposes only. Run this with: psql -d tiny_inventory -f migration.sql

-- Step 1: Drop existing tables
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS stores CASCADE;

-- Step 2: Recreate stores table (unchanged)
CREATE TABLE stores (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  location TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Step 3: Create products table without store_id
CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  category product_category NOT NULL DEFAULT 'other',
  price NUMERIC(10, 2) NOT NULL DEFAULT '0',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX products_category_idx ON products(category);
CREATE INDEX products_name_idx ON products(name);

-- Step 4: Create junction table for many-to-many relationship
CREATE TABLE store_products (
  store_id INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  PRIMARY KEY (store_id, product_id)
);

CREATE INDEX store_products_store_idx ON store_products(store_id);
CREATE INDEX store_products_product_idx ON store_products(product_id);

-- Migration complete!
-- Run your seed script to populate with test data.

