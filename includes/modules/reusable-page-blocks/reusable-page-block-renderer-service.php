<?php

namespace DS_Custom_Blocks_Kit\Modules\Reusable_Page_Blocks;

final class ReusablePageBlockRendererService
{
	private array $rendering_posts = [];

	public function render( array $attributes ): string
	{
		$post_id   = absint( $attributes['postId'] ?? 0 );
		$post_type = sanitize_key( (string) ( $attributes['postType'] ?? '' ) );
		$post      = $post_id > 0 ? get_post( $post_id ) : null;

		if ( $post_type !== ReusablePageBlocksService::POST_TYPE
			|| ! $post instanceof \WP_Post
			|| $post->post_type !== ReusablePageBlocksService::POST_TYPE
			|| $post->post_status !== 'publish'
			|| isset( $this->rendering_posts[ $post_id ] ) ) {
			return '';
		}

		$this->rendering_posts[ $post_id ] = true;

		try {
			return do_blocks( $post->post_content );
		} finally {
			unset( $this->rendering_posts[ $post_id ] );
		}
	}
}
