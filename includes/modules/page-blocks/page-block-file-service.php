<?php

namespace DS_Custom_Blocks_Kit\Modules\Page_Blocks;

final class PageBlockFileService
{
	private ?\WP_Filesystem_Base $filesystem = null;

	public function resolve_template( string $slug ): string
	{
		$slug        = sanitize_title( $slug ) ?: 'default';
		$relative    = 'page-blocks/' . $slug . '/' . $slug . '.php';
		$fallback    = 'page-blocks/default/default.php';
		$theme_root  = trailingslashit( get_stylesheet_directory() );
		$plugin_root = trailingslashit( plugin_dir_path( DS_CUSTOM_BLOCKS_KIT_FILE ) );

		foreach ( [
			$theme_root . $relative,
			$plugin_root . $relative,
			$theme_root . $fallback,
			$plugin_root . $fallback,
		] as $path ) {
			if ( $this->filesystem()->is_file( $path ) ) {
				return $path;
			}
		}

		throw new \RuntimeException( 'The default page block template is missing.' );
	}

	public function css_path_for_template( string $template ): ?string
	{
		$path = substr( $template, 0, -4 ) . '.css';

		return $this->filesystem()->is_file( $path ) ? $path : null;
	}

	public function theme_stylesheet_path(): ?string
	{
		$path = trailingslashit( get_stylesheet_directory() ) . 'style.css';

		return $this->filesystem()->is_file( $path ) ? $path : null;
	}

	public function read_css( string $path ): ?string
	{
		$css = $this->filesystem()->get_contents( $path );

		return $css === false ? null : $css;
	}

	public function url_for_path( string $path ): ?string
	{
		$theme_root  = trailingslashit( get_stylesheet_directory() );
		$plugin_root = trailingslashit( plugin_dir_path( DS_CUSTOM_BLOCKS_KIT_FILE ) );

		if ( str_starts_with( $path, $theme_root ) ) {
			return trailingslashit( get_stylesheet_directory_uri() ) . substr( $path, strlen( $theme_root ) );
		}

		if ( str_starts_with( $path, $plugin_root ) ) {
			return trailingslashit( plugin_dir_url( DS_CUSTOM_BLOCKS_KIT_FILE ) ) . substr( $path, strlen( $plugin_root ) );
		}

		return null;
	}

	private function filesystem(): \WP_Filesystem_Base
	{
		if ( $this->filesystem !== null ) {
			return $this->filesystem;
		}

		if ( ! function_exists( 'WP_Filesystem' ) ) {
			require_once ABSPATH . 'wp-admin/includes/file.php';
		}

		global $wp_filesystem;

		if ( ! $wp_filesystem ) {
			WP_Filesystem();
		}

		if ( ! $wp_filesystem instanceof \WP_Filesystem_Direct ) {
			require_once ABSPATH . 'wp-admin/includes/class-wp-filesystem-direct.php';
			$this->filesystem = new \WP_Filesystem_Direct( false );
		} else {
			$this->filesystem = $wp_filesystem;
		}

		return $this->filesystem;
	}
}
