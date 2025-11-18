import { FastifyInstance } from 'fastify';
import { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import {
  paginationMetaSchema,
  productIdParamsSchema,
  productInputSchema,
  productListQuerySchema,
  productSchema,
  productUpdateSchema
} from './schemas';
import { stores } from '../db/schema';
import {
  createProduct,
  deleteProduct,
  getProductById,
  listProducts,
  updateProduct
} from '../services/productService';
import { eq } from 'drizzle-orm';

const paginatedProductsSchema = z.object({
  data: z.array(productSchema),
  meta: paginationMetaSchema
});

export default async function productRoutes(app: FastifyInstance) {
  const server = app.withTypeProvider<ZodTypeProvider>();

  server.get(
    '/',
    {
      schema: {
        summary: 'List products across stores',
        querystring: productListQuerySchema,
        response: {
          200: paginatedProductsSchema
        }
      }
    },
    async (request) => {
      const { inStock, ...rest } = request.query;
      const filters = {
        ...rest,
        inStock: inStock === undefined ? undefined : inStock === 'true'
      };
      const result = await listProducts(request.server.db, filters);
      return result;
    }
  );

  server.get(
    '/:productId',
    {
      schema: {
        summary: 'Get a product by id',
        params: productIdParamsSchema,
        response: {
          200: productSchema
        }
      }
    },
    async (request, reply) => {
      const product = await getProductById(request.server.db, request.params.productId);
      if (!product) {
        return reply.notFound('Product not found');
      }
      return product;
    }
  );

  server.post(
    '/',
    {
      schema: {
        summary: 'Create product',
        body: productInputSchema,
        response: {
          201: productSchema
        }
      }
    },
    async (request, reply) => {
      const storeExists = await request.server.db.query.stores.findFirst({
        where: eq(stores.id, request.body.storeId)
      });
      if (!storeExists) {
        return reply.badRequest('Store does not exist');
      }

      const product = await createProduct(request.server.db, request.body);
      return reply.code(201).send(product);
    }
  );

  server.put(
    '/:productId',
    {
      schema: {
        summary: 'Update product',
        params: productIdParamsSchema,
        body: productUpdateSchema,
        response: {
          200: productSchema
        }
      }
    },
    async (request, reply) => {
      if (request.body.storeId) {
        const storeExists = await request.server.db.query.stores.findFirst({
          where: eq(stores.id, request.body.storeId)
        });
        if (!storeExists) {
          return reply.badRequest('Store does not exist');
        }
      }

      const product = await updateProduct(request.server.db, request.params.productId, request.body);
      if (!product) {
        return reply.notFound('Product not found');
      }
      return product;
    }
  );

  server.delete(
    '/:productId',
    {
      schema: {
        summary: 'Delete product',
        params: productIdParamsSchema,
        response: {
          204: z.null()
        }
      }
    },
    async (request, reply) => {
      const deleted = await deleteProduct(request.server.db, request.params.productId);
      if (!deleted) {
        return reply.notFound('Product not found');
      }
      return reply.status(204).send();
    }
  );

  // Move product to a different store
  server.patch(
    '/:productId/move',
    {
      schema: {
        summary: 'Move product to a different store',
        params: productIdParamsSchema,
        body: z.object({
          storeId: z.number().int().positive()
        }),
        response: {
          200: productSchema
        }
      }
    },
    async (request, reply) => {
      // Check if target store exists
      const storeExists = await request.server.db.query.stores.findFirst({
        where: eq(stores.id, request.body.storeId)
      });
      if (!storeExists) {
        return reply.badRequest('Target store does not exist');
      }

      // Check if product exists
      const product = await getProductById(request.server.db, request.params.productId);
      if (!product) {
        return reply.notFound('Product not found');
      }

      // Move the product
      const updated = await updateProduct(request.server.db, request.params.productId, {
        storeId: request.body.storeId
      });

      if (!updated) {
        return reply.internalServerError('Failed to move product');
      }

      return updated;
    }
  );
}


