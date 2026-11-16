import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { copySimpleTables } from './copy-simple-tables.mjs';

const viteRoot = fileURLToPath( new URL( '..', import.meta.url ) );
const viteCli = resolve( viteRoot, 'node_modules/vite/bin/vite.js' );

await copySimpleTables();

const processes = [
	spawn( process.execPath, [ viteCli, 'build', '--watch' ], { stdio: 'inherit', cwd: viteRoot } ),
	spawn( process.execPath, [ viteCli, 'build', '--config', 'settings.config.ts', '--watch' ], { stdio: 'inherit', cwd: viteRoot } ),
	spawn( process.execPath, [ viteCli, 'build', '--config', 'page-template-selector.config.ts', '--watch' ], { stdio: 'inherit', cwd: viteRoot } ),
];

let stopping = false;

function stopAll( exitCode = 0 )
{
	if ( stopping ) {
		return;
	}

	stopping = true;
	processes.forEach( ( child ) => child.kill( 'SIGTERM' ) );
	process.exitCode = exitCode;
}

processes.forEach( ( child ) => {
	child.on( 'exit', ( code ) => {
		if ( ! stopping ) {
			stopAll( code ?? 1 );
		}
	} );
} );

process.on( 'SIGINT', () => stopAll() );
process.on( 'SIGTERM', () => stopAll() );
