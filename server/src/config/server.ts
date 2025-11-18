import cors from '@fastify/cors';
import sensible from '@fastify/sensible';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import Fastify, { FastifyInstance, FastifyServerOptions } from 'fastify';
import {
  ZodTypeProvider,
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler
} from 'fastify-type-provider-zod';

import { env } from '../env';
import dbPlugin from '../plugins/db';
import routes from '../routes';

export const buildServer = (
  opts: FastifyServerOptions = { logger: env.NODE_ENV !== 'test' }
): FastifyInstance => {
  const app = Fastify(opts).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  app.register(cors, { 
    origin: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']
  });
  app.register(sensible);

  app.register(swagger, {
    openapi: {
      info: {
        title: 'Tiny Inventory API',
        description: 'Fastify backend for the Tiny Inventory assignment',
        version: '0.1.0'
      }
    },
    transform: jsonSchemaTransform
  });
  
  app.register(swaggerUi, {
    routePrefix: '/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: false
    },
    staticCSP: true
  });

  app.register(dbPlugin);

  app.register(routes, { prefix: '/api' });

  return app;
};


