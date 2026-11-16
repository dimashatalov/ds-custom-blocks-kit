import { copyFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const viteRoot = fileURLToPath( new URL( '..', import.meta.url ) );
const sourceDirectory = resolve( viteRoot, 'vendor/simple-tables' );
const outputDirectory = resolve( viteRoot, '../assets/vendor/simple-tables' );

export async function copySimpleTables()
{
	await mkdir( outputDirectory, { recursive: true } );

	for ( const file of [ 'simple-tables.js', 'simple-tables.css', 'LICENSE' ] ) {
		const destination = resolve( outputDirectory, file );
		await mkdir( dirname( destination ), { recursive: true } );
		await copyFile( resolve( sourceDirectory, file ), destination );
	}
}

if ( process.argv[ 1 ] && pathToFileURL( resolve( process.argv[ 1 ] ) ).href === import.meta.url ) {
	await copySimpleTables();
}
