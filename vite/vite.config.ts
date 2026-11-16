import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const pluginRoot = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
	build: {
		cssCodeSplit: false,
		outDir: '../assets',
		emptyOutDir: false,
		lib: {
			entry: resolve(pluginRoot, 'ts/main.ts'),
			name: 'DSCustomBlocksKit',
			formats: ['iife'],
			fileName: () => 'js/ds_custom_blocks_kit.js',
			cssFileName: 'css/ds_custom_blocks_kit',
		},
	},
});
