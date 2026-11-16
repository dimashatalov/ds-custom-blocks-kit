<?php

namespace DS_Custom_Blocks_Kit\Modules\Settings;

use DS_Custom_Blocks_Kit\Modules\Page_Blocks\PageBlockTemplateDTO;
use DS_Custom_Blocks_Kit\Modules\Page_Blocks\PageBlockStylesService;
use DS_Custom_Blocks_Kit\Modules\Page_Blocks\PageBlocksService;
use DS_Custom_Blocks_Kit\Modules\Page_Blocks\TemplateImageService;

final class SettingsService
{
	private const EXPORT_FORMAT  = 'ds-custom-blocks-kit/templates';
	private const EXPORT_VERSION = 1;
	public const MAX_IMPORT_SIZE = 52428800;

	public function __construct(
		private readonly PageBlocksService $page_blocks_service,
		private readonly TemplateImageService $template_image_service
	) {
	}

	public function query_templates( SettingsQueryDTO $query ): array
	{
		return $this->page_blocks_service->query_templates( $query->to_array() );
	}

	public function query_categories( SettingsQueryDTO $query ): array
	{
		return $this->page_blocks_service->query_categories( $query->to_array() );
	}

	public function categories(): array
	{
		return $this->page_blocks_service->get_categories();
	}

	public function export_templates(): array
	{
		$library   = $this->page_blocks_service->get_library();
		$templates = [];

		foreach ( $library['templates'] as $template ) {
			$payload = $template['payload'];

			if ( is_array( $payload['templateImage'] ?? null ) ) {
				$payload['templateImage'] = $this->template_image_service->export_image( $payload['templateImage'] );
			}

			$templates[] = [
				'name'     => $template['name'],
				'slug'     => $template['slug'],
				'category' => $template['categoryName'],
				'status'   => $template['status'],
				'payload'  => $payload,
			];
		}

		return [
			'format'     => self::EXPORT_FORMAT,
			'version'    => self::EXPORT_VERSION,
			'exportedAt' => gmdate( 'c' ),
			'categories' => array_values( array_map( static fn ( array $category ): string => $category['name'], $library['categories'] ) ),
			'templates'  => $templates,
		];
	}

	public function import_templates( string $json, int $user_id ): array
	{
		if ( strlen( $json ) > self::MAX_IMPORT_SIZE ) {
			throw new \InvalidArgumentException( __( 'The JSON file is larger than the 50 MB import limit.', 'ds-custom-blocks-kit' ) );
		}

		try {
			$document = json_decode( $json, true, 512, JSON_THROW_ON_ERROR );
		} catch ( \JsonException $error ) {
			throw new \InvalidArgumentException( __( 'The selected file is not valid JSON.', 'ds-custom-blocks-kit' ), 0, $error );
		}

		if ( ! is_array( $document ) || ( $document['format'] ?? '' ) !== self::EXPORT_FORMAT || ( $document['version'] ?? 0 ) !== self::EXPORT_VERSION || ! is_array( $document['categories'] ?? null ) || ! array_is_list( $document['categories'] ) || ! is_array( $document['templates'] ?? null ) || ! array_is_list( $document['templates'] ) ) {
			throw new \InvalidArgumentException( __( 'This is not a supported DS Custom Blocks Kit template export.', 'ds-custom-blocks-kit' ) );
		}

		$category_names = [];

		foreach ( $document['categories'] as $category ) {
			$name = $this->normalize_category_name( $category );
			$category_names[ $this->category_key( $name ) ] = $name;
		}

		$templates = [];

		foreach ( $document['templates'] as $template ) {
			if ( ! is_array( $template ) || ! is_string( $template['name'] ?? null ) ) {
				throw new \InvalidArgumentException( __( 'The JSON file contains an invalid template.', 'ds-custom-blocks-kit' ) );
			}

			$name           = trim( sanitize_text_field( $template['name'] ) );
			$slug           = sanitize_title( (string) ( $template['slug'] ?? '' ) );
			$category       = $this->normalize_category_name( $template['category'] ?? '' );
			$status         = (string) ( $template['status'] ?? '' );
			$payload        = $template['payload'] ?? null;
			$template_image = is_array( $payload ) ? ( $payload['templateImage'] ?? null ) : null;

			if ( $name === '' || mb_strlen( $name ) > 191 || ! in_array( $status, [ 'active', 'disabled' ], true ) || ! is_array( $payload ) || ! is_array( $payload['definition'] ?? null ) || ! is_array( $payload['values'] ?? null ) ) {
				throw new \InvalidArgumentException( __( 'The JSON file contains a template with invalid data.', 'ds-custom-blocks-kit' ) );
			}

			if ( $template_image !== null && ! is_array( $template_image ) ) {
				throw new \InvalidArgumentException( __( 'The JSON file contains an invalid template image.', 'ds-custom-blocks-kit' ) );
			}

			$category_names[ $this->category_key( $category ) ] = $category;
			$templates[] = [
				'name'          => $name,
				'slug'          => $slug ?: sanitize_title( $name ),
				'category'      => $category,
				'status'        => $status,
				'definition'    => $payload['definition'],
				'values'        => $payload['values'],
				'templateImage' => $template_image,
			];
		}

		$category_ids = [];

		foreach ( $this->page_blocks_service->get_categories() as $category ) {
			$category_ids[ $this->category_key( $category['name'] ) ] = (int) $category['id'];
		}

		$created_categories = 0;

		foreach ( $category_names as $key => $name ) {
			if ( isset( $category_ids[ $key ] ) ) {
				continue;
			}

			$created                 = $this->page_blocks_service->create_category( $name, $user_id );
			$category_ids[ $key ]    = $created['id'];
			$created_categories++;
		}

		$existing_templates = [];

		foreach ( $this->page_blocks_service->get_library()['templates'] as $existing_template ) {
			$existing_templates[ $this->template_key( $existing_template['categoryName'], $existing_template['name'], $existing_template['slug'] ) ] = true;
		}

		$imported       = 0;
		$already_exists = 0;
		$errors         = [];

		foreach ( $templates as $template ) {
			$key = $this->template_key( $template['category'], $template['name'], $template['slug'] );

			if ( isset( $existing_templates[ $key ] ) ) {
				$already_exists++;
				continue;
			}

			try {
				$template_image = $template['templateImage'] === null
					? null
					: $this->template_image_service->store_exported_image(
						$this->template_image_service->decode_exported_image( $template['templateImage'] )
					);
				$payload        = wp_json_encode(
					[
						'schemaVersion' => 1,
						'definition'    => $template['definition'],
						'values'        => $template['values'],
						'templateImage' => $template_image,
					]
				);

				if ( ! is_string( $payload ) ) {
					throw new \RuntimeException( __( 'A template payload could not be encoded.', 'ds-custom-blocks-kit' ) );
				}

				$template_dto = PageBlockTemplateDTO::from_request(
					[
						'name'       => wp_slash( $template['name'] ),
						'slug'       => wp_slash( $template['slug'] ),
						'categoryId' => $category_ids[ $this->category_key( $template['category'] ) ],
						'payload'    => wp_slash( $payload ),
					]
				);
				$saved        = $this->page_blocks_service->save_template( $template_dto, $user_id );
				$existing_templates[ $key ] = true;

				if ( $template['status'] === 'disabled' ) {
					$this->page_blocks_service->set_template_status( (int) $saved['id'], 'disabled', $user_id );
				}

				$imported++;
			} catch ( \Throwable $error ) {
				$errors[] = [
					'name'    => $template['name'],
					'message' => $error->getMessage(),
				];
			}
		}

		return [
			'imported'          => $imported,
			'alreadyExists'     => $already_exists,
			'skipped'           => count( $errors ),
			'categoriesCreated' => $created_categories,
			'errors'            => $errors,
		];
	}

