<?php

namespace DS_Custom_Blocks_Kit\Modules\Page_Blocks;

final class ObjectSearchService
{
	private const RESULTS_PER_TYPE = 20;

	public function __construct( private readonly LanguageService $language_service )
	{
	}

	public function active_language(): string
	{
		return $this->language_service->active_language();
	}

	public function resolve( int $id, string $type ): ?array
	{
		return $this->resolve_selected( $id, $type, $this->active_language() );
	}

	public function search(
		string $search,
		string $filter,
		int $page,
		int $selected_id,
		string $selected_type
	): array {
		$language = $this->active_language();
		$page     = max( 1, $page );
		$items    = [];
		$has_more = false;

		if ( $filter === 'all' || str_starts_with( $filter, 'post:' ) ) {
			$post_result = $this->search_posts( $search, $filter, $page, $language );
			$items       = array_merge( $items, $post_result['items'] );
			$has_more    = $has_more || $post_result['hasMore'];
		}

		if ( $filter === 'all' || str_starts_with( $filter, 'taxonomy:' ) ) {
			$term_result = $this->search_terms( $search, $filter, $page, $language );
			$items       = array_merge( $items, $term_result['items'] );
			$has_more    = $has_more || $term_result['hasMore'];
		}

		return [
			'items'          => $items,
			'filters'        => $this->filters(),
			'hasMore'        => $has_more,
			'activeLanguage' => $language,
			'selected'       => $this->resolve_selected( $selected_id, $selected_type, $language ),
		];
	}

	private function search_posts( string $search, string $filter, int $page, string $language ): array
	{
		$post_types = $this->post_types();
		$subtype    = str_starts_with( $filter, 'post:' ) ? substr( $filter, 5 ) : '';

		if ( $subtype !== '' && $subtype !== '*' ) {
			$post_types = isset( $post_types[ $subtype ] ) ? [ $subtype => $post_types[ $subtype ] ] : [];
		}

		if ( $post_types === [] ) {
			return [ 'items' => [], 'hasMore' => false ];
		}

		$args = $this->language_service->post_query_args(
			[
				'post_type'              => array_keys( $post_types ),
				'post_status'            => 'publish',
				'posts_per_page'         => self::RESULTS_PER_TYPE + 1,
				'offset'                 => ( $page - 1 ) * self::RESULTS_PER_TYPE,
				's'                      => $search,
				'orderby'                => 'title',
				'order'                  => 'ASC',
				'no_found_rows'          => true,
				'update_post_meta_cache' => false,
				'update_post_term_cache' => false,
			],
			$language
		);
		$query = new \WP_Query( $args );
		$posts = array_values( array_filter(
			$query->posts,
			fn ( \WP_Post $post ): bool => $this->language_service->post_matches( $post, $language )
		) );
		$has_more = count( $posts ) > self::RESULTS_PER_TYPE;
		$posts    = array_slice( $posts, 0, self::RESULTS_PER_TYPE );

		return [
			'items' => array_map(
				static fn ( \WP_Post $post ): array => [
					'id'        => $post->ID,
					'type'      => 'post',
					'subtype'   => $post->post_type,
					'label'     => get_the_title( $post ) ?: __( '(no title)', 'ds-custom-blocks-kit' ),
					'typeLabel' => get_post_type_object( $post->post_type )->labels->singular_name ?? $post->post_type,
				],
				$posts
			),
			'hasMore' => $has_more,
		];
	}

