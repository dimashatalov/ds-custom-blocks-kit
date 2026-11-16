<?php

namespace DS_Custom_Blocks_Kit\Modules\Page_Blocks;

final class PageBlockViewService
{
	private readonly array $values;
	private readonly array $definitions;
	private readonly string $base_class;

	public function __construct( private readonly array $attributes )
	{
		$this->values      = is_array( $attributes['payload']['values']['fields'] ?? null ) ? $attributes['payload']['values']['fields'] : [];
		$this->definitions = is_array( $attributes['payload']['definition']['fields'] ?? null ) ? $attributes['payload']['definition']['fields'] : [];
		$this->base_class  = sanitize_html_class( (string) ( $attributes['templateSlug'] ?? 'default' ) );
	}

	public function getValue( string $name ): mixed
	{
		if ( $name === 'blockId' ) {
			return $this->attributes['blockId'] ?? null;
		}

		$key = $this->field_key( $name );

		return $this->values[ $key ] ?? null;
	}

	public function getHtml( string $name, array $options = [] ): string
	{
		$value = $this->getValue( $name );
		$key   = $this->field_key( $name );

		if ( $key === 'buttons' ) {
			$buttons = [];

			foreach ( array_keys( $this->getList( 'buttons' ) ) as $index ) {
				$button = $this->getButton( (int) $index );

				if ( $button !== '' ) {
					$buttons[] = $button;
				}
			}

			return $buttons ? '<div class="' . esc_attr( $this->base_class . '__actions' ) . '">' . implode( '', $buttons ) . '</div>' : '';
		}

		if ( in_array( $key, [ 'customCss', 'customJs' ], true ) || $value === null || $value === '' ) {
			return '';
		}

		$class = esc_attr( $this->base_class . '__' . sanitize_html_class( $key ) );
		$type  = $this->field_definition( $key )['type'] ?? 'text';

		if ( $type === 'image' || $key === 'image' ) {
			if ( ! is_array( $value ) || empty( $value['url'] ) ) {
				return '';
			}

			$loading = in_array( $options['loading'] ?? 'lazy', [ 'eager', 'lazy' ], true ) ? $options['loading'] ?? 'lazy' : 'lazy';
			$priority = ( $options['fetchpriority'] ?? '' ) === 'high' ? ' fetchpriority="high"' : '';

			return '<img class="' . $class . '" src="' . esc_url( (string) $value['url'] ) . '" alt="' . esc_attr( (string) ( $value['title'] ?? '' ) ) . '" loading="' . esc_attr( $loading ) . '"' . $priority . '>';
		}

		if ( $type === 'file' || $key === 'file' ) {
			if ( ! is_array( $value ) || empty( $value['url'] ) ) {
				return '';
			}

			return '<a class="' . $class . '" href="' . esc_url( (string) $value['url'] ) . '">' . esc_html( (string) ( $value['title'] ?? basename( (string) $value['url'] ) ) ) . '</a>';
		}

		if ( ! is_scalar( $value ) ) {
			return '';
		}

		if ( $type === 'visual-editor' || $key === 'content' ) {
			return '<div class="' . $class . '">' . wp_kses_post( (string) $value ) . '</div>';
		}

		return '<span class="' . $class . '">' . esc_html( (string) $value ) . '</span>';
	}

	public function getList( string $name ): array
	{
		$rows = $this->getValue( $name );

		if ( ! is_array( $rows ) ) {
			return [];
		}

		$key        = $this->field_key( $name );
		$definition = $this->field_definition( $key );

		if ( $definition === null || $key === 'buttons' ) {
			return $rows;
		}

		$fields = is_array( $definition['fields'] ?? null ) ? $definition['fields'] : [];

		return $this->named_rows( $rows, $fields );
	}

	public function getButton( int $index ): string
	{
		$buttons = $this->getValue( 'buttons' );
		$button  = is_array( $buttons ) ? ( $buttons[ $index ] ?? null ) : null;

		if ( ! is_array( $button ) ) {
			return '';
		}

		$label = trim( (string) ( $button['label'] ?? '' ) );
		$url   = esc_url( (string) ( $button['url'] ?? '' ) );

		if ( $label === '' || $url === '' ) {
			return '';
		}

		$variant = in_array( $button['template'] ?? '', [ 'primary', 'secondary', 'text' ], true ) ? $button['template'] : 'primary';
		$class   = $this->base_class . '__button ' . $this->base_class . '__button--' . $variant;

		return '<a class="' . esc_attr( $class ) . '" href="' . $url . '">' . esc_html( $label ) . '</a>';
	}

