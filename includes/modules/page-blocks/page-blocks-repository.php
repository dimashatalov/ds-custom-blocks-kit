<?php

namespace DS_Custom_Blocks_Kit\Modules\Page_Blocks;

final class PageBlocksRepository
{
	private const BLOCKS_TABLE_SUFFIX     = 'ds_custom_blocks_kit__blocks';
	private const CATEGORIES_TABLE_SUFFIX = 'ds_custom_blocks_kit__block_categories';

	public function install(): void
	{
		global $wpdb;

		require_once ABSPATH . 'wp-admin/includes/upgrade.php';

		$charset_collate  = $wpdb->get_charset_collate();
		$blocks_table     = $this->blocks_table();
		$categories_table = $this->categories_table();

		dbDelta(
			"CREATE TABLE {$categories_table} (
				id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
				name varchar(191) NOT NULL,
				create_time datetime NOT NULL,
				update_time datetime NOT NULL,
				creator_user_id bigint(20) unsigned NOT NULL DEFAULT 0,
				last_update_user_id bigint(20) unsigned NOT NULL DEFAULT 0,
				PRIMARY KEY  (id),
				UNIQUE KEY name (name)
			) {$charset_collate};"
		);

		dbDelta(
			"CREATE TABLE {$blocks_table} (
				id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
				category_id bigint(20) unsigned NOT NULL,
				name varchar(191) NOT NULL,
				slug varchar(191) NOT NULL,
				large_text longtext NOT NULL,
				status varchar(20) NOT NULL DEFAULT 'active',
				create_time datetime NOT NULL,
				update_time datetime NOT NULL,
				creator_user_id bigint(20) unsigned NOT NULL DEFAULT 0,
				last_update_user_id bigint(20) unsigned NOT NULL DEFAULT 0,
				PRIMARY KEY  (id),
				UNIQUE KEY slug (slug),
				KEY category_id (category_id),
				KEY status (status)
			) {$charset_collate};"
		);
	}

	public function get_categories(): array
	{
		global $wpdb;

		$rows = $wpdb->get_results( "SELECT id, name FROM {$this->categories_table()} ORDER BY name ASC" );

		return array_map(
			static fn ( object $row ): array => [
				'id'   => (int) $row->id,
				'name' => (string) $row->name,
			],
			$rows
		);
	}

	public function get_templates( bool $active_only = false ): array
	{
		global $wpdb;

		$blocks_table      = $this->blocks_table();
		$categories_table  = $this->categories_table();
		$status_filter     = $active_only ? "WHERE blocks.status = 'active'" : '';
		$rows              = $wpdb->get_results(
			"SELECT blocks.*, categories.name AS category_name
			FROM {$blocks_table} blocks
			INNER JOIN {$categories_table} categories ON categories.id = blocks.category_id
			{$status_filter}
			ORDER BY categories.name ASC, blocks.name ASC"
		);

		return array_map(
			static fn ( object $row ): array => PageBlockTemplateModel::from_row( $row )->to_array(),
			$rows
		);
	}

	public function create_template( PageBlockTemplateDTO $template, string $slug, int $user_id ): int
	{
		global $wpdb;

		$now = current_time( 'mysql' );

		$wpdb->insert(
			$this->blocks_table(),
			[
				'category_id'         => $template->category_id,
				'name'                => $template->name,
				'slug'                => $slug,
				'large_text'          => wp_json_encode( $template->payload(), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE ),
				'status'              => 'active',
				'create_time'         => $now,
				'update_time'         => $now,
				'creator_user_id'     => $user_id,
				'last_update_user_id' => $user_id,
			],
			[ '%d', '%s', '%s', '%s', '%s', '%s', '%s', '%d', '%d' ]
		);

		if ( ! $wpdb->insert_id ) {
			throw new \RuntimeException( __( 'The template could not be saved.', 'ds-custom-blocks-kit' ) );
		}

		return (int) $wpdb->insert_id;
	}

	public function update_template( int $template_id, PageBlockTemplateDTO $template, string $slug, string $status, int $user_id ): void
	{
		global $wpdb;

		$result = $wpdb->update(
			$this->blocks_table(),
			[
				'category_id'         => $template->category_id,
				'name'                => $template->name,
				'slug'                => $slug,
				'large_text'          => wp_json_encode( $template->payload(), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE ),
				'status'              => $status,
				'update_time'         => current_time( 'mysql' ),
				'last_update_user_id' => $user_id,
			],
			[ 'id' => $template_id ],
			[ '%d', '%s', '%s', '%s', '%s', '%s', '%d' ],
			[ '%d' ]
		);

		if ( $result === false ) {
			throw new \RuntimeException( __( 'The template could not be updated.', 'ds-custom-blocks-kit' ) );
		}
	}

	public function set_template_status( int $template_id, string $status, int $user_id ): void
	{
		global $wpdb;

		$result = $wpdb->update(
			$this->blocks_table(),
			[
				'status'              => $status,
				'update_time'         => current_time( 'mysql' ),
				'last_update_user_id' => $user_id,
			],
			[ 'id' => $template_id ],
			[ '%s', '%s', '%d' ],
			[ '%d' ]
		);

		if ( $result === false ) {
			throw new \RuntimeException( __( 'The template status could not be changed.', 'ds-custom-blocks-kit' ) );
		}
	}

	public function delete_template( int $template_id ): void
	{
		global $wpdb;

		if ( $wpdb->delete( $this->blocks_table(), [ 'id' => $template_id ], [ '%d' ] ) === false ) {
			throw new \RuntimeException( __( 'The template could not be deleted.', 'ds-custom-blocks-kit' ) );
		}
	}

	public function query_templates( array $args ): array
	{
		global $wpdb;

		$page            = max( 1, (int) ( $args['page'] ?? 1 ) );
		$per_page        = min( 100, max( 1, (int) ( $args['per_page'] ?? 50 ) ) );
		$search          = trim( (string) ( $args['search_string'] ?? '' ) );
		$status          = (string) ( $args['status'] ?? '' );
		$category_id     = max( 0, (int) ( $args['category_id'] ?? 0 ) );
		$sort_by         = (string) ( $args['sort_by'] ?? 'name' );
		$sort_dir        = strtolower( (string) ( $args['sort_dir'] ?? 'asc' ) ) === 'desc' ? 'DESC' : 'ASC';
		$sort_columns    = [
			'id'         => 'blocks.id',
			'name'       => 'blocks.name',
			'category'   => 'categories.name',
			'status'     => 'blocks.status',
			'updated_at' => 'blocks.update_time',
		];
		$order_by        = $sort_columns[ $sort_by ] ?? 'blocks.name';
		$where           = [ '1 = 1' ];
		$parameters      = [];

		if ( $search !== '' ) {
			$like         = '%' . $wpdb->esc_like( $search ) . '%';
			$where[]      = '(blocks.name LIKE %s OR blocks.slug LIKE %s)';
			$parameters[] = $like;
			$parameters[] = $like;
		}

		if ( in_array( $status, [ 'active', 'disabled' ], true ) ) {
			$where[]      = 'blocks.status = %s';
			$parameters[] = $status;
		}

		if ( $category_id > 0 ) {
			$where[]      = 'blocks.category_id = %d';
			$parameters[] = $category_id;
		}

		$where_sql        = implode( ' AND ', $where );
		$blocks_table     = $this->blocks_table();
		$categories_table = $this->categories_table();
		$count_query      = "SELECT COUNT(*) FROM {$blocks_table} blocks WHERE {$where_sql}";
		$count            = $parameters === [] ? $wpdb->get_var( $count_query ) : $wpdb->get_var( $wpdb->prepare( $count_query, $parameters ) );
		$total_items      = (int) $count;
		$total_pages      = max( 1, (int) ceil( $total_items / $per_page ) );
		$page             = min( $page, $total_pages );
		$query            = "SELECT blocks.*, categories.name AS category_name
			FROM {$blocks_table} blocks
			INNER JOIN {$categories_table} categories ON categories.id = blocks.category_id
			WHERE {$where_sql}
			ORDER BY {$order_by} {$sort_dir}
			LIMIT %d OFFSET %d";
		$query_parameters = [ ...$parameters, $per_page, ( $page - 1 ) * $per_page ];
		$rows             = $wpdb->get_results( $wpdb->prepare( $query, $query_parameters ) );
		$data             = array_map( static function ( object $row ): array {
			$template = PageBlockTemplateModel::from_row( $row )->to_array();

			return [
				'id'         => (int) $row->id,
				'name'       => esc_html( $template['name'] ),
				'slug'       => esc_html( $template['slug'] ),
				'category'   => esc_html( $template['categoryName'] ),
				'status'     => esc_html( $template['status'] === 'active' ? __( 'Enabled', 'ds-custom-blocks-kit' ) : __( 'Disabled', 'ds-custom-blocks-kit' ) ),
				'updated_at' => esc_html( $template['updatedAt'] ),
				'actions'    => sprintf(
					'<div class="ds-custom-blocks-kit-settings__row-actions"><button type="button" class="button-link" data-template-action="edit" data-id="%1$d">%2$s</button><button type="button" class="button-link" data-template-action="status" data-status="%3$s" data-id="%1$d">%4$s</button><button type="button" class="button-link ds-custom-blocks-kit-settings__delete" data-template-action="delete" data-id="%1$d">%5$s</button></div>',
					(int) $row->id,
					esc_html__( 'Edit', 'ds-custom-blocks-kit' ),
					$template['status'] === 'active' ? 'disabled' : 'active',
					$template['status'] === 'active' ? esc_html__( 'Disable', 'ds-custom-blocks-kit' ) : esc_html__( 'Enable', 'ds-custom-blocks-kit' ),
					esc_html__( 'Delete', 'ds-custom-blocks-kit' )
				),
			];
		}, $rows );

		return [
			'data'       => $data,
			'pagination' => [
				'page'           => $page,
				'items_per_page' => $per_page,
				'total_items'    => $total_items,
				'total_pages'    => $total_pages,
			],
		];
	}

	public function query_categories( array $args ): array
	{
		global $wpdb;

		$page             = max( 1, (int) ( $args['page'] ?? 1 ) );
		$per_page         = min( 100, max( 1, (int) ( $args['per_page'] ?? 50 ) ) );
		$search           = trim( (string) ( $args['search_string'] ?? '' ) );
		$categories       = $this->categories_table();
		$blocks           = $this->blocks_table();
		$where            = $search === '' ? '' : ' WHERE categories.name LIKE %s';
		$parameters       = $search === '' ? [] : [ '%' . $wpdb->esc_like( $search ) . '%' ];
		$count_query      = "SELECT COUNT(*) FROM {$categories} categories{$where}";
		$count            = (int) ( $parameters === [] ? $wpdb->get_var( $count_query ) : $wpdb->get_var( $wpdb->prepare( $count_query, $parameters ) ) );
		$total_pages      = max( 1, (int) ceil( $count / $per_page ) );
		$page             = min( $page, $total_pages );
		$query            = "SELECT categories.id, categories.name, COUNT(blocks.id) AS template_count
			FROM {$categories} categories
			LEFT JOIN {$blocks} blocks ON blocks.category_id = categories.id
			{$where}
			GROUP BY categories.id
			ORDER BY categories.name ASC
			LIMIT %d OFFSET %d";
		$query_parameters = [ ...$parameters, $per_page, ( $page - 1 ) * $per_page ];
		$rows             = $wpdb->get_results( $wpdb->prepare( $query, $query_parameters ) );
		$data             = array_map( static fn ( object $row ): array => [
			'id'             => (int) $row->id,
			'name'           => esc_html( (string) $row->name ),
			'template_count' => (int) $row->template_count,
			'actions'        => sprintf(
				'<div class="ds-custom-blocks-kit-settings__row-actions"><button type="button" class="button-link" data-category-action="edit" data-id="%1$d">%2$s</button><button type="button" class="button-link ds-custom-blocks-kit-settings__delete" data-category-action="delete" data-id="%1$d">%3$s</button></div>',
				(int) $row->id,
				esc_html__( 'Rename', 'ds-custom-blocks-kit' ),
				esc_html__( 'Delete', 'ds-custom-blocks-kit' )
			),
		], $rows );

		return [
			'data'       => $data,
			'pagination' => [
				'page'           => $page,
				'items_per_page' => $per_page,
				'total_items'    => $count,
				'total_pages'    => $total_pages,
			],
		];
	}

	public function create_category( string $name, int $user_id ): int
	{
		global $wpdb;

		$now = current_time( 'mysql' );

		$wpdb->insert(
			$this->categories_table(),
			[
				'name'                => $name,
				'create_time'         => $now,
				'update_time'         => $now,
				'creator_user_id'     => $user_id,
				'last_update_user_id' => $user_id,
			],
			[ '%s', '%s', '%s', '%d', '%d' ]
		);

		if ( ! $wpdb->insert_id ) {
			throw new \RuntimeException( __( 'A category with this name already exists.', 'ds-custom-blocks-kit' ) );
		}

		return (int) $wpdb->insert_id;
	}

	public function rename_category( int $category_id, string $name, int $user_id ): void
	{
		global $wpdb;

		$result = $wpdb->update(
			$this->categories_table(),
			[
				'name'                => $name,
				'update_time'         => current_time( 'mysql' ),
				'last_update_user_id' => $user_id,
			],
			[ 'id' => $category_id ],
			[ '%s', '%s', '%d' ],
			[ '%d' ]
		);

		if ( $result === false ) {
			throw new \RuntimeException( __( 'The category could not be renamed.', 'ds-custom-blocks-kit' ) );
		}
	}

	public function delete_category( int $category_id ): void
	{
		global $wpdb;

		if ( $wpdb->delete( $this->categories_table(), [ 'id' => $category_id ], [ '%d' ] ) === false ) {
			throw new \RuntimeException( __( 'The category could not be deleted.', 'ds-custom-blocks-kit' ) );
		}
	}

	public function category_exists( int $category_id ): bool
	{
		global $wpdb;

		return (bool) $wpdb->get_var(
			$wpdb->prepare( "SELECT id FROM {$this->categories_table()} WHERE id = %d", $category_id )
		);
	}

	public function category_has_templates( int $category_id ): bool
	{
		global $wpdb;

		return (bool) $wpdb->get_var(
			$wpdb->prepare( "SELECT id FROM {$this->blocks_table()} WHERE category_id = %d LIMIT 1", $category_id )
		);
	}

	public function slug_exists( string $slug, int $exclude_id = 0 ): bool
	{
		global $wpdb;

		return (bool) $wpdb->get_var(
			$wpdb->prepare( "SELECT id FROM {$this->blocks_table()} WHERE slug = %s AND id != %d", $slug, $exclude_id )
		);
	}

	public function get_template( int $template_id ): ?array
	{
		global $wpdb;

		$blocks_table     = $this->blocks_table();
		$categories_table = $this->categories_table();
		$row              = $wpdb->get_row(
			$wpdb->prepare(
				"SELECT blocks.*, categories.name AS category_name
				FROM {$blocks_table} blocks
				INNER JOIN {$categories_table} categories ON categories.id = blocks.category_id
				WHERE blocks.id = %d",
				$template_id
			)
		);

		return $row ? PageBlockTemplateModel::from_row( $row )->to_array() : null;
	}

	public function template_exists( int $template_id ): bool
	{
		global $wpdb;

		return (bool) $wpdb->get_var(
			$wpdb->prepare( "SELECT id FROM {$this->blocks_table()} WHERE id = %d", $template_id )
		);
	}

	private function blocks_table(): string
	{
		global $wpdb;

		return $wpdb->prefix . self::BLOCKS_TABLE_SUFFIX;
	}

	private function categories_table(): string
	{
		global $wpdb;

		return $wpdb->prefix . self::CATEGORIES_TABLE_SUFFIX;
	}
}