	private function search_terms( string $search, string $filter, int $page, string $language ): array
	{
		$taxonomies = $this->taxonomies();
		$subtype    = str_starts_with( $filter, 'taxonomy:' ) ? substr( $filter, 9 ) : '';

		if ( $subtype !== '' && $subtype !== '*' ) {
			$taxonomies = isset( $taxonomies[ $subtype ] ) ? [ $subtype => $taxonomies[ $subtype ] ] : [];
		}

		if ( $taxonomies === [] ) {
			return [ 'items' => [], 'hasMore' => false ];
		}

		$args = $this->language_service->term_query_args(
			[
				'taxonomy'   => array_keys( $taxonomies ),
				'hide_empty' => false,
				'number'     => self::RESULTS_PER_TYPE + 1,
				'offset'     => ( $page - 1 ) * self::RESULTS_PER_TYPE,
				'search'     => $search,
				'orderby'    => 'name',
				'order'      => 'ASC',
			],
			$language
		);
		$terms = get_terms( $args );
		$terms = is_wp_error( $terms ) ? [] : array_values( array_filter(
			$terms,
			fn ( \WP_Term $term ): bool => $this->language_service->term_matches( $term, $language )
		) );
		$has_more = count( $terms ) > self::RESULTS_PER_TYPE;
		$terms    = array_slice( $terms, 0, self::RESULTS_PER_TYPE );

		return [
			'items' => array_map(
				static fn ( \WP_Term $term ): array => [
					'id'        => $term->term_id,
					'type'      => 'taxonomy',
					'subtype'   => $term->taxonomy,
					'label'     => $term->name,
					'typeLabel' => get_taxonomy( $term->taxonomy )->labels->singular_name ?? $term->taxonomy,
				],
				$terms
			),
			'hasMore' => $has_more,
		];
	}

	private function resolve_selected( int $id, string $type, string $language ): ?array
	{
		if ( $id === 0 ) {
			return null;
		}

		if ( $type === 'post' ) {
			$post = get_post( $id );

			if ( ! $post instanceof \WP_Post || ! isset( $this->post_types()[ $post->post_type ] )
				|| ! $this->language_service->post_matches( $post, $language ) ) {
				return null;
			}

			return [
				'id'        => $post->ID,
				'type'      => 'post',
				'subtype'   => $post->post_type,
				'label'     => get_the_title( $post ) ?: __( '(no title)', 'ds-custom-blocks-kit' ),
				'typeLabel' => get_post_type_object( $post->post_type )->labels->singular_name ?? $post->post_type,
			];
		}

		if ( $type === 'taxonomy' ) {
			$term = get_term( $id );

			if ( ! $term instanceof \WP_Term || ! isset( $this->taxonomies()[ $term->taxonomy ] )
				|| ! $this->language_service->term_matches( $term, $language ) ) {
				return null;
			}

			return [
				'id'        => $term->term_id,
				'type'      => 'taxonomy',
				'subtype'   => $term->taxonomy,
				'label'     => $term->name,
				'typeLabel' => get_taxonomy( $term->taxonomy )->labels->singular_name ?? $term->taxonomy,
			];
		}

		return null;
	}

	private function filters(): array
	{
		return [
			'posts' => array_values( array_map(
				static fn ( \WP_Post_Type $type ): array => [
					'value' => 'post:' . $type->name,
					'label' => $type->labels->name,
				],
				$this->post_types()
			) ),
			'taxonomies' => array_values( array_map(
				static fn ( \WP_Taxonomy $taxonomy ): array => [
					'value' => 'taxonomy:' . $taxonomy->name,
					'label' => $taxonomy->labels->name,
				],
				$this->taxonomies()
			) ),
		];
	}

	private function post_types(): array
	{
		$types = get_post_types( [ 'show_ui' => true ], 'objects' );

		unset( $types['attachment'], $types['revision'], $types['nav_menu_item'] );
		uasort( $types, static fn ( \WP_Post_Type $first, \WP_Post_Type $second ): int =>
			strnatcasecmp( $first->labels->name, $second->labels->name ) );

		return (array) apply_filters( 'ds_custom_blocks_kit_object_selector_post_types', $types );
	}

	private function taxonomies(): array
	{
		$taxonomies = get_taxonomies( [ 'show_ui' => true ], 'objects' );

		uasort( $taxonomies, static fn ( \WP_Taxonomy $first, \WP_Taxonomy $second ): int =>
			strnatcasecmp( $first->labels->name, $second->labels->name ) );

		return (array) apply_filters( 'ds_custom_blocks_kit_object_selector_taxonomies', $taxonomies );
	}
}
