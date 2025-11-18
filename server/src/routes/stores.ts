import { FastifyInstance } from 'fastify';
import { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import {
  addProductToStoreSchema,
  paginationMetaSchema,
  productIdParamsSchema,
  productListQuerySchema,
  productSchema,
  storeDetailSchema,
  storeIdParamsSchema,
  storeInputSchema,
  storeMetricsSchema,
  storeProductSchema,
  storeSearchSchema,
  storeSummarySchema,
  updateStoreProductSchema
} from './schemas';
import {
  createStore,
  deleteStore,
  getStoreById,
  getStoreProducts,
  listStores,
  updateStore
} from '../services/storeService';
import {
  addProductToStore,
  getProductById,
  listProducts,
  removeProductFromStore,
  updateStoreProductQuantity
} from '../services/productService';

export default async function storeRoutes(app: FastifyInstance) {
  const server = app.withTypeProvider<ZodTypeProvider>();

  const paginatedStoresSchema = z.object({
    data: z.array(storeSummarySchema),
    meta: paginationMetaSchema
  });

  server.get(
    '/',
    {
      schema: {
        summary: 'List stores',
        querystring: storeSearchSchema,
        response: {
          200: paginatedStoresSchema
        }
      }
    },
    async (request) => {
      const { search, page, pageSize } = request.query;
      const result = await listStores(request.server.db, { search, page, pageSize });
      return {
        data: result.data,
        meta: result.meta
      };
    }
  );

  server.get(
    '/:storeId',
    {
      schema: {
        summary: 'Get store by id',
        params: storeIdParamsSchema,
        response: {
          200: storeDetailSchema
        }
      }
    },
    async (request, reply) => {
      const store = await getStoreById(request.server.db, request.params.storeId);
      if (!store) {
        return reply.notFound('Store not found');
      }
      return store;
    }
  );

  server.get(
    '/:storeId/metrics',
    {
      schema: {
        summary: 'Aggregated inventory metrics for a store',
        params: storeIdParamsSchema,
        response: {
          200: storeMetricsSchema
        }
      }
    },
    async (request, reply) => {
      const store = await getStoreById(request.server.db, request.params.storeId);
      if (!store) {
        return reply.notFound('Store not found');
      }
      return store.metrics;
    }
  );

  server.get(
    '/:storeId/products',
    {
      schema: {
        summary: 'List products for a store',
        params: storeIdParamsSchema,
        querystring: productListQuerySchema.pick({ page: true, pageSize: true }),
        response: {
          200: z.object({
            data: z.array(storeProductSchema),
            meta: paginationMetaSchema
          })
        }
      }
    },
    async (request, reply) => {
      const { storeId } = request.params;
      const store = await getStoreById(request.server.db, storeId);
      if (!store) {
        return reply.notFound('Store not found');
      }
      const result = await getStoreProducts(request.server.db, storeId, request.query.page, request.query.pageSize);
      return result;
    }
  );

  server.get(
    '/:storeId/available-products',
    {
      schema: {
        summary: 'List products available to add to a store (products not yet in this store)',
        params: storeIdParamsSchema,
        querystring: productListQuerySchema.pick({ 
          page: true, 
          pageSize: true, 
          category: true, 
          search: true,
          minPrice: true,
          maxPrice: true
        }),
        response: {
          200: z.object({
            data: z.array(productSchema),
            meta: paginationMetaSchema
          })
        }
      }
    },
    async (request, reply) => {
      const { storeId } = request.params;
      const store = await getStoreById(request.server.db, storeId);
      if (!store) {
        return reply.notFound('Store not found');
      }
      
      // Get all products with filters applied
      const result = await listProducts(request.server.db, {
        ...request.query,
        page: request.query.page,
        pageSize: request.query.pageSize
      });
      
      // Filter out products that are already in this store
      const storeProductIds = new Set(store.products.map(p => p.id));
      const availableProducts = result.data.filter(p => !storeProductIds.has(p.id));
      
      return {
        data: availableProducts,
        meta: {
          ...result.meta,
          total: availableProducts.length,
          totalPages: Math.ceil(availableProducts.length / (request.query.pageSize || 10))
        }
      };
    }
  );

  server.post(
    '/',
    {
      schema: {
        summary: 'Create store',
        body: storeInputSchema,
        response: {
          201: storeDetailSchema
        }
      }
    },
    async (request, reply) => {
      const store = await createStore(request.server.db, request.body);
      return reply.code(201).send(store);
    }
  );

  server.put(
    '/:storeId',
    {
      schema: {
        summary: 'Update store',
        params: storeIdParamsSchema,
        body: storeInputSchema,
        response: {
          200: storeDetailSchema
        }
      }
    },
    async (request, reply) => {
      const store = await updateStore(request.server.db, request.params.storeId, request.body);
      if (!store) {
        return reply.notFound('Store not found');
      }
      return store;
    }
  );

  server.delete(
    '/:storeId',
    {
      schema: {
        summary: 'Delete store',
        params: storeIdParamsSchema,
        response: {
          204: z.null()
        }
      }
    },
    async (request, reply) => {
      const deleted = await deleteStore(request.server.db, request.params.storeId);
      if (!deleted) {
        return reply.notFound('Store not found');
      }
      return reply.status(204).send();
    }
  );

  // Add product to store
  server.post(
    '/:storeId/products',
    {
      schema: {
        summary: 'Add a product to a store',
        params: storeIdParamsSchema,
        body: addProductToStoreSchema,
        response: {
          201: storeProductSchema
        }
      }
    },
    async (request, reply) => {
      const { storeId } = request.params;
      const { productId, quantity } = request.body;

      // Check if store exists
      const store = await getStoreById(request.server.db, storeId);
      if (!store) {
        return reply.notFound('Store not found');
      }

      // Check if product exists
      const product = await getProductById(request.server.db, productId);
      if (!product) {
        return reply.notFound('Product not found');
      }

      // Check if product is already in store
      if (store.products.some(p => p.id === productId)) {
        return reply.badRequest('Product already exists in this store');
      }

      const storeProduct = await addProductToStore(request.server.db, storeId, productId, quantity);
      return reply.code(201).send(storeProduct);
    }
  );

  // Update product quantity in a store
  server.patch(
    '/:storeId/products/:productId',
    {
      schema: {
        summary: 'Update product quantity in a store',
        params: z.object({
          storeId: z.coerce.number().int().positive(),
          productId: z.coerce.number().int().positive()
        }),
        body: updateStoreProductSchema,
        response: {
          200: storeProductSchema
        }
      }
    },
    async (request, reply) => {
      const { storeId, productId } = request.params;
      const { quantity } = request.body;

      const storeProduct = await updateStoreProductQuantity(
        request.server.db,
        storeId,
        productId,
        quantity
      );

      if (!storeProduct) {
        return reply.notFound('Product not found in this store');
      }

      return storeProduct;
    }
  );

  // Remove product from store
  server.delete(
    '/:storeId/products/:productId',
    {
      schema: {
        summary: 'Remove a product from a store',
        params: z.object({
          storeId: z.coerce.number().int().positive(),
          productId: z.coerce.number().int().positive()
        }),
        response: {
          204: z.null()
        }
      }
    },
    async (request, reply) => {
      const { storeId, productId } = request.params;

      const deleted = await removeProductFromStore(request.server.db, storeId, productId);
      if (!deleted) {
        return reply.notFound('Product not found in this store');
      }

      return reply.status(204).send();
    }
  );
}


