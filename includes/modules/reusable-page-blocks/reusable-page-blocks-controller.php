<?php

namespace DS_Custom_Blocks_Kit\Modules\Reusable_Page_Blocks;

final class ReusablePageBlocksController
{
	public function __construct( private readonly ReusablePageBlocksService $service )
	{
	}

	public function register(): void
	{
		add_action( 'init', [ $this->service, 'register_post_type' ] );
	}
}
