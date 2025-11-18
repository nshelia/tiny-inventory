import { FastifyInstance } from 'fastify';
import { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import {
  paginationMetaSchema,
  productListQuerySchema,
  productSchema,
  storeDetailSchema,
  storeIdParamsSchema,
  storeInputSchema,
  storeMetricsSchema,
  storeSearchSchema,
  storeSummarySchema
} from './schemas';
import {
  createStore,
  deleteStore,
  getStoreById,
  getStoreProducts,
  listStores,
  updateStore
} from '../services/storeService';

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
      const result = await getStoreProducts(request.server.db, storeId, request.query.page, request.query.pageSize);
      return result;
    }
  );

  server.get(
    '/:storeId/available-products',
    {
      schema: {
        summary: 'List products available to add to a store (products from other stores)',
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
      
      // Get all products NOT in this store with filters applied
      const { listProducts } = await import('../services/productService.js');
      const result = await listProducts(request.server.db, {
        ...request.query,
        page: request.query.page,
        pageSize: request.query.pageSize
      });
      
      // Filter out products that are already in this store
      const availableProducts = result.data.filter((p: { storeId: number }) => p.storeId !== storeId);
      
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
}


