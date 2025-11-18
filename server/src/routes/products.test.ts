import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { FastifyInstance } from 'fastify';
import { buildServer } from '../config/server';

describe('Product Routes', () => {
  let server: FastifyInstance;
  let testProductId: number;
  let testStoreId: number;

  beforeAll(async () => {
    server = await buildServer();
    await server.ready();

    // Create a test store
    const storeResponse = await server.inject({
      method: 'POST',
      url: '/api/stores',
      payload: {
        name: 'Test Store',
        location: 'Test City'
      }
    });
    const storeData = JSON.parse(storeResponse.body);
    testStoreId = storeData.id;
  });

  afterAll(async () => {
    // Cleanup
    if (testStoreId) {
      await server.inject({
        method: 'DELETE',
        url: `/api/stores/${testStoreId}`
      });
    }
    await server.close();
  });

  describe('POST /api/products', () => {
    it('should create a product', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/products',
        payload: {
          name: 'Test Laptop',
          category: 'electronics',
          price: 999.99
        }
      });

      expect(response.statusCode).toBe(201);
      const data = JSON.parse(response.body);
      expect(data.name).toBe('Test Laptop');
      expect(data.category).toBe('electronics');
      expect(data.price).toBe(999.99);
      testProductId = data.id;
    });

    it('should return 400 for invalid input', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/products',
        payload: {
          name: 'T', // too short
          category: 'electronics',
          price: 999.99
        }
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('GET /api/products', () => {
    it('should list products', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/products'
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.data).toBeInstanceOf(Array);
      expect(data.meta).toBeDefined();
    });

    it('should filter products by category', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/products?category=electronics'
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.data.every((p: any) => p.category === 'electronics')).toBe(true);
    });

    it('should search products', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/products?search=Laptop'
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.data.length).toBeGreaterThan(0);
    });

    it('should exclude products from a specific store', async () => {
      // First add product to store
      await server.inject({
        method: 'POST',
        url: `/api/stores/${testStoreId}/products`,
        payload: {
          productId: testProductId,
          quantity: 10
        }
      });

      // Then query with excludeStore
      const response = await server.inject({
        method: 'GET',
        url: `/api/products?excludeStore=${testStoreId}`
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.data.every((p: any) => p.id !== testProductId)).toBe(true);
    });
  });

  describe('GET /api/products/:productId', () => {
    it('should get a product by id', async () => {
      const response = await server.inject({
        method: 'GET',
        url: `/api/products/${testProductId}`
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.id).toBe(testProductId);
    });

    it('should return 404 for non-existent product', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/products/999999'
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('PUT /api/products/:productId', () => {
    it('should update a product', async () => {
      const response = await server.inject({
        method: 'PUT',
        url: `/api/products/${testProductId}`,
        payload: {
          name: 'Updated Laptop',
          price: 1099.99
        }
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.name).toBe('Updated Laptop');
      expect(data.price).toBe(1099.99);
    });
  });

  describe('DELETE /api/products/:productId', () => {
    it('should delete a product', async () => {
      const response = await server.inject({
        method: 'DELETE',
        url: `/api/products/${testProductId}`
      });

      expect(response.statusCode).toBe(204);
    });
  });
});

