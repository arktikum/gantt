import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import dts from 'vite-plugin-dts'
import checker from 'vite-plugin-checker'
import { dynamicTSConfig, externalizeAllDependencies } from '../../vite.config.mjs'

export default defineConfig({
  define: {
    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV),
  },
  plugins: [
    dts({
      rollupTypes: true,
      tsconfigPath: dynamicTSConfig(),
    }),
    checker({
      typescript: {
        tsconfigPath: dynamicTSConfig(),
      },
    }),
  ],
  resolve: {
    alias: {
      '@': resolve(process.cwd(), './src'),
      '@tests': resolve(process.cwd(), './tests'),
    },
  },
  build: {
    sourcemap: true,
    lib: {
      entry: {
        index: resolve(process.cwd(), 'src/index.ts'),
      },
      name: 'Evergantt',
      fileName: (format, entryName) => `${entryName}.${format}.js`,
      formats: ['es'],
    },
    rollupOptions: {
      external: (id) => externalizeAllDependencies(id, resolve(process.cwd(), './package.json')),
      output: {
        preserveModules: true,
        preserveModulesRoot: 'src',
        entryFileNames: '[name].js',
        assetFileNames: '[name].[ext]',
        sourcemapExcludeSources: false,
      },
    },
  },
})
