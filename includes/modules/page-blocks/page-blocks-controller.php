<?php

namespace DS_Custom_Blocks_Kit\Modules\Page_Blocks;

final class PageBlocksController
{
	private const NONCE_ACTION = 'ds_custom_blocks_kit_templates';

	public function __construct(
		private readonly PageBlocksService $service,
		private readonly ObjectSearchService $object_search_service,
		private readonly TemplateImageService $template_image_service,
		private readonly PageBlockRendererService $renderer_service
	)
	{
	}

	public function register(): void
	{
		add_action( 'plugins_loaded', [ $this->service, 'maybe_install' ] );
		add_action( 'wp_ajax_ds_cbk_template_library', [ $this, 'get_library' ] );
		add_action( 'wp_ajax_ds_cbk_save_template', [ $this, 'save_template' ] );
		add_action( 'wp_ajax_ds_cbk_update_template', [ $this, 'update_template' ] );
		add_action( 'wp_ajax_ds_cbk_delete_template', [ $this, 'delete_template' ] );
		add_action( 'wp_ajax_ds_cbk_create_category', [ $this, 'create_category' ] );
		add_action( 'wp_ajax_ds_cbk_rename_category', [ $this, 'rename_category' ] );
		add_action( 'wp_ajax_ds_cbk_delete_category', [ $this, 'delete_category' ] );
		add_action( 'wp_ajax_ds_cbk_search_objects', [ $this, 'search_objects' ] );
		add_action( 'wp_ajax_ds_cbk_resolve_object', [ $this, 'resolve_object' ] );
		add_action( 'wp_ajax_ds_cbk_upload_template_image', [ $this, 'upload_template_image' ] );
	}

	public function get_library(): void
	{
		$this->respond( fn (): array => $this->service->get_library() );
	}

	public function save_template(): void
	{
		$this->respond(
			fn (): array => $this->service->save_template( PageBlockTemplateDTO::from_request( $_POST ), get_current_user_id() )
		);
	}

	public function update_template(): void
	{
		$this->respond(
			fn (): array => $this->service->update_template(
				absint( $_POST['templateId'] ?? 0 ),
				PageBlockTemplateDTO::from_request( $_POST ),
				sanitize_key( wp_unslash( (string) ( $_POST['status'] ?? 'active' ) ) ),
				get_current_user_id()
			)
		);
	}

	public function delete_template(): void
	{
		$this->respond(
			fn (): array => [ 'id' => $this->service->delete_template( absint( $_POST['templateId'] ?? 0 ) ) ]
		);
	}

	public function create_category(): void
	{
		$this->respond(
			fn (): array => $this->service->create_category(
				wp_unslash( (string) ( $_POST['name'] ?? '' ) ),
				get_current_user_id()
			)
		);
	}

	public function rename_category(): void
	{
		$this->respond(
			fn (): array => $this->service->rename_category(
				absint( $_POST['categoryId'] ?? 0 ),
				wp_unslash( (string) ( $_POST['name'] ?? '' ) ),
				get_current_user_id()
			)
		);
	}

	public function delete_category(): void
	{
		$this->respond(
			fn (): array => [
				'id' => $this->service->delete_category( absint( $_POST['categoryId'] ?? 0 ) ),
			]
		);
	}

	public function search_objects(): void
	{
		$this->respond(
			fn (): array => $this->object_search_service->search(
				sanitize_text_field( wp_unslash( (string) ( $_POST['search'] ?? '' ) ) ),
				sanitize_text_field( wp_unslash( (string) ( $_POST['filter'] ?? 'all' ) ) ),
				absint( $_POST['page'] ?? 1 ),
				absint( $_POST['selectedId'] ?? 0 ),
				sanitize_key( wp_unslash( (string) ( $_POST['selectedType'] ?? '' ) ) )
			)
		);
	}

	public function resolve_object(): void
	{
		$this->respond(
			fn (): ?array => $this->object_search_service->resolve(
				absint( $_POST['id'] ?? 0 ),
				sanitize_key( wp_unslash( (string) ( $_POST['type'] ?? '' ) ) )
			)
		);
	}

	public function upload_template_image(): void
	{
		$this->respond( fn (): array => $this->template_image_service->upload( $_FILES['image'] ?? [] ) );
	}

	public function render_html( array $attributes ): string
	{
		return $this->renderer_service->render( $attributes );
	}

	public static function nonce_action(): string
	{
		return self::NONCE_ACTION;
	}

	public function active_language(): string
	{
		return $this->object_search_service->active_language();
	}

	private function respond( callable $callback ): void
	{
		$nonce = sanitize_text_field( wp_unslash( (string) ( $_POST['nonce'] ?? '' ) ) );

		if ( ! wp_verify_nonce( $nonce, self::NONCE_ACTION ) ) {
			wp_send_json_error( [ 'message' => __( 'The request has expired. Refresh the editor and try again.', 'ds-custom-blocks-kit' ) ], 403 );
		}

		if ( ! current_user_can( 'manage_options' ) ) {
			wp_send_json_error( [ 'message' => __( 'Administrator access is required.', 'ds-custom-blocks-kit' ) ], 403 );
		}

		try {
			wp_send_json_success( $callback() );
		} catch ( \Throwable $error ) {
			wp_send_json_error( [ 'message' => $error->getMessage() ], 400 );
		}
	}
}
