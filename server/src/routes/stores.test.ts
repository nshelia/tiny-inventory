import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { FastifyInstance } from 'fastify';
import { buildServer } from '../config/server';

describe('Store Routes', () => {
  let server: FastifyInstance;
  let testStoreId: number;
  let testProductId: number;

  beforeAll(async () => {
    server = await buildServer();
    await server.ready();
  });

  afterAll(async () => {
    await server.close();
  });

  describe('POST /api/stores', () => {
    it('should create a store', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/stores',
        payload: {
          name: 'Downtown Store',
          location: 'New York, NY'
        }
      });

      expect(response.statusCode).toBe(201);
      const data = JSON.parse(response.body);
      expect(data.name).toBe('Downtown Store');
      expect(data.location).toBe('New York, NY');
      expect(data.metrics).toBeDefined();
      testStoreId = data.id;
    });

    it('should return 400 for invalid input', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/stores',
        payload: {
          name: 'D', // too short
          location: 'New York'
        }
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('GET /api/stores', () => {
    it('should list stores', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/stores'
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.data).toBeInstanceOf(Array);
      expect(data.meta).toBeDefined();
    });

    it('should search stores by name', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/stores?search=Downtown'
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.data.length).toBeGreaterThan(0);
    });
  });

  describe('GET /api/stores/:storeId', () => {
    it('should get a store by id', async () => {
      const response = await server.inject({
        method: 'GET',
        url: `/api/stores/${testStoreId}`
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.id).toBe(testStoreId);
      expect(data.products).toBeInstanceOf(Array);
    });

    it('should return 404 for non-existent store', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/stores/999999'
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('PUT /api/stores/:storeId', () => {
    it('should update a store', async () => {
      const response = await server.inject({
        method: 'PUT',
        url: `/api/stores/${testStoreId}`,
        payload: {
          name: 'Updated Store',
          location: 'Brooklyn, NY'
        }
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.name).toBe('Updated Store');
      expect(data.location).toBe('Brooklyn, NY');
    });
  });

  describe('Store Products', () => {
    beforeAll(async () => {
      // Create a product
      const response = await server.inject({
        method: 'POST',
        url: '/api/products',
        payload: {
          name: 'Store Test Product',
          category: 'grocery',
          price: 9.99
        }
      });
      const data = JSON.parse(response.body);
      testProductId = data.id;
    });

    it('should add a product to store', async () => {
      const response = await server.inject({
        method: 'POST',
        url: `/api/stores/${testStoreId}/products`,
        payload: {
          productId: testProductId,
          quantity: 50
        }
      });

      expect(response.statusCode).toBe(201);
      const data = JSON.parse(response.body);
      expect(data.quantity).toBe(50);
    });

    it('should not add duplicate product to store', async () => {
      const response = await server.inject({
        method: 'POST',
        url: `/api/stores/${testStoreId}/products`,
        payload: {
          productId: testProductId,
          quantity: 10
        }
      });

      expect(response.statusCode).toBe(400);
    });

    it('should update product quantity in store', async () => {
      const response = await server.inject({
        method: 'PATCH',
        url: `/api/stores/${testStoreId}/products/${testProductId}`,
        payload: {
          quantity: 75
        }
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.quantity).toBe(75);
    });

    it('should get store products', async () => {
      const response = await server.inject({
        method: 'GET',
        url: `/api/stores/${testStoreId}/products`
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.data).toBeInstanceOf(Array);
      expect(data.data.length).toBeGreaterThan(0);
    });

    it('should remove product from store', async () => {
      const response = await server.inject({
        method: 'DELETE',
        url: `/api/stores/${testStoreId}/products/${testProductId}`
      });

      expect(response.statusCode).toBe(204);
    });
  });

  describe('GET /api/stores/:storeId/metrics', () => {
    it('should get store metrics', async () => {
      const response = await server.inject({
        method: 'GET',
        url: `/api/stores/${testStoreId}/metrics`
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.productCount).toBeDefined();
      expect(data.inventoryValue).toBeDefined();
      expect(data.lowStockCount).toBeDefined();
    });
  });

  describe('DELETE /api/stores/:storeId', () => {
    it('should delete a store', async () => {
      const response = await server.inject({
        method: 'DELETE',
        url: `/api/stores/${testStoreId}`
      });

      expect(response.statusCode).toBe(204);
    });
  });
});

