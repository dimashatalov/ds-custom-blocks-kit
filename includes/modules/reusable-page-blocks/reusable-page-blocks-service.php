<?php

namespace DS_Custom_Blocks_Kit\Modules\Reusable_Page_Blocks;

final class ReusablePageBlocksService
{
	public const POST_TYPE = 'ds_cbk_reusable';

	public function register_post_type(): void
	{
		register_post_type(
			self::POST_TYPE,
			[
				'labels'             => [
					'name'                  => __( 'Reusable Page Blocks', 'ds-custom-blocks-kit' ),
					'singular_name'         => __( 'Reusable Page Block', 'ds-custom-blocks-kit' ),
					'menu_name'             => __( 'Reusable Page Blocks', 'ds-custom-blocks-kit' ),
					'add_new_item'          => __( 'Add Reusable Page Block', 'ds-custom-blocks-kit' ),
					'edit_item'             => __( 'Edit Reusable Page Block', 'ds-custom-blocks-kit' ),
					'new_item'              => __( 'New Reusable Page Block', 'ds-custom-blocks-kit' ),
					'view_item'             => __( 'View Reusable Page Block', 'ds-custom-blocks-kit' ),
					'view_items'            => __( 'View Reusable Page Blocks', 'ds-custom-blocks-kit' ),
					'search_items'          => __( 'Search Reusable Page Blocks', 'ds-custom-blocks-kit' ),
					'not_found'             => __( 'No reusable page blocks found.', 'ds-custom-blocks-kit' ),
					'not_found_in_trash'    => __( 'No reusable page blocks found in Trash.', 'ds-custom-blocks-kit' ),
					'all_items'             => __( 'All Reusable Page Blocks', 'ds-custom-blocks-kit' ),
				],
				'public'              => false,
				'publicly_queryable'  => false,
				'exclude_from_search' => true,
				'show_ui'             => true,
				'show_in_menu'        => 'ds-custom-blocks-kit-settings',
				'show_in_rest'        => true,
				'show_in_nav_menus'   => false,
				'has_archive'         => false,
				'rewrite'             => false,
				'query_var'           => false,
				'supports'            => [ 'title', 'editor', 'revisions' ],
				'capability_type'     => 'post',
				'map_meta_cap'        => true,
			]
		);
	}
}
