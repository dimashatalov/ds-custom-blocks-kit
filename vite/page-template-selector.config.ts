import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const pluginRoot = fileURLToPath( new URL( '.', import.meta.url ) );

export default defineConfig( {
	build: {
		outDir: '../assets',
		emptyOutDir: false,
		lib: {
			entry: resolve( pluginRoot, 'ts/page-template-selector.ts' ),
			name: 'DSCustomBlocksKitPageTemplateSelector',
			formats: [ 'iife' ],
			fileName: () => 'js/ds_custom_blocks_kit_page_template_selector.js',
		},
	},
} );
