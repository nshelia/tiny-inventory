import { defineConfig } from '@hey-api/openapi-ts';

const shouldWatch =
  process.argv.includes('--watch') || process.env.OPENAPI_WATCH === '1';

export default defineConfig({
  input: {
    path: 'http://localhost:4000/docs/json',
    watch: shouldWatch,
  },
  output: {
    path: 'src/lib/api/generated',
    format: 'prettier',
  },
  plugins: [
    '@hey-api/typescript',
    {
      name: '@hey-api/sdk',
      client: '@hey-api/client-axios',
    },
    '@tanstack/react-query',
  ],
});

