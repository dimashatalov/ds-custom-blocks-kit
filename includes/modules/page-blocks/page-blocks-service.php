<?php

namespace DS_Custom_Blocks_Kit\Modules\Page_Blocks;

final class PageBlocksService
{
	private const SCHEMA_VERSION_OPTION = 'ds_custom_blocks_kit_schema_version';
	private const SCHEMA_VERSION        = '2';

	public function __construct( private readonly PageBlocksRepository $repository )
	{
	}

	public function maybe_install(): void
	{
		if ( get_option( self::SCHEMA_VERSION_OPTION ) !== self::SCHEMA_VERSION ) {
			$this->install();
		}
	}

	public function install(): void
	{
		$this->repository->install();
		update_option( self::SCHEMA_VERSION_OPTION, self::SCHEMA_VERSION );
		$this->ensure_default_category();
	}

	public function get_library(): array
	{
		$this->ensure_default_category();

		return [
			'categories' => $this->repository->get_categories(),
			'templates'  => $this->repository->get_templates(),
		];
	}

	public function get_template( int $template_id ): array
	{
		$template = $this->repository->get_template( $template_id );

		if ( $template === null ) {
			throw new \InvalidArgumentException( __( 'The selected template does not exist.', 'ds-custom-blocks-kit' ) );
		}

		return $template;
	}

	public function get_categories(): array
	{
		$this->ensure_default_category();

		return $this->repository->get_categories();
	}

	public function query_templates( array $query ): array
	{
		return $this->repository->query_templates( $query );
	}

	public function query_categories( array $query ): array
	{
		$this->ensure_default_category();

		return $this->repository->query_categories( $query );
	}

	public function save_template( PageBlockTemplateDTO $template, int $user_id ): array
	{
		if ( ! $this->repository->category_exists( $template->category_id ) ) {
			throw new \InvalidArgumentException( __( 'The selected category does not exist.', 'ds-custom-blocks-kit' ) );
		}

		$slug        = $this->unique_slug( $template->slug );
		$template_id = $this->repository->create_template( $template, $slug, $user_id );
		do_action( 'ds_cbk_page_block_template_changed' );

		return $this->repository->get_template( $template_id ) ?? [];
	}

	public function update_template( int $template_id, PageBlockTemplateDTO $template, string $status, int $user_id ): array
	{
		if ( $template_id === 0 || ! $this->repository->template_exists( $template_id ) ) {
			throw new \InvalidArgumentException( __( 'The selected template does not exist.', 'ds-custom-blocks-kit' ) );
		}

		if ( ! $this->repository->category_exists( $template->category_id ) ) {
			throw new \InvalidArgumentException( __( 'The selected category does not exist.', 'ds-custom-blocks-kit' ) );
		}

		if ( ! in_array( $status, [ 'active', 'disabled' ], true ) ) {
			throw new \InvalidArgumentException( __( 'The selected status is invalid.', 'ds-custom-blocks-kit' ) );
		}

		$slug = $this->unique_slug( $template->slug, $template_id );
		$this->repository->update_template( $template_id, $template, $slug, $status, $user_id );
		do_action( 'ds_cbk_page_block_template_changed' );

		return $this->get_template( $template_id );
	}

	public function set_template_status( int $template_id, string $status, int $user_id ): array
	{
		if ( $template_id === 0 || ! $this->repository->template_exists( $template_id ) ) {
			throw new \InvalidArgumentException( __( 'The selected template does not exist.', 'ds-custom-blocks-kit' ) );
		}

		if ( ! in_array( $status, [ 'active', 'disabled' ], true ) ) {
			throw new \InvalidArgumentException( __( 'The selected status is invalid.', 'ds-custom-blocks-kit' ) );
		}

		$this->repository->set_template_status( $template_id, $status, $user_id );
		do_action( 'ds_cbk_page_block_template_changed' );

		return $this->get_template( $template_id );
	}

	public function delete_template( int $template_id ): int
	{
		if ( $template_id === 0 || ! $this->repository->template_exists( $template_id ) ) {
			throw new \InvalidArgumentException( __( 'The selected template does not exist.', 'ds-custom-blocks-kit' ) );
		}

		$this->repository->delete_template( $template_id );
		do_action( 'ds_cbk_page_block_template_changed' );

		return $template_id;
	}

	public function create_category( string $name, int $user_id ): array
	{
		$name = sanitize_text_field( $name );

		if ( $name === '' ) {
			throw new \InvalidArgumentException( __( 'Category name is required.', 'ds-custom-blocks-kit' ) );
		}

		return [
			'id'   => $this->repository->create_category( $name, $user_id ),
			'name' => $name,
		];
	}

	public function rename_category( int $category_id, string $name, int $user_id ): array
	{
		$name = sanitize_text_field( $name );

		if ( $category_id === 0 || $name === '' || ! $this->repository->category_exists( $category_id ) ) {
			throw new \InvalidArgumentException( __( 'A valid category and name are required.', 'ds-custom-blocks-kit' ) );
		}

		$this->repository->rename_category( $category_id, $name, $user_id );

		return [ 'id' => $category_id, 'name' => $name ];
	}

	public function delete_category( int $category_id ): int
	{
		if ( $category_id === 0 || ! $this->repository->category_exists( $category_id ) ) {
			throw new \InvalidArgumentException( __( 'The selected category does not exist.', 'ds-custom-blocks-kit' ) );
		}

		if ( $this->repository->category_has_templates( $category_id ) ) {
			throw new \RuntimeException( __( 'Move or remove the templates in this category before deleting it.', 'ds-custom-blocks-kit' ) );
		}

		if ( count( $this->repository->get_categories() ) === 1 ) {
			throw new \RuntimeException( __( 'At least one template category is required.', 'ds-custom-blocks-kit' ) );
		}

		$this->repository->delete_category( $category_id );

		return $category_id;
	}

	private function ensure_default_category(): void
	{
		if ( $this->repository->get_categories() === [] ) {
			$this->repository->create_category( __( 'General', 'ds-custom-blocks-kit' ), 0 );
		}
	}

	private function unique_slug( string $requested_slug, int $exclude_id = 0 ): string
	{
		$base = substr( sanitize_title( $requested_slug ) ?: 'template', 0, 191 );
		$slug = $base;
		$next = 2;

		while ( $this->repository->slug_exists( $slug, $exclude_id ) ) {
			$suffix = '-' . $next;
			$slug   = substr( $base, 0, 191 - strlen( $suffix ) ) . $suffix;
			$next++;
		}

		return $slug;
	}
}
