<?php

namespace DS_Custom_Blocks_Kit\Modules\Page_Blocks;

final class PageBlockFieldIdMigrationService
{
	private const OPTION_NAME    = 'ds_custom_blocks_kit_field_id_migration';
	private const MIGRATION_VERSION = '1';
	private const BLOCK_NAME     = 'ds-custom-blocks-kit/page-block';

	public function __construct( private readonly PageBlockFieldIdService $field_id_service )
	{
	}

	public function maybe_migrate(): void
	{
		if ( (string) get_option( self::OPTION_NAME, '' ) === self::MIGRATION_VERSION ) {
			return;
		}

		try {
			$this->migrate();
		} catch ( \Throwable $error ) {
			error_log( 'DS Custom Blocks Kit field ID migration failed: ' . $error->getMessage() );
		}
	}

	public function migrate(): array
	{
		global $wpdb;

		$templates_updated = $this->migrate_templates();
		$posts_updated     = $this->migrate_posts();

		update_option( self::OPTION_NAME, self::MIGRATION_VERSION, false );

		if ( $templates_updated > 0 || $posts_updated > 0 ) {
			do_action( 'ds_cbk_page_block_template_changed' );
		}

		return [
			'templates_updated' => $templates_updated,
			'posts_updated'     => $posts_updated,
		];
	}

	private function migrate_templates(): int
	{
		global $wpdb;

		$table = $wpdb->prefix . 'ds_custom_blocks_kit__blocks';
		$rows  = $wpdb->get_results( "SELECT id, large_text FROM {$table}", ARRAY_A );
		$count = 0;

		foreach ( $rows as $row ) {
			$payload = json_decode( (string) $row['large_text'], true );

			if ( ! is_array( $payload ) ) {
				continue;
			}

			$normalized = $this->field_id_service->normalize_payload( $payload );

			if ( $normalized === $payload ) {
				continue;
			}

			$encoded = wp_json_encode( $normalized, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE );

			if ( ! is_string( $encoded ) || $wpdb->update(
				$table,
				[
					'large_text' => $encoded,
					'update_time' => current_time( 'mysql' ),
				],
				[ 'id' => (int) $row['id'] ],
				[ '%s', '%s' ],
				[ '%d' ]
			) === false ) {
				throw new \RuntimeException( 'A page block template could not be migrated.' );
			}

			$count++;
		}

		return $count;
	}

	private function migrate_posts(): int
	{
		global $wpdb;

		$like  = '%' . $wpdb->esc_like( self::BLOCK_NAME ) . '%';
		$cursor = 0;
		$count  = 0;

		while ( true ) {
			$posts = $wpdb->get_results(
				$wpdb->prepare(
					"SELECT ID, post_content FROM {$wpdb->posts} WHERE ID > %d AND post_content LIKE %s ORDER BY ID ASC LIMIT 100",
					$cursor,
					$like
				),
				ARRAY_A
			);

			if ( $posts === [] ) {
				break;
			}

			foreach ( $posts as $post ) {
				$cursor = (int) $post['ID'];
				$blocks = parse_blocks( (string) $post['post_content'] );

				if ( ! $this->normalize_blocks( $blocks ) ) {
					continue;
				}

			$content = serialize_blocks( $blocks );
			$result  = $wpdb->update(
				$wpdb->posts,
				[ 'post_content' => $content ],
				[ 'ID' => $cursor ],
				[ '%s' ],
				[ '%d' ]
			);

				if ( $result === false ) {
					throw new \RuntimeException( 'A post containing page blocks could not be migrated.' );
				}

				clean_post_cache( $cursor );
				$count++;
			}
		}

		return $count;
	}

	private function normalize_blocks( array &$blocks ): bool
	{
		$changed = false;

		foreach ( $blocks as &$block ) {
			if ( ( $block['blockName'] ?? '' ) === self::BLOCK_NAME && is_array( $block['attrs']['payload'] ?? null ) ) {
				$payload    = $block['attrs']['payload'];
				$normalized = $this->field_id_service->normalize_payload( $payload );

				if ( $normalized !== $payload ) {
					$block['attrs']['payload'] = $normalized;
					$changed                   = true;
				}
			}

			if ( is_array( $block['innerBlocks'] ?? null ) && $this->normalize_blocks( $block['innerBlocks'] ) ) {
				$changed = true;
			}
		}

		unset( $block );

		return $changed;
	}
}
