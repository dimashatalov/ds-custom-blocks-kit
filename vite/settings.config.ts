import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const pluginRoot = fileURLToPath( new URL( '.', import.meta.url ) );

export default defineConfig( {
	build: {
		cssCodeSplit: false,
		outDir: '../assets',
		emptyOutDir: false,
		lib: {
			entry: resolve( pluginRoot, 'ts/settings.ts' ),
			name: 'DSCustomBlocksKitSettings',
			formats: [ 'iife' ],
			fileName: () => 'js/ds_custom_blocks_kit_settings.js',
			cssFileName: 'css/ds_custom_blocks_kit_settings',
		},
	},
} );
