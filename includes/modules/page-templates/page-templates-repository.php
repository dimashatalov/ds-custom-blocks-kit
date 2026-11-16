<?php

namespace DS_Custom_Blocks_Kit\Modules\Page_Templates;

final class PageTemplatesRepository
{
	public function get_builtin_templates(): array
	{
		$posts = get_posts(
			[
				'post_type'              => PageTemplatesService::POST_TYPE,
				'post_status'            => [ 'publish', 'private', 'draft', 'pending', 'future' ],
				'posts_per_page'         => -1,
				'orderby'                => 'ID',
				'order'                  => 'ASC',
				'meta_key'               => PageTemplatesService::META_BUILTIN,
				'meta_value'             => '1',
				'no_found_rows'          => true,
				'update_post_meta_cache' => true,
				'update_post_term_cache' => false,
			]
		);

		return array_map( static fn ( \WP_Post $post ): PageTemplateModel => PageTemplateModel::from_post( $post ), $posts );
	}

	public function get_templates_for_selector(): array
	{
		$posts = get_posts(
			[
				'post_type'              => PageTemplatesService::POST_TYPE,
				'post_status'            => [ 'publish', 'private', 'draft', 'pending', 'future' ],
				'posts_per_page'         => -1,
				'orderby'                => 'ID',
				'order'                  => 'ASC',
				'no_found_rows'          => true,
				'update_post_meta_cache' => true,
				'update_post_term_cache' => false,
			]
		);

		return array_map( static fn ( \WP_Post $post ): PageTemplateModel => PageTemplateModel::from_post( $post ), $posts );
	}

	public function get_template_id_by_key( string $key ): int
	{
		$posts = get_posts(
			[
				'post_type'              => PageTemplatesService::POST_TYPE,
				'post_status'            => [ 'publish', 'private', 'draft', 'pending', 'future' ],
				'posts_per_page'         => 1,
				'fields'                 => 'ids',
				'meta_key'               => PageTemplatesService::META_TEMPLATE_KEY,
				'meta_value'             => $key,
				'no_found_rows'          => true,
				'update_post_meta_cache' => false,
				'update_post_term_cache' => false,
			]
		);

		return (int) ( $posts[0] ?? 0 );
	}

	public function create_builtin( string $key, string $title ): int
	{
		$post_id = wp_insert_post(
			[
				'post_type'    => PageTemplatesService::POST_TYPE,
				'post_status'  => 'publish',
				'post_title'   => $title,
				'post_name'    => sanitize_title( $key ),
				'post_content' => '',
				'meta_input'   => [
					PageTemplatesService::META_BUILTIN      => '1',
					PageTemplatesService::META_TEMPLATE_KEY => $key,
				],
			],
			true
		);

		if ( is_wp_error( $post_id ) ) {
			throw new \RuntimeException( $post_id->get_error_message() );
		}

		return (int) $post_id;
	}

	public function get_template( int $template_id ): ?PageTemplateModel
	{
		$post = get_post( $template_id );

		if ( ! $post instanceof \WP_Post || $post->post_type !== PageTemplatesService::POST_TYPE || $post->post_status === 'trash' ) {
			return null;
		}

		return PageTemplateModel::from_post( $post );
	}

	public function get_template_post( int $template_id ): ?\WP_Post
	{
		$post = get_post( $template_id );

		return $post instanceof \WP_Post
			&& $post->post_type === PageTemplatesService::POST_TYPE
			&& $post->post_status === 'publish'
			? $post
			: null;
	}

	public function get_template_post_by_slug( string $slug ): ?\WP_Post
	{
		$post = get_page_by_path( $slug, OBJECT, PageTemplatesService::POST_TYPE );

		return $post instanceof \WP_Post && $post->post_status === 'publish' ? $post : null;
	}

	public function is_builtin( int $template_id ): bool
	{
		$post = get_post( $template_id );

		return $post instanceof \WP_Post
			&& $post->post_type === PageTemplatesService::POST_TYPE
			&& get_post_meta( $template_id, PageTemplatesService::META_BUILTIN, true ) === '1';
	}

	public function save_selection( int $post_id, int $template_id, bool $explicit ): void
	{
		update_post_meta( $post_id, PageTemplatesService::META_SELECTED_TEMPLATE, $template_id );
		update_post_meta( $post_id, PageTemplatesService::META_SELECTION_EXPLICIT, $explicit ? '1' : '0' );
	}

	public function get_saved_selection( int $post_id ): int
	{
		return absint( get_post_meta( $post_id, PageTemplatesService::META_SELECTED_TEMPLATE, true ) );
	}

	public function is_selection_explicit( int $post_id ): bool
	{
		return get_post_meta( $post_id, PageTemplatesService::META_SELECTION_EXPLICIT, true ) === '1';
	}
}
