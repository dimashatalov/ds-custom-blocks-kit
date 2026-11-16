<?php

namespace DS_Custom_Blocks_Kit\Modules\Page_Blocks;

final class PageBlockRendererService
{
	public function __construct( private readonly PageBlockFileService $file_service )
	{
	}

	public function render( array $attributes ): string
	{
		$slug       = (string) ( $attributes['templateSlug'] ?? 'default' );
		$template   = $this->file_service->resolve_template( $slug );
		$values     = $attributes['payload']['values']['fields'] ?? [];
		$builderKit = new PageBlockViewService( $attributes );
		$block_id   = sanitize_html_class( (string) ( $attributes['blockId'] ?? '' ) );

		ob_start();

		try {
			include $template;
			$html = (string) ob_get_clean();
		} catch ( \Throwable $error ) {
			ob_end_clean();
			throw $error;
		}

		$wrapper_attributes = [ 'class' => 'ds-custom-blocks-kit-page-block' ];

		if ( $block_id !== '' ) {
			$wrapper_attributes['id'] = $block_id;
		}

		return sprintf(
			'<div %s>%s</div>',
			get_block_wrapper_attributes( $wrapper_attributes ),
			$html
		);
	}

}
