<?php

namespace DS_Custom_Blocks_Kit\Modules\Gutenberg;

final class PageContentForTemplateService
{
	private bool $rendering_original_content = false;

	public function is_rendering_original_content(): bool
	{
		return $this->rendering_original_content;
	}

	public function render_original_post_content(): string
	{
		if ( $this->rendering_original_content ) {
			return '';
		}

		$post = get_queried_object();

		if ( ! $post instanceof \WP_Post || ! in_array( $post->post_type, [ 'page', 'post' ], true ) ) {
			return '';
		}

		$this->rendering_original_content = true;

		try {
			return apply_filters( 'the_content', $post->post_content );
		} finally {
			$this->rendering_original_content = false;
		}
	}
}
