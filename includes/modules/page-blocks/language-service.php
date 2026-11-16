<?php

namespace DS_Custom_Blocks_Kit\Modules\Page_Blocks;

final class LanguageService
{
	public function active_language(): string
	{
		$language = '';

		if ( has_filter( 'wpml_current_language' ) ) {
			$language = (string) apply_filters( 'wpml_current_language', null );
		} elseif ( function_exists( 'pll_current_language' ) ) {
			$language = (string) pll_current_language( 'slug' );
		}

		$language = $language ?: determine_locale();

		return (string) apply_filters( 'ds_custom_blocks_kit_object_selector_language', $language );
	}

	public function post_query_args( array $args, string $language ): array
	{
		$args['suppress_filters'] = false;

		if ( $this->has_translation_plugin() ) {
			$args['lang'] = $language;
		}

		return (array) apply_filters(
			'ds_custom_blocks_kit_object_selector_post_query_args',
			$args,
			$language
		);
	}

	public function term_query_args( array $args, string $language ): array
	{
		if ( $this->has_translation_plugin() ) {
			$args['lang'] = $language;
		}

		return (array) apply_filters(
			'ds_custom_blocks_kit_object_selector_term_query_args',
			$args,
			$language
		);
	}

	public function post_matches( \WP_Post $post, string $language ): bool
	{
		if ( function_exists( 'pll_is_translated_post_type' ) && pll_is_translated_post_type( $post->post_type ) ) {
			return pll_get_post_language( $post->ID, 'slug' ) === $language;
		}

		if ( has_filter( 'wpml_element_language_code' ) ) {
			$element_language = apply_filters(
				'wpml_element_language_code',
				null,
				[ 'element_id' => $post->ID, 'element_type' => $post->post_type ]
			);

			return ! $element_language || $element_language === $language;
		}

		return (bool) apply_filters(
			'ds_custom_blocks_kit_object_selector_post_matches_language',
			true,
			$post,
			$language
		);
	}

	public function term_matches( \WP_Term $term, string $language ): bool
	{
		if ( function_exists( 'pll_is_translated_taxonomy' ) && pll_is_translated_taxonomy( $term->taxonomy ) ) {
			return pll_get_term_language( $term->term_id, 'slug' ) === $language;
		}

		if ( has_filter( 'wpml_element_language_code' ) ) {
			$element_language = apply_filters(
				'wpml_element_language_code',
				null,
				[ 'element_id' => $term->term_taxonomy_id, 'element_type' => $term->taxonomy ]
			);

			return ! $element_language || $element_language === $language;
		}

		return (bool) apply_filters(
			'ds_custom_blocks_kit_object_selector_term_matches_language',
			true,
			$term,
			$language
		);
	}

	private function has_translation_plugin(): bool
	{
		return has_filter( 'wpml_current_language' ) || function_exists( 'pll_current_language' );
	}
}
