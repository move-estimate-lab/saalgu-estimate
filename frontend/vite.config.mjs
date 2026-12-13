import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const apiOrigin = process.env.ESTIMATE_API || 'http://127.0.0.1:48762';

export default defineConfig({
  plugins: [tailwindcss(), viteSingleFile()],
  server: {
    proxy: {
      '/api': {
        target: apiOrigin,
        changeOrigin: true,
        configure(proxy) {
          proxy.on('proxyReq', request => request.setHeader('Origin', apiOrigin));
        },
      },
    },
  },
  build: { cssMinify: false },
  // Each document is a standalone artifact. Building them together would leave
  // the inline scripts pointing at a shared React chunk removed by singlefile.
  environments: {
    client: { build: { rolldownOptions: { input: 'index.html' } } },
    postal: {
      consumer: 'client',
      build: { emptyOutDir: false, copyPublicDir: false, rolldownOptions: { input: 'search.html' } },
    },
  },
  builder: {
    async buildApp(builder) {
      await builder.build(builder.environments.client);
      await builder.build(builder.environments.postal);
    },
  },
});
