import { FastifyInstance } from 'fastify';

export default async function healthRoutes(fastify: FastifyInstance) {
  fastify.get('/', async () => ({
    status: 'ok',
    service: 'tiny-inventory',
    timestamp: new Date().toISOString()
  }));
}


