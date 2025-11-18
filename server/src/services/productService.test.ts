import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Client } from 'pg';
import { products, stores, storeProducts } from '../db/schema';
import {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  addProductToStore,
  updateStoreProductQuantity,
  removeProductFromStore
} from './productService';

describe('ProductService', () => {
  let client: Client;
  let db: ReturnType<typeof drizzle>;
  let testStoreId: number;
  let testProductId: number;

  beforeAll(async () => {
    client = new Client({
      connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/inventory'
    });
    await client.connect();
    db = drizzle(client);

    // Create a test store
    const [store] = await db
      .insert(stores)
      .values({ name: 'Test Store', location: 'Test Location' })
      .returning();
    testStoreId = store.id;
  });

  afterAll(async () => {
    // Cleanup
    if (testProductId) {
      await db.delete(storeProducts).where().execute();
      await db.delete(products).where().execute();
    }
    if (testStoreId) {
      await db.delete(stores).where().execute();
    }
    await client.end();
  });

  describe('createProduct', () => {
    it('should create a product', async () => {
      const input = {
        name: 'Test Product',
        category: 'electronics' as const,
        price: 99.99
      };

      const product = await createProduct(db, input);
      testProductId = product.id;

      expect(product).toBeDefined();
      expect(product.name).toBe(input.name);
      expect(product.category).toBe(input.category);
      expect(product.price).toBe(input.price);
    });
  });

  describe('listProducts', () => {
    it('should list products with pagination', async () => {
      const result = await listProducts(db, { page: 1, pageSize: 10 });

      expect(result).toBeDefined();
      expect(result.data).toBeInstanceOf(Array);
      expect(result.meta).toBeDefined();
      expect(result.meta.page).toBe(1);
    });

    it('should filter products by category', async () => {
      const result = await listProducts(db, {
        category: 'electronics',
        page: 1,
        pageSize: 10
      });

      expect(result.data.every((p) => p.category === 'electronics')).toBe(true);
    });

    it('should search products by name', async () => {
      const result = await listProducts(db, {
        search: 'Test',
        page: 1,
        pageSize: 10
      });

      expect(result.data.some((p) => p.name.includes('Test'))).toBe(true);
    });

    it('should filter products by price range', async () => {
      const result = await listProducts(db, {
        minPrice: 50,
        maxPrice: 150,
        page: 1,
        pageSize: 10
      });

      expect(result.data.every((p) => p.price >= 50 && p.price <= 150)).toBe(true);
    });

    it('should exclude products from a specific store', async () => {
      // Add product to store first
      await addProductToStore(db, testStoreId, testProductId, 10);

      // Query with excludeStore
      const result = await listProducts(db, {
        excludeStore: testStoreId,
        page: 1,
        pageSize: 10
      });

      expect(result.data.every((p) => p.id !== testProductId)).toBe(true);
    });
  });

  describe('getProductById', () => {
    it('should get a product by id', async () => {
      const product = await getProductById(db, testProductId);

      expect(product).toBeDefined();
      expect(product?.id).toBe(testProductId);
    });

    it('should return null for non-existent product', async () => {
      const product = await getProductById(db, 999999);

      expect(product).toBeNull();
    });
  });

  describe('updateProduct', () => {
    it('should update a product', async () => {
      const updated = await updateProduct(db, testProductId, {
        name: 'Updated Product',
        price: 149.99
      });

      expect(updated).toBeDefined();
      expect(updated?.name).toBe('Updated Product');
      expect(updated?.price).toBe(149.99);
    });
  });

  describe('Store-specific operations', () => {
    it('should add product to store', async () => {
      const storeProduct = await addProductToStore(db, testStoreId, testProductId, 5);

      expect(storeProduct).toBeDefined();
      expect(storeProduct.quantity).toBe(5);
    });

    it('should update product quantity in store', async () => {
      const updated = await updateStoreProductQuantity(db, testStoreId, testProductId, 15);

      expect(updated).toBeDefined();
      expect(updated?.quantity).toBe(15);
    });

    it('should remove product from store', async () => {
      const removed = await removeProductFromStore(db, testStoreId, testProductId);

      expect(removed).toBe(true);
    });
  });

  describe('deleteProduct', () => {
    it('should delete a product', async () => {
      const deleted = await deleteProduct(db, testProductId);

      expect(deleted).toBe(true);

      const product = await getProductById(db, testProductId);
      expect(product).toBeNull();
    });
  });
});

