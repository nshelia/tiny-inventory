import fp from 'fastify-plugin';

import { Database, db, dispose } from '../db';

declare module 'fastify' {
  interface FastifyInstance {
    db: Database;
  }
}

export default fp(async (fastify) => {
  fastify.decorate('db', db);

  fastify.addHook('onClose', async () => {
    await dispose();
  });
});


