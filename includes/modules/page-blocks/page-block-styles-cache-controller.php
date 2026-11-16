<?php

namespace DS_Custom_Blocks_Kit\Modules\Page_Blocks;

use DS_Custom_Blocks_Kit\Modules\Page_Templates\PageTemplatesService;
use DS_Custom_Blocks_Kit\Modules\Reusable_Page_Blocks\ReusablePageBlocksService;

final class PageBlockStylesCacheController
{
	public function __construct( private readonly PageBlockStylesCacheService $service )
	{
	}

	public function register(): void
	{
		add_action( 'save_post', [ $this, 'invalidate_saved_post' ], 20, 2 );
		add_action( 'deleted_post', [ $this, 'invalidate_deleted_post' ], 10, 2 );
		add_action( 'ds_cbk_page_block_template_changed', [ $this->service, 'invalidate_shared' ] );
		add_action( 'switch_theme', [ $this->service, 'invalidate_shared' ] );
	}

	public function invalidate_saved_post( int $post_id, \WP_Post $post ): void
	{
		if ( wp_is_post_autosave( $post_id ) || wp_is_post_revision( $post_id ) ) {
			return;
		}

		$this->invalidate( $post_id, $post->post_type );
	}

	public function invalidate_deleted_post( int $post_id, \WP_Post $post ): void
	{
		$this->invalidate( $post_id, $post->post_type );
	}

	private function invalidate( int $post_id, string $post_type ): void
	{
		if ( in_array( $post_type, [ PageTemplatesService::POST_TYPE, ReusablePageBlocksService::POST_TYPE, 'wp_block' ], true ) ) {
			$this->service->invalidate_shared();
			return;
		}

		$this->service->invalidate_post( $post_id );
	}
}
