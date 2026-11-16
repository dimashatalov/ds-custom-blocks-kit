<?php

namespace DS_Custom_Blocks_Kit\Modules\Settings;

use DS_Custom_Blocks_Kit\Modules\Page_Blocks\PageBlockTemplateDTO;

final class SettingsController
{
	private const PAGE_SLUG   = 'ds-custom-blocks-kit-settings';
	private const NONCE_ACTION = 'ds_custom_blocks_kit_settings';
	private string|false $page_hook = false;

	public function __construct( private readonly SettingsService $service )
	{
	}

	public function register(): void
	{
		add_action( 'admin_menu', [ $this, 'register_menu' ] );
		add_action( 'admin_enqueue_scripts', [ $this, 'enqueue_assets' ] );
		add_filter( 'plugin_action_links_' . plugin_basename( DS_CUSTOM_BLOCKS_KIT_FILE ), [ $this, 'add_settings_link' ] );
		add_action( 'wp_ajax_ds_cbk_settings_template_rows', [ $this, 'template_rows' ] );
		add_action( 'wp_ajax_ds_cbk_settings_category_rows', [ $this, 'category_rows' ] );
		add_action( 'wp_ajax_ds_cbk_settings_categories', [ $this, 'categories' ] );
		add_action( 'wp_ajax_ds_cbk_settings_export_templates', [ $this, 'export_templates' ] );
		add_action( 'wp_ajax_ds_cbk_settings_import_templates', [ $this, 'import_templates' ] );
		add_action( 'wp_ajax_ds_cbk_settings_get_template', [ $this, 'get_template' ] );
		add_action( 'wp_ajax_ds_cbk_settings_update_template', [ $this, 'update_template' ] );
		add_action( 'wp_ajax_ds_cbk_settings_set_template_status', [ $this, 'set_template_status' ] );
		add_action( 'wp_ajax_ds_cbk_settings_delete_template', [ $this, 'delete_template' ] );
		add_action( 'wp_ajax_ds_cbk_settings_create_category', [ $this, 'create_category' ] );
		add_action( 'wp_ajax_ds_cbk_settings_rename_category', [ $this, 'rename_category' ] );
		add_action( 'wp_ajax_ds_cbk_settings_delete_category', [ $this, 'delete_category' ] );
		add_action( 'wp_ajax_ds_cbk_settings_upload_template_image', [ $this, 'upload_template_image' ] );
		add_action( 'wp_ajax_ds_cbk_settings_save_css', [ $this, 'save_css_settings' ] );
	}

	public function add_settings_link( array $links ): array
	{
		if ( ! current_user_can( 'manage_options' ) ) {
			return $links;
		}

		array_unshift(
			$links,
			sprintf(
				'<a href="%1$s">%2$s</a>',
				esc_url( add_query_arg( 'page', self::PAGE_SLUG, admin_url( 'admin.php' ) ) ),
				esc_html__( 'Settings', 'ds-custom-blocks-kit' )
			)
		);

		return $links;
	}

	public function register_menu(): void
	{
		$this->page_hook = add_menu_page(
			__( 'DS Custom Blocks Kit', 'ds-custom-blocks-kit' ),
			__( 'DS Custom Blocks Kit', 'ds-custom-blocks-kit' ),
			'manage_options',
			self::PAGE_SLUG,
			[ $this, 'render_page' ],
			'dashicons-screenoptions',
			58
		);
	}

