<?php

namespace DS_Custom_Blocks_Kit\Modules\Page_Templates;

final class PageTemplatesController
{
	private const META_BOX_ID   = 'ds-cbk-page-template';
	private const NONCE_ACTION  = 'ds_cbk_save_page_template';
	private const SCRIPT_HANDLE = 'ds-cbk-page-template-selector';

	public function __construct( private readonly PageTemplatesService $service )
	{
	}

	public function register(): void
	{
		add_action( 'init', [ $this->service, 'register_post_type' ] );
		add_action( 'init', [ $this->service, 'seed_builtins' ], 20 );
		add_action( 'add_meta_boxes', [ $this, 'register_meta_box' ] );
		add_action( 'save_post', [ $this, 'save_page_template' ], 10, 2 );
		add_action( 'admin_enqueue_scripts', [ $this, 'enqueue_selector_script' ] );
		add_filter( 'pre_trash_post', [ $this, 'prevent_builtin_trash' ], 10, 3 );
		add_filter( 'pre_delete_post', [ $this, 'prevent_builtin_delete' ], 10, 3 );
		add_filter( 'map_meta_cap', [ $this, 'prevent_builtin_delete_capability' ], 10, 4 );
		add_filter( 'post_row_actions', [ $this, 'filter_row_actions' ], 10, 2 );
		add_filter( 'bulk_actions-edit-' . PageTemplatesService::POST_TYPE, [ $this, 'filter_bulk_actions' ] );
	}

	public function register_meta_box(): void
	{
		foreach ( [ 'page', 'post' ] as $post_type ) {
			add_meta_box(
				self::META_BOX_ID,
				__( 'Page Template', 'ds-custom-blocks-kit' ),
				[ $this, 'render_meta_box' ],
				$post_type,
				'side',
				'default'
			);
		}
	}

	public function render_meta_box( \WP_Post $post ): void
	{
		wp_nonce_field( self::NONCE_ACTION, 'ds_cbk_page_template_nonce' );
		$selected_id = $this->service->selected_template_id( $post );
		$explicit    = get_post_meta( $post->ID, PageTemplatesService::META_SELECTION_EXPLICIT, true ) === '1';
		$templates   = $this->service->templates();
		?>
		<p><?php esc_html_e( 'Choose the page template for this page or post.', 'ds-custom-blocks-kit' ); ?></p>
		<select id="ds-cbk-page-template" name="ds_cbk_page_template_id" data-page-template-select style="max-width:100%;width:100%;">
			<?php foreach ( $templates as $template ) : ?>
				<option value="<?php echo esc_attr( (string) $template['id'] ); ?>" <?php selected( (int) $template['id'], $selected_id ); ?>>
					<?php echo esc_html( $template['title'] ); ?>
				</option>
			<?php endforeach; ?>
		</select>
		<input type="hidden" name="ds_cbk_page_template_explicit" value="<?php echo $explicit ? '1' : '0'; ?>" data-page-template-explicit>
		<?php
	}

	public function save_page_template( int $post_id, \WP_Post $post ): void
	{
		if ( ! in_array( $post->post_type, [ 'page', 'post' ], true )
			|| wp_is_post_autosave( $post_id )
			|| wp_is_post_revision( $post_id )
			|| ! isset( $_POST['ds_cbk_page_template_nonce'] ) ) {
			return;
		}

		$nonce = sanitize_text_field( wp_unslash( (string) $_POST['ds_cbk_page_template_nonce'] ) );

		if ( ! wp_verify_nonce( $nonce, self::NONCE_ACTION ) || ! current_user_can( 'edit_post', $post_id ) ) {
			return;
		}

		$this->service->save_selection(
			$post,
			absint( $_POST['ds_cbk_page_template_id'] ?? 0 ),
			wp_unslash( (string) ( $_POST['ds_cbk_page_template_explicit'] ?? '0' ) ) === '1'
		);
	}

	public function enqueue_selector_script( string $hook ): void
	{
		$screen = get_current_screen();

		if ( ! in_array( $hook, [ 'post.php', 'post-new.php' ], true )
			|| ! $screen
			|| ! in_array( $screen->post_type, [ 'page', 'post' ], true ) ) {
			return;
		}

		wp_enqueue_script(
			self::SCRIPT_HANDLE,
			plugin_dir_url( DS_CUSTOM_BLOCKS_KIT_FILE ) . 'assets/js/ds_custom_blocks_kit_page_template_selector.js',
			[],
			DS_CUSTOM_BLOCKS_KIT_VERSION,
			true
		);
	}

	public function prevent_builtin_trash( $pre, \WP_Post $post, string $previous_status )
	{
		return $post->post_type === PageTemplatesService::POST_TYPE && $this->service->is_builtin( $post->ID ) ? false : $pre;
	}

	public function prevent_builtin_delete( $pre, \WP_Post $post, bool $force_delete )
	{
		return $post->post_type === PageTemplatesService::POST_TYPE && $this->service->is_builtin( $post->ID ) ? false : $pre;
	}

	public function prevent_builtin_delete_capability( array $caps, string $cap, int $user_id, array $args ): array
	{
		if ( $cap !== 'delete_post' ) {
			return $caps;
		}

		$post_id = absint( $args[0] ?? 0 );

		if ( $post_id > 0 && $this->service->is_builtin( $post_id ) ) {
			return [ 'do_not_allow' ];
		}

		return $caps;
	}

	public function filter_row_actions( array $actions, \WP_Post $post ): array
	{
		if ( $post->post_type === PageTemplatesService::POST_TYPE && $this->service->is_builtin( $post->ID ) ) {
			unset( $actions['trash'], $actions['delete'] );
		}

		return $actions;
	}

	public function filter_bulk_actions( array $actions ): array
	{
		unset( $actions['trash'], $actions['delete'], $actions['bulk-delete'] );

		return $actions;
	}
}
