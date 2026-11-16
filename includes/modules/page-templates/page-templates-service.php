<?php

namespace DS_Custom_Blocks_Kit\Modules\Page_Templates;

final class PageTemplatesService
{
	public const POST_TYPE              = 'ds_cbk_page_template';
	public const META_BUILTIN           = '_ds_cbk_page_template_builtin';
	public const META_TEMPLATE_KEY      = '_ds_cbk_page_template_key';
	public const META_SELECTED_TEMPLATE = '_ds_cbk_page_template_id';
	public const META_SELECTION_EXPLICIT = '_ds_cbk_page_template_explicit';

	public function __construct( private readonly PageTemplatesRepository $repository )
	{
	}

	public function register_post_type(): void
	{
		$labels = [
			'name'                  => __( 'Page Templates', 'ds-custom-blocks-kit' ),
			'singular_name'         => __( 'Page Template', 'ds-custom-blocks-kit' ),
			'menu_name'             => __( 'Page Templates', 'ds-custom-blocks-kit' ),
			'name_admin_bar'        => __( 'Page Template', 'ds-custom-blocks-kit' ),
			'add_new'               => __( 'Add New', 'ds-custom-blocks-kit' ),
			'add_new_item'          => __( 'Add New Page Template', 'ds-custom-blocks-kit' ),
			'edit_item'             => __( 'Edit Page Template', 'ds-custom-blocks-kit' ),
			'new_item'              => __( 'New Page Template', 'ds-custom-blocks-kit' ),
			'view_item'             => __( 'View Page Template', 'ds-custom-blocks-kit' ),
			'search_items'          => __( 'Search Page Templates', 'ds-custom-blocks-kit' ),
			'not_found'             => __( 'No page templates found.', 'ds-custom-blocks-kit' ),
			'not_found_in_trash'    => __( 'No page templates found in Trash.', 'ds-custom-blocks-kit' ),
			'all_items'             => __( 'All Page Templates', 'ds-custom-blocks-kit' ),
			'item_published'        => __( 'Page template published.', 'ds-custom-blocks-kit' ),
			'item_updated'          => __( 'Page template updated.', 'ds-custom-blocks-kit' ),
		];

		register_post_type(
			self::POST_TYPE,
			[
				'labels'              => $labels,
				'public'              => false,
				'publicly_queryable'  => false,
				'show_ui'             => true,
				'show_in_menu'        => true,
				'show_in_rest'        => true,
				'has_archive'         => false,
				'rewrite'             => false,
				'menu_position'       => 59,
				'menu_icon'           => 'dashicons-layout',
				'supports'            => [ 'title', 'editor' ],
				'capability_type'     => 'post',
				'map_meta_cap'        => true,
			]
		);
	}

	public function seed_builtins(): void
	{
		$existing = [];

		foreach ( $this->repository->get_builtin_templates() as $template ) {
			$existing[ $template->key ] = true;
		}

		foreach ( PageTemplateModel::built_in_definitions() as $definition ) {
			if ( ! isset( $existing[ $definition['key'] ] ) ) {
				$this->repository->create_builtin( $definition['key'], $definition['title'] );
			}
		}
	}

	public function templates(): array
	{
		return array_map(
			static fn ( PageTemplateModel $template ): array => $template->to_array(),
			$this->repository->get_templates_for_selector()
		);
	}

	public function selected_template_id( \WP_Post $post ): int
	{
		$saved_id = $this->repository->get_saved_selection( $post->ID );

		if ( $this->repository->is_selection_explicit( $post->ID ) && $this->repository->get_template( $saved_id ) !== null ) {
			return $saved_id;
		}

		if ( $this->is_home_page( $post ) ) {
			$home_id = $this->repository->get_template_id_by_key( 'home-page' );

			if ( $home_id > 0 ) {
				return $home_id;
			}
		}

		if ( $this->repository->get_template( $saved_id ) !== null ) {
			return $saved_id;
		}

		return $this->default_template_id();
	}

	public function template_for_render( \WP_Post $post ): ?\WP_Post
	{
		$saved_id = $this->repository->get_saved_selection( $post->ID );
		$template = $saved_id > 0 ? $this->repository->get_template_post( $saved_id ) : null;

		return $template ?? $this->repository->get_template_post_by_slug( 'inner-page' );
	}

	public function save_selection( \WP_Post $post, int $template_id, bool $explicit ): bool
	{
		if ( $explicit ) {
			if ( $this->repository->get_template( $template_id ) === null ) {
				return false;
			}
		} else {
			$template_id = $this->default_template_id( $post );
		}

		if ( $template_id === 0 ) {
			return false;
		}

		$this->repository->save_selection( $post->ID, $template_id, $explicit );

		return true;
	}

	public function is_builtin( int $template_id ): bool
	{
		return $this->repository->is_builtin( $template_id );
	}

	private function default_template_id( ?\WP_Post $post = null ): int
	{
		$key = $post && $this->is_home_page( $post ) ? 'home-page' : 'inner-page';
		$id  = $this->repository->get_template_id_by_key( $key );

		return $id ?: $this->repository->get_template_id_by_key( 'inner-page' );
	}

	private function is_home_page( \WP_Post $post ): bool
	{
		if ( $post->post_type !== 'page' ) {
			return false;
		}

		$front_page_id = absint( get_option( 'page_on_front' ) );

		if ( get_option( 'show_on_front' ) === 'page' && $front_page_id > 0 && $front_page_id === $post->ID ) {
			return true;
		}

		return in_array( sanitize_title( $post->post_name ), [ 'home', 'home-page', 'homepage' ], true )
			|| in_array( sanitize_title( $post->post_title ), [ 'home', 'home-page', 'homepage' ], true );
	}
}