	public function enqueue_assets( string $hook ): void
	{
		if ( $hook !== $this->page_hook ) {
			return;
		}

		$plugin_url = plugin_dir_url( DS_CUSTOM_BLOCKS_KIT_FILE );
		$assets_dir = plugin_dir_path( DS_CUSTOM_BLOCKS_KIT_FILE ) . 'assets/';
		$table_css  = $assets_dir . 'vendor/simple-tables/simple-tables.css';
		$table_js   = $assets_dir . 'vendor/simple-tables/simple-tables.js';
		$style      = $assets_dir . 'css/ds_custom_blocks_kit_settings.css';
		$script     = $assets_dir . 'js/ds_custom_blocks_kit_settings.js';

		wp_enqueue_style( 'ds-cbk-simple-tables', $plugin_url . 'assets/vendor/simple-tables/simple-tables.css', [], (string) filemtime( $table_css ) );
		wp_enqueue_style( 'ds-cbk-settings', $plugin_url . 'assets/css/ds_custom_blocks_kit_settings.css', [ 'ds-cbk-simple-tables' ], (string) filemtime( $style ) );
		wp_enqueue_script( 'ds-cbk-simple-tables', $plugin_url . 'assets/vendor/simple-tables/simple-tables.js', [], (string) filemtime( $table_js ), true );
		wp_enqueue_script( 'ds-cbk-settings', $plugin_url . 'assets/js/ds_custom_blocks_kit_settings.js', [ 'ds-cbk-simple-tables' ], (string) filemtime( $script ), true );
		wp_localize_script(
			'ds-cbk-settings',
			'dsCustomBlocksKitSettingsConfig',
			[
				'ajaxUrl'          => admin_url( 'admin-ajax.php' ),
				'nonce'            => wp_create_nonce( self::NONCE_ACTION ),
				'actions'          => [
					'templateRows'    => 'ds_cbk_settings_template_rows',
					'categoryRows'    => 'ds_cbk_settings_category_rows',
					'categories'      => 'ds_cbk_settings_categories',
					'exportTemplates' => 'ds_cbk_settings_export_templates',
					'importTemplates' => 'ds_cbk_settings_import_templates',
					'getTemplate'     => 'ds_cbk_settings_get_template',
					'updateTemplate'  => 'ds_cbk_settings_update_template',
					'setStatus'       => 'ds_cbk_settings_set_template_status',
					'deleteTemplate'  => 'ds_cbk_settings_delete_template',
					'createCategory'  => 'ds_cbk_settings_create_category',
					'renameCategory'  => 'ds_cbk_settings_rename_category',
					'deleteCategory'  => 'ds_cbk_settings_delete_category',
					'uploadImage'     => 'ds_cbk_settings_upload_template_image',
					'saveCssSettings' => 'ds_cbk_settings_save_css',
				],
				'cssInlineEnabled' => $this->service->is_inline_css_enabled(),
				'maxImportSize'    => SettingsService::MAX_IMPORT_SIZE,
				'labels'           => [
					'error'                  => __( 'The request could not be completed.', 'ds-custom-blocks-kit' ),
					'confirmDeleteTemplate'  => __( 'Delete this template permanently?', 'ds-custom-blocks-kit' ),
					'confirmDeleteCategory'  => __( 'Delete this category?', 'ds-custom-blocks-kit' ),
					'templateSaved'          => __( 'Template updated.', 'ds-custom-blocks-kit' ),
					'templateDeleted'        => __( 'Template deleted.', 'ds-custom-blocks-kit' ),
					'templateStatusChanged'  => __( 'Template status updated.', 'ds-custom-blocks-kit' ),
					'categorySaved'          => __( 'Category saved.', 'ds-custom-blocks-kit' ),
					'categoryDeleted'        => __( 'Category deleted.', 'ds-custom-blocks-kit' ),
					'cssSettingsSaved'       => __( 'CSS settings saved.', 'ds-custom-blocks-kit' ),
					'exportTemplates'        => __( 'Export JSON', 'ds-custom-blocks-kit' ),
					'importTemplates'        => __( 'Import templates', 'ds-custom-blocks-kit' ),
					'exportingTemplates'     => __( 'Exporting…', 'ds-custom-blocks-kit' ),
					'importingTemplates'     => __( 'Importing…', 'ds-custom-blocks-kit' ),
					'templatesExported'      => __( 'Templates exported as JSON.', 'ds-custom-blocks-kit' ),
					'templatesImported'      => __( 'Imported %1$s templates, skipped %2$s existing and %3$s failed, and created %4$s categories.', 'ds-custom-blocks-kit' ),
					'selectImportFile'       => __( 'Choose a JSON export file first.', 'ds-custom-blocks-kit' ),
					'importFileTooLarge'     => __( 'The selected file exceeds the 50 MB import limit.', 'ds-custom-blocks-kit' ),
					'templateEmpty'          => __( 'No page block templates found.', 'ds-custom-blocks-kit' ),
					'categoryEmpty'          => __( 'No page block categories found.', 'ds-custom-blocks-kit' ),
					'allCategories'          => __( 'All categories', 'ds-custom-blocks-kit' ),
					'templateName'           => __( 'Name', 'ds-custom-blocks-kit' ),
					'templateSlug'           => __( 'Slug', 'ds-custom-blocks-kit' ),
					'categoryName'           => __( 'Category', 'ds-custom-blocks-kit' ),
					'status'                 => __( 'Status', 'ds-custom-blocks-kit' ),
					'updated'                => __( 'Updated', 'ds-custom-blocks-kit' ),
					'actions'                => __( 'Actions', 'ds-custom-blocks-kit' ),
					'templates'              => __( 'Templates', 'ds-custom-blocks-kit' ),
					'createCategoryTitle'    => __( 'Create category', 'ds-custom-blocks-kit' ),
					'renameCategoryTitle'    => __( 'Rename category', 'ds-custom-blocks-kit' ),
				],
			]
		);
	}

	public function render_page(): void
	{
		if ( ! current_user_can( 'manage_options' ) ) {
			return;
		}

		require plugin_dir_path( DS_CUSTOM_BLOCKS_KIT_FILE ) . 'includes/templates/settings-page.php';
	}

