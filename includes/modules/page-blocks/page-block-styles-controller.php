<?php

namespace DS_Custom_Blocks_Kit\Modules\Page_Blocks;

final class PageBlockStylesController
{
	private const EDITOR_STYLE_HANDLE = 'ds-custom-blocks-kit-page-block-preview-styles';

	public function __construct( private readonly PageBlockStylesService $service )
	{
	}

	public function register(): void
	{
		add_action( 'wp_head', [ $this, 'render_inline_styles' ], 20 );
		add_action( 'enqueue_block_assets', [ $this, 'enqueue_editor_styles' ] );
	}

	public function render_inline_styles(): void
	{
		if ( ! $this->service->inline_styles_enabled() ) {
			return;
		}

		$css = $this->service->styles_for_current_page();

		if ( $css !== '' ) {
			echo '<style id="ds-custom-blocks-kit-page-block-styles">' . $css . '</style>' . "\n";
		}
	}

	public function enqueue_editor_styles(): void
	{
		if ( ! is_admin() ) {
			return;
		}

		$screen = get_current_screen();

		if ( ! $screen instanceof \WP_Screen || 'post' !== $screen->base || ! $screen->is_block_editor() ) {
			return;
		}

		$post_id = absint( wp_unslash( $_GET['post'] ?? 0 ) );
		$post    = $post_id > 0 ? get_post( $post_id ) : ( $GLOBALS['post'] ?? null );

		if ( ! $post instanceof \WP_Post ) {
			return;
		}

		$css = $this->service->styles_for_editor_post( $post );

		if ( $css === '' ) {
			return;
		}

		if ( ! wp_style_is( self::EDITOR_STYLE_HANDLE, 'registered' ) ) {
			wp_register_style( self::EDITOR_STYLE_HANDLE, false, [], DS_CUSTOM_BLOCKS_KIT_VERSION );
		}

		wp_enqueue_style( self::EDITOR_STYLE_HANDLE );
		wp_add_inline_style( self::EDITOR_STYLE_HANDLE, $css );
	}
}
