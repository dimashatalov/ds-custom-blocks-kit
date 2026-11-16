<?php

namespace DS_Custom_Blocks_Kit\Modules\Page_Blocks;

final class PageBlockStylesCacheService
{
	private const TRANSIENT_PREFIX  = 'computed_css__page_';
	private const GENERATION_OPTION = 'ds_cbk_inline_css_cache_generation';

	public function get( int $post_id, string $generation ): ?string
	{
		$transient_key = self::TRANSIENT_PREFIX . $post_id . '__';
		$cached        = get_transient( $transient_key );

		return is_array( $cached )
			&& isset( $cached['css'], $cached['generation'] )
			&& is_string( $cached['css'] )
			&& $cached['generation'] === $generation
			? $cached['css']
			: null;
	}

	public function set( int $post_id, string $css, string $generation ): void
	{
		set_transient(
			self::TRANSIENT_PREFIX . $post_id . '__',
			[ 'css' => $css, 'generation' => $generation ],
			0
		);
	}

	public function generation(): string
	{
		return (string) get_option( self::GENERATION_OPTION, '' );
	}

	public function invalidate_post( int $post_id ): void
	{
		delete_transient( self::TRANSIENT_PREFIX . $post_id . '__' );
	}

	public function invalidate_shared(): void
	{
		update_option( self::GENERATION_OPTION, wp_generate_uuid4(), false );
	}
}
