<?php

spl_autoload_register( static function ( string $class ): void {
	$prefix = 'DS_Custom_Blocks_Kit\\';

	if ( ! str_starts_with( $class, $prefix ) ) {
		return;
	}

	$relative_class = substr( $class, strlen( $prefix ) );
	$file           = str_replace( '\\', DIRECTORY_SEPARATOR, $relative_class );
	$file           = preg_replace( '/([a-z])([A-Z])/', '$1-$2', $file );
	$file           = strtolower( str_replace( '_', '-', $file ) );
	$file           = __DIR__ . '/includes/' . $file . '.php';

	if ( is_file( $file ) ) {
		require_once $file;
	}
} );
