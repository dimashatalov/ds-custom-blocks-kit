<?php

namespace DS_Custom_Blocks_Kit\Modules\Post_Content_Interceptor;

use DS_Custom_Blocks_Kit\Modules\Page_Templates\PageTemplatesService;

final class PostContentInterceptorService
{
	public function __construct( private readonly PageTemplatesService $page_templates_service )
	{
	}

	public function render_page_template( \WP_Post $post ): ?string
	{
		$template = $this->page_templates_service->template_for_render( $post );

		return $template instanceof \WP_Post ? do_blocks( $template->post_content ) : null;
	}
}
