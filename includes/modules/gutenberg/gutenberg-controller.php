<?php

namespace DS_Custom_Blocks_Kit\Modules\Gutenberg;

use DS_Custom_Blocks_Kit\Modules\Page_Blocks\PageBlocksController;
use DS_Custom_Blocks_Kit\Modules\Reusable_Page_Blocks\ReusablePageBlockRendererService;

final class GutenbergController
{
	private const BLOCK_CATEGORY = 'ds-page-blocks';
	private const SCRIPT_HANDLE  = 'ds-custom-blocks-kit-gutenberg';
	private const STYLE_HANDLE   = 'ds-custom-blocks-kit-style';
	private const SCRIPT_FILE    = 'assets/js/ds_custom_blocks_kit.js';
	private const STYLE_FILE     = 'assets/css/ds_custom_blocks_kit.css';

	public function __construct(
		private readonly PageBlocksController $page_blocks_controller,
		private readonly PageContentForTemplateService $page_content_for_template_service,
		private readonly ReusablePageBlockRendererService $reusable_page_block_renderer_service
	)
	{
	}

	public function register(): void
	{
		add_filter( 'block_categories_all', [ $this, 'add_block_category' ], 10, 2 );
		add_action( 'init', [ $this, 'register_block' ] );
		add_action( 'enqueue_block_editor_assets', [ $this, 'enqueue_editor_styles' ] );
	}

	public function add_block_category( array $categories, $editor_context ): array
	{
		array_unshift(
			$categories,
			[
				'slug'  => self::BLOCK_CATEGORY,
				'title' => __( 'Page Blocks', 'ds-custom-blocks-kit' ),
			]
		);

		return $categories;
	}

	public function register_block(): void
	{
		$this->register_assets();

		register_block_type(
			__DIR__ . '/block.json',
			[
				'render_callback' => [ $this, 'render_block' ],
			]
		);

		register_block_type(
			__DIR__ . '/page-content-for-template-block.json',
			[
				'render_callback' => [ $this, 'render_page_content_for_template_block' ],
			]
		);

		register_block_type(
			__DIR__ . '/reusable-page-block.json',
			[
				'render_callback' => [ $this, 'render_reusable_page_block' ],
			]
		);
	}

	public function render_block( array $attributes, string $content, \WP_Block $block ): string
	{
		return $this->page_blocks_controller->render_html( $attributes );
	}

	public function render_page_content_for_template_block( array $attributes, string $content, \WP_Block $block ): string
	{
		return $this->page_content_for_template_service->render_original_post_content();
	}

	public function render_reusable_page_block( array $attributes, string $content, \WP_Block $block ): string
	{
		return $this->reusable_page_block_renderer_service->render( $attributes );
	}

	public function enqueue_editor_styles(): void
	{
		wp_enqueue_editor();
		wp_enqueue_style( self::STYLE_HANDLE );
	}

	private function register_assets(): void
	{
		$script_path = plugin_dir_path( DS_CUSTOM_BLOCKS_KIT_FILE ) . self::SCRIPT_FILE;
		$style_path  = plugin_dir_path( DS_CUSTOM_BLOCKS_KIT_FILE ) . self::STYLE_FILE;
		$script_ver  = file_exists( $script_path ) ? (string) filemtime( $script_path ) : DS_CUSTOM_BLOCKS_KIT_VERSION;
		$style_ver   = file_exists( $style_path ) ? (string) filemtime( $style_path ) : DS_CUSTOM_BLOCKS_KIT_VERSION;

		wp_register_script(
			self::SCRIPT_HANDLE,
			plugin_dir_url( DS_CUSTOM_BLOCKS_KIT_FILE ) . self::SCRIPT_FILE,
			[ 'editor', 'wp-block-editor', 'wp-blocks', 'wp-components', 'wp-data', 'wp-editor', 'wp-element', 'wp-server-side-render' ],
			$script_ver,
			true
		);

		wp_localize_script(
			self::SCRIPT_HANDLE,
			'pageBlockTemplatesConfig',
			[
				'ajaxUrl'            => admin_url( 'admin-ajax.php' ),
				'nonce'              => wp_create_nonce( PageBlocksController::nonce_action() ),
				'canManageTemplates' => current_user_can( 'manage_options' ),
				'activeLanguage'     => $this->page_blocks_controller->active_language(),
				'actions'            => [
					'load'               => 'ds_cbk_template_library',
					'save'               => 'ds_cbk_save_template',
					'update'             => 'ds_cbk_update_template',
					'delete'             => 'ds_cbk_delete_template',
					'createCategory'     => 'ds_cbk_create_category',
					'renameCategory'     => 'ds_cbk_rename_category',
					'deleteCategory'     => 'ds_cbk_delete_category',
					'searchObjects'      => 'ds_cbk_search_objects',
					'resolveObject'      => 'ds_cbk_resolve_object',
					'uploadTemplateImage' => 'ds_cbk_upload_template_image',
				],
			]
		);

		wp_register_style(
			self::STYLE_HANDLE,
			plugin_dir_url( DS_CUSTOM_BLOCKS_KIT_FILE ) . self::STYLE_FILE,
			[],
			$style_ver
		);
	}
}