	public function get_template( int $template_id ): array
	{
		return $this->page_blocks_service->get_template( $template_id );
	}

	public function update_template( int $template_id, PageBlockTemplateDTO $template, string $status, int $user_id ): array
	{
		return $this->page_blocks_service->update_template( $template_id, $template, $status, $user_id );
	}

	public function set_template_status( int $template_id, string $status, int $user_id ): array
	{
		return $this->page_blocks_service->set_template_status( $template_id, $status, $user_id );
	}

	public function delete_template( int $template_id ): int
	{
		return $this->page_blocks_service->delete_template( $template_id );
	}

	public function create_category( string $name, int $user_id ): array
	{
		return $this->page_blocks_service->create_category( $name, $user_id );
	}

	public function rename_category( int $category_id, string $name, int $user_id ): array
	{
		return $this->page_blocks_service->rename_category( $category_id, $name, $user_id );
	}

	public function delete_category( int $category_id ): int
	{
		return $this->page_blocks_service->delete_category( $category_id );
	}

	public function upload_template_image( array $file ): array
	{
		return $this->template_image_service->upload( $file );
	}

	public function is_inline_css_enabled(): bool
	{
		return (bool) get_option( PageBlockStylesService::INLINE_STYLES_OPTION, true );
	}

	public function save_inline_css_setting( bool $enabled ): array
	{
		update_option( PageBlockStylesService::INLINE_STYLES_OPTION, $enabled );

		return [ 'inlineAllStyles' => $enabled ];
	}

	private function normalize_category_name( mixed $category ): string
	{
		if ( ! is_string( $category ) ) {
			throw new \InvalidArgumentException( __( 'The JSON file contains an invalid category name.', 'ds-custom-blocks-kit' ) );
		}

		$name = trim( sanitize_text_field( $category ) );

		if ( $name === '' || mb_strlen( $name ) > 191 ) {
			throw new \InvalidArgumentException( __( 'The JSON file contains an invalid category name.', 'ds-custom-blocks-kit' ) );
		}

		return $name;
	}

	private function category_key( string $name ): string
	{
		return mb_strtolower( $name );
	}

	private function template_key( string $category, string $name, string $slug ): string
	{
		return $this->category_key( $category ) . "\0" . mb_strtolower( trim( $name ) ) . "\0" . sanitize_title( $slug );
	}
}