	public function template_rows(): void
	{
		$this->guard( $_GET );
		wp_send_json( $this->service->query_templates( SettingsQueryDTO::from_request( wp_unslash( $_GET ) ) ) );
	}

	public function category_rows(): void
	{
		$this->guard( $_GET );
		wp_send_json( $this->service->query_categories( SettingsQueryDTO::from_request( wp_unslash( $_GET ) ) ) );
	}

	public function categories(): void
	{
		$this->respond( fn (): array => $this->service->categories() );
	}

	public function export_templates(): void
	{
		$this->respond( fn (): array => $this->service->export_templates() );
	}

	public function import_templates(): void
	{
		$this->respond(
			fn (): array => $this->service->import_templates(
				$this->uploaded_json( $_FILES['file'] ?? [] ),
				get_current_user_id()
			)
		);
	}

	public function get_template(): void
	{
		$this->respond( fn (): array => $this->service->get_template( absint( $_POST['templateId'] ?? 0 ) ) );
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

	public function set_template_status(): void
	{
		$this->respond(
			fn (): array => $this->service->set_template_status(
				absint( $_POST['templateId'] ?? 0 ),
				sanitize_key( wp_unslash( (string) ( $_POST['status'] ?? '' ) ) ),
				get_current_user_id()
			)
		);
	}

	public function delete_template(): void
	{
		$this->respond( fn (): array => [ 'id' => $this->service->delete_template( absint( $_POST['templateId'] ?? 0 ) ) ] );
	}

	public function create_category(): void
	{
		$this->respond(
			fn (): array => $this->service->create_category(
				sanitize_text_field( wp_unslash( (string) ( $_POST['name'] ?? '' ) ) ),
				get_current_user_id()
			)
		);
	}

	public function rename_category(): void
	{
		$this->respond(
			fn (): array => $this->service->rename_category(
				absint( $_POST['categoryId'] ?? 0 ),
				sanitize_text_field( wp_unslash( (string) ( $_POST['name'] ?? '' ) ) ),
				get_current_user_id()
			)
		);
	}

	public function delete_category(): void
	{
		$this->respond( fn (): array => [ 'id' => $this->service->delete_category( absint( $_POST['categoryId'] ?? 0 ) ) ] );
	}

	public function upload_template_image(): void
	{
		$this->respond( fn (): array => $this->service->upload_template_image( $_FILES['image'] ?? [] ) );
	}

	public function save_css_settings(): void
	{
		$this->respond( fn (): array => $this->service->save_inline_css_setting( ! empty( $_POST['inlineAllStyles'] ) ) );
	}

	private function respond( callable $callback ): void
	{
		$this->guard( $_POST );

		try {
			wp_send_json_success( $callback() );
		} catch ( \Throwable $error ) {
			wp_send_json_error( [ 'message' => $error->getMessage() ], 400 );
		}
	}

	private function guard( array $request ): void
	{
		$nonce = sanitize_text_field( wp_unslash( (string) ( $request['nonce'] ?? '' ) ) );

		if ( ! wp_verify_nonce( $nonce, self::NONCE_ACTION ) ) {
			wp_send_json_error( [ 'message' => __( 'The request has expired. Refresh the settings page and try again.', 'ds-custom-blocks-kit' ) ], 403 );
		}

		if ( ! current_user_can( 'manage_options' ) ) {
			wp_send_json_error( [ 'message' => __( 'Administrator access is required.', 'ds-custom-blocks-kit' ) ], 403 );
		}
	}

	private function uploaded_json( array $file ): string
	{
		if ( (int) ( $file['error'] ?? UPLOAD_ERR_NO_FILE ) !== UPLOAD_ERR_OK || empty( $file['tmp_name'] ) ) {
			throw new \InvalidArgumentException( __( 'Choose a JSON export file to import.', 'ds-custom-blocks-kit' ) );
		}

		if ( ! str_ends_with( strtolower( sanitize_file_name( (string) ( $file['name'] ?? '' ) ) ), '.json' ) ) {
			throw new \InvalidArgumentException( __( 'The selected file must have a .json extension.', 'ds-custom-blocks-kit' ) );
		}

		if ( (int) ( $file['size'] ?? 0 ) > SettingsService::MAX_IMPORT_SIZE ) {
			throw new \InvalidArgumentException( __( 'The JSON file is larger than the 50 MB import limit.', 'ds-custom-blocks-kit' ) );
		}

		$json = file_get_contents( $file['tmp_name'] );

		if ( ! is_string( $json ) ) {
			throw new \RuntimeException( __( 'The selected JSON file could not be read.', 'ds-custom-blocks-kit' ) );
		}

		return $json;
	}
}
