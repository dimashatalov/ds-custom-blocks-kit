<?php

namespace DS_Custom_Blocks_Kit\Modules\Page_Blocks;

final class PageBlockNavigationMenuService
{
	public function build( array $repeater_rows ): array
	{
		$rows = isset( $repeater_rows['items'] ) && is_array( $repeater_rows['items'] )
			? $repeater_rows['items']
			: $repeater_rows;
		$items = $this->resolve_items( $rows );

		$this->mark_active_items( $items, $this->current_path() );

		return $items;
	}

	private function resolve_items( array $rows, int $depth = 0 ): array
	{
		if ( $depth > 5 ) {
			return [];
		}

		$items = [];

		foreach ( $rows as $row ) {
			if ( ! is_array( $row ) ) {
				continue;
			}

			$object       = $this->resolve_item_object( $row );
			$custom_label = $this->first_string( $row, [ 'custom_label', 'label', 'title' ] );
			$custom_url   = $this->first_string( $row, [ 'custom_url', 'url' ] );
			$label        = $custom_label !== '' ? $custom_label : ( $object['label'] ?? '' );
			$url          = $custom_url !== '' ? $custom_url : ( $object['url'] ?? '' );
			$children     = $this->first_array( $row, [ 'sub_menu', 'children', 'submenu' ] );
			$children     = $this->resolve_items( $children, $depth + 1 );

			if ( $label === '' && $url === '' && $children === [] ) {
				continue;
			}

			$show_all_label = $this->first_string( $row, [ 'show_all_label', 'see_all_label' ] );
			$show_all       = $this->is_truthy( $row['show_all'] ?? false ) || $show_all_label !== '';

			$items[] = [
				'label'          => $label,
				'url'            => $url,
				'children'       => $children,
				'is_current'     => false,
				'active'         => false,
				'sub_menu_active' => false,
				'show_all'       => $show_all && $children !== [] && $url !== '',
				'show_all_label' => $show_all_label,
			];
		}

		return $items;
	}

	private function resolve_item_object( array $item ): ?array
	{
		foreach ( [ 'menu', 'object', 'link', 'page_or_post', 'taxonomy', 'object_selector' ] as $key ) {
			if ( ! array_key_exists( $key, $item ) || $item[ $key ] === null || $item[ $key ] === '' ) {
				continue;
			}

			$object = $this->resolve_object( $item[ $key ] );

			if ( $object !== null ) {
				return $object;
			}
		}

		return null;
	}

	private function resolve_object( mixed $reference ): ?array
	{
		if ( $reference instanceof \WP_Post ) {
			$post = $this->translated_post( $reference );

			return [
				'label' => (string) get_the_title( $post ),
				'url'   => (string) get_permalink( $post ),
			];
		}

		if ( $reference instanceof \WP_Term ) {
			$term = $this->translated_term( $reference );
			$url  = get_term_link( $term );

			return [
				'label' => (string) $term->name,
				'url'   => is_wp_error( $url ) ? '' : (string) $url,
			];
		}

		if ( is_array( $reference ) ) {
			$type = sanitize_key( (string) ( $reference['type'] ?? '' ) );
			$id   = absint( $reference['id'] ?? $reference['ID'] ?? $reference['term_id'] ?? 0 );

			if ( $id === 0 ) {
				return null;
			}

			if ( in_array( $type, [ 'taxonomy', 'term' ], true ) || ! empty( $reference['taxonomy'] ) ) {
				$term = get_term( $id, is_string( $reference['taxonomy'] ?? null ) ? $reference['taxonomy'] : '' );

				return $term instanceof \WP_Term ? $this->resolve_object( $term ) : null;
			}

			$post = get_post( $id );

			return $post instanceof \WP_Post ? $this->resolve_object( $post ) : null;
		}

		if ( is_string( $reference ) && str_contains( $reference, ':' ) ) {
			[ $taxonomy, $term_id ] = array_pad( explode( ':', trim( $reference ), 2 ), 2, '' );

			if ( $taxonomy !== '' && ctype_digit( $term_id ) && taxonomy_exists( $taxonomy ) ) {
				$term = get_term( (int) $term_id, $taxonomy );

				return $term instanceof \WP_Term ? $this->resolve_object( $term ) : null;
			}
		}

		if ( is_numeric( $reference ) ) {
			$post = get_post( absint( $reference ) );

			return $post instanceof \WP_Post ? $this->resolve_object( $post ) : null;
		}

		return null;
	}

	private function translated_post( \WP_Post $post ): \WP_Post
	{
		$id = $this->translated_object_id( 'post', (int) $post->ID, $post->post_type );
		$translated = $id > 0 ? get_post( $id ) : null;

		return $translated instanceof \WP_Post ? $translated : $post;
	}

	private function translated_term( \WP_Term $term ): \WP_Term
	{
		$id = $this->translated_object_id( 'term', (int) $term->term_id, $term->taxonomy );
		$translated = $id > 0 ? get_term( $id, $term->taxonomy ) : null;

		return $translated instanceof \WP_Term ? $translated : $term;
	}

