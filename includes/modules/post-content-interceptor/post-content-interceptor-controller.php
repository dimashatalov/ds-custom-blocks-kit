<?php

namespace DS_Custom_Blocks_Kit\Modules\Post_Content_Interceptor;

use DS_Custom_Blocks_Kit\Modules\Gutenberg\PageContentForTemplateService;

final class PostContentInterceptorController
{
	public function __construct(
		private readonly PostContentInterceptorService $service,
		private readonly PageContentForTemplateService $page_content_for_template_service
	) {
	}

	public function register(): void
	{
		add_filter( 'the_content', [ $this, 'intercept_content' ], 99 );
	}

	public function intercept_content( string $content ): string
	{
		if ( $this->page_content_for_template_service->is_rendering_original_content()
			|| is_admin()
			|| ! is_singular()
			|| ! in_the_loop()
			|| ! is_main_query() ) {
			return $content;
		}

		$post = get_post();
		$template_content = $post instanceof \WP_Post ? $this->service->render_page_template( $post ) : null;

		return $template_content ?? $content;
	}
}
