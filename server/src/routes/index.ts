import { FastifyInstance } from 'fastify';

import healthRoutes from './health';
import productRoutes from './products';
import storeRoutes from './stores';

export default async function registerRoutes(fastify: FastifyInstance) {
  await fastify.register(healthRoutes, { prefix: '/health' });
  await fastify.register(storeRoutes, { prefix: '/stores' });
  await fastify.register(productRoutes, { prefix: '/products' });
}