	private function translated_object_id( string $object_type, int $object_id, string $subtype ): int
	{
		$language = $this->current_language();

		if ( $language === '' ) {
			return $object_id;
		}

		if ( $object_type === 'post' && function_exists( 'pll_get_post' ) ) {
			$translated_id = (int) pll_get_post( $object_id, $language );

			if ( $translated_id > 0 ) {
				return $translated_id;
			}
		}

		if ( $object_type === 'term' && function_exists( 'pll_get_term' ) ) {
			$translated_id = (int) pll_get_term( $object_id, $language );

			if ( $translated_id > 0 ) {
				return $translated_id;
			}
		}

		if ( has_filter( 'wpml_object_id' ) ) {
			$translated_id = (int) apply_filters( 'wpml_object_id', $object_id, $subtype, true, $language );

			if ( $translated_id > 0 ) {
				return $translated_id;
			}
		}

		return $this->sitelingo_object_id( $object_type, $object_id, $language );
	}

	private function sitelingo_object_id( string $object_type, int $object_id, string $language ): int
	{
		if ( ! function_exists( 'sitelingo_current_language' ) || ! class_exists( 'SiteLingo\\Plugin' ) ) {
			return $object_id;
		}

		$plugin = \SiteLingo\Plugin::instance();
		$repository = is_object( $plugin ) && method_exists( $plugin, 'translation_repository' )
			? $plugin->translation_repository()
			: null;

		if ( ! is_object( $repository ) || ! method_exists( $repository, 'get_public_translation_id' ) ) {
			return $object_id;
		}

		$source_id = method_exists( $repository, 'get_source_object_id' )
			? (int) ( $repository->get_source_object_id( $object_type, $object_id ) ?? 0 )
			: 0;

		if ( $source_id === 0 ) {
			$meta_key = $object_type === 'term' ? '_sitelingo_source_term_id' : '_sitelingo_source_post_id';
			$source_id = $object_type === 'term'
				? (int) get_term_meta( $object_id, $meta_key, true )
				: (int) get_post_meta( $object_id, $meta_key, true );
		}

		$source_id = $source_id > 0 ? $source_id : $object_id;
		$translated_id = (int) $repository->get_public_translation_id( $object_type, $source_id, $language );

		return $translated_id > 0 ? $translated_id : $source_id;
	}

	private function current_language(): string
	{
		if ( function_exists( 'sitelingo_current_language' ) ) {
			$language = sanitize_key( (string) sitelingo_current_language() );

			if ( $language !== '' ) {
				return $language;
			}
		}

		if ( has_filter( 'wpml_current_language' ) ) {
			$language = sanitize_key( (string) apply_filters( 'wpml_current_language', null ) );

			if ( $language !== '' ) {
				return $language;
			}
		}

		return function_exists( 'pll_current_language' ) ? sanitize_key( (string) pll_current_language( 'slug' ) ) : '';
	}

	private function mark_active_items( array &$items, string $current_path ): bool
	{
		$has_active_item = false;

		foreach ( $items as &$item ) {
			$children_are_active = $this->mark_active_items( $item['children'], $current_path );
			$item_is_current     = $item['url'] !== '' && $this->path_for_url( $item['url'] ) === $current_path;
			$item['is_current']  = $item_is_current;
			$item['active']      = $item_is_current || $children_are_active;
			$item['sub_menu_active'] = $children_are_active;
			$has_active_item = $has_active_item || $item['active'];
		}

		unset( $item );

		return $has_active_item;
	}

	private function current_path(): string
	{
		$request_path = wp_parse_url( (string) ( $_SERVER['REQUEST_URI'] ?? '/' ), PHP_URL_PATH );

		return $this->normalize_path( is_string( $request_path ) ? $request_path : '/' );
	}

	private function path_for_url( string $url ): string
	{
		$url_parts  = wp_parse_url( $url );
		$home_parts = wp_parse_url( home_url( '/' ) );

		if ( ! is_array( $url_parts ) || ! empty( $url_parts['host'] ) && strtolower( (string) $url_parts['host'] ) !== strtolower( (string) ( $home_parts['host'] ?? '' ) ) ) {
			return '';
		}

		return $this->normalize_path( (string) ( $url_parts['path'] ?? '/' ) );
	}

	private function normalize_path( string $path ): string
	{
		$path = '/' . trim( $path, '/' );

		return $path === '//' ? '/' : $path;
	}

	private function first_string( array $item, array $keys ): string
	{
		foreach ( $keys as $key ) {
			if ( isset( $item[ $key ] ) && is_scalar( $item[ $key ] ) ) {
				$value = trim( (string) $item[ $key ] );

				if ( $value !== '' ) {
					return $value;
				}
			}
		}

		return '';
	}

	private function first_array( array $item, array $keys ): array
	{
		foreach ( $keys as $key ) {
			if ( isset( $item[ $key ] ) && is_array( $item[ $key ] ) ) {
				return $item[ $key ];
			}
		}

		return [];
	}

	private function is_truthy( mixed $value ): bool
	{
		return in_array( $value, [ true, 1, '1', 'yes', 'true' ], true );
	}
}
