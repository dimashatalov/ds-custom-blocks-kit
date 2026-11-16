<?php

namespace DS_Custom_Blocks_Kit\Modules\Page_Templates;

final class PageTemplateModel
{
	public function __construct(
		public readonly int $id,
		public readonly string $title,
		public readonly string $key,
		public readonly bool $is_builtin
	) {
	}

	public static function from_post( \WP_Post $post ): self
	{
		return new self(
			$post->ID,
			$post->post_title,
			(string) get_post_meta( $post->ID, PageTemplatesService::META_TEMPLATE_KEY, true ),
			get_post_meta( $post->ID, PageTemplatesService::META_BUILTIN, true ) === '1'
		);
	}

	public static function built_in_definitions(): array
	{
		return [
			[ 'key' => 'home-page', 'title' => __( 'Home Page', 'ds-custom-blocks-kit' ) ],
			[ 'key' => 'inner-page', 'title' => __( 'Inner Page', 'ds-custom-blocks-kit' ) ],
			[ 'key' => 'blog-listing', 'title' => __( 'Blog Listing', 'ds-custom-blocks-kit' ) ],
			[ 'key' => 'blog-single-post', 'title' => __( 'Blog Single Post', 'ds-custom-blocks-kit' ) ],
			[ 'key' => 'woocommerce-listing', 'title' => __( 'WooCommerce Listing', 'ds-custom-blocks-kit' ) ],
			[ 'key' => 'woocommerce-single-post', 'title' => __( 'WooCommerce Single Post', 'ds-custom-blocks-kit' ) ],
		];
	}

	public function to_array(): array
	{
		return [
			'id'        => $this->id,
			'title'     => $this->title,
			'key'       => $this->key,
			'isBuiltin' => $this->is_builtin,
		];
	}
}
