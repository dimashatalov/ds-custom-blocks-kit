<?php

namespace DS_Custom_Blocks_Kit\Modules\Page_Blocks;

final class PageBlockTemplateDTO
{
	public function __construct(
		public readonly string $name,
		public readonly string $slug,
		public readonly int $category_id,
		public readonly array $definition,
		public readonly array $values,
		public readonly ?array $template_image
	) {
	}

	public static function from_request( array $request ): self
	{
		$name        = sanitize_text_field( wp_unslash( (string) ( $request['name'] ?? '' ) ) );
		$slug        = sanitize_title( wp_unslash( (string) ( $request['slug'] ?? '' ) ) );
		$slug        = $slug ?: sanitize_title( $name );
		$category_id = absint( $request['categoryId'] ?? 0 );
		$payload     = json_decode( wp_unslash( (string) ( $request['payload'] ?? '' ) ), true );

		if ( $name === '' || $category_id === 0 || ! is_array( $payload ) ) {
			throw new \InvalidArgumentException( __( 'Template name, category and data are required.', 'ds-custom-blocks-kit' ) );
		}

		$definition = $payload['definition'] ?? null;
		$values     = $payload['values'] ?? null;
		$image      = $payload['templateImage'] ?? null;

		if ( ! is_array( $definition ) || ! is_array( $values ) ) {
			throw new \InvalidArgumentException( __( 'The template data format is invalid.', 'ds-custom-blocks-kit' ) );
		}

		$template_image = null;

		if ( $image !== null ) {
			if ( ! is_array( $image ) ) {
				throw new \InvalidArgumentException( __( 'The template image is invalid.', 'ds-custom-blocks-kit' ) );
			}

			$template_image = [
				'url'      => esc_url_raw( (string) ( $image['url'] ?? '' ) ),
				'path'     => sanitize_text_field( (string) ( $image['path'] ?? '' ) ),
				'fileName' => sanitize_file_name( (string) ( $image['fileName'] ?? '' ) ),
				'mimeType' => sanitize_mime_type( (string) ( $image['mimeType'] ?? '' ) ),
			];

			if ( $template_image['url'] === ''
				|| $template_image['fileName'] === ''
				|| ! in_array( $template_image['mimeType'], [ 'image/jpeg', 'image/png', 'image/gif', 'image/webp' ], true )
				|| ! str_starts_with( $template_image['path'], 'ds-custom-blocks-kit/template-images/' )
				|| str_contains( $template_image['path'], '..' ) ) {
				throw new \InvalidArgumentException( __( 'The template image is invalid.', 'ds-custom-blocks-kit' ) );
			}
		}

		return new self( $name, $slug ?: 'template', $category_id, $definition, $values, $template_image );
	}

	public function payload(): array
	{
		$payload = ( new PageBlockFieldIdService() )->normalize_payload(
			[
				'schemaVersion' => 1,
				'definition'    => $this->definition,
				'values'        => $this->values,
				'templateImage' => $this->template_image,
			]
		);

		return [
			'schemaVersion' => 1,
			'definition'    => $payload['definition'],
			'values'        => $payload['values'],
			'templateImage' => $payload['templateImage'],
		];
	}
}