	public function getClass(): string
	{
		$classes = [ $this->base_class ];
		$image   = $this->getValue( 'image' );

		if ( is_array( $image ) && ! empty( $image['url'] ) ) {
			$classes[] = $this->base_class . '--has-image';
		}

		$custom = preg_split( '/\s+/', trim( (string) $this->getValue( 'customClassName' ) ) );

		foreach ( $custom as $class ) {
			if ( $class !== '' ) {
				$classes[] = sanitize_html_class( $class );
			}
		}

		return implode( ' ', $classes );
	}

	public function getStyle(): string
	{
		$colors = [
			'backgroundColor' => '--hero-background',
			'textColor'       => '--hero-text',
		];
		$styles = [];

		foreach ( $colors as $field => $property ) {
			$color = sanitize_hex_color( (string) $this->getValue( $field ) );

			if ( $color ) {
				$styles[] = $property . ':' . $color;

				if ( $field === 'backgroundColor' ) {
					$styles[] = 'background:' . $color;
				}
			}
		}

		return implode( ';', $styles );
	}

	public function debugView(): string
	{
		return '<pre>' . esc_html( print_r( $this->attributes, true ) ) . '</pre>';
	}

	public function fastCheck(): string
	{
		$lines = [ 'Block: ' . (string) ( $this->attributes['templateSlug'] ?? 'default' ) ];
		$this->describe_fields( $this->definitions, $lines );

		return '<pre>' . esc_html( implode( "\n", $lines ) ) . '</pre>';
	}

	private function field_key( string $name ): string
	{
		if ( array_key_exists( $name, $this->values ) ) {
			return $name;
		}

		foreach ( $this->definitions as $field ) {
			if ( is_array( $field ) && $this->normalize_name( (string) ( $field['label'] ?? '' ) ) === $this->normalize_name( $name ) ) {
				return (string) ( $field['id'] ?? $name );
			}
		}

		return $name;
	}

	private function field_definition( string $key ): ?array
	{
		foreach ( $this->definitions as $field ) {
			if ( is_array( $field ) && ( $field['id'] ?? null ) === $key ) {
				return $field;
			}
		}

		return null;
	}

	private function named_rows( array $rows, array $fields ): array
	{
		$result = [];

		foreach ( $rows as $row ) {
			if ( ! is_array( $row ) ) {
				continue;
			}

			$named  = [ 'id' => (string) ( $row['id'] ?? '' ) ];
			$values = is_array( $row['values'] ?? null ) ? $row['values'] : [];

			foreach ( $fields as $field ) {
				if ( ! is_array( $field ) ) {
					continue;
				}

				$id    = (string) ( $field['id'] ?? '' );
				$name  = $this->normalize_name( (string) ( $field['label'] ?? '' ) ) ?: $id;
				$value = $values[ $id ] ?? null;
				$child_fields = is_array( $field['fields'] ?? null ) ? $field['fields'] : [];
				$named[ $name ] = ( $field['type'] ?? '' ) === 'repeater' && is_array( $value )
					? $this->named_rows( $value, $child_fields )
					: $value;
			}

			$result[] = $named;
		}

		return $result;
	}

	private function normalize_name( string $name ): string
	{
		return str_replace( '-', '_', sanitize_title( $name ) );
	}

	private function describe_fields( array $fields, array &$lines, int $depth = 0 ): void
	{
		foreach ( $fields as $field ) {
			if ( ! is_array( $field ) ) {
				continue;
			}

			$lines[] = str_repeat( '  ', $depth ) . '- ' . (string) ( $field['label'] ?? '' ) . ' [' . (string) ( $field['id'] ?? '' ) . '] : ' . (string) ( $field['type'] ?? '' );
			$child_fields = is_array( $field['fields'] ?? null ) ? $field['fields'] : [];
			$this->describe_fields( $child_fields, $lines, $depth + 1 );
		}
	}
}
