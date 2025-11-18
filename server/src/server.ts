import { buildServer } from './config/server';
import { ensureDatabase } from './db';
import { seedDatabase } from './db/seed';
import { env } from './env';

const fastify = buildServer();

const start = async () => {
  try {
    await ensureDatabase();
    await seedDatabase();

    await fastify.listen({
      host: env.HOST,
      port: env.PORT
    });
    fastify.log.info(`🚀 Server listening on http://${env.HOST}:${env.PORT}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();


