<?php

namespace DS_Custom_Blocks_Kit\Modules\Page_Blocks;

final class PageBlockFieldIdService
{
	public function normalize_payload( array $payload ): array
	{
		$definitions = $payload['definition']['fields'] ?? null;
		$values      = $payload['values']['fields'] ?? null;

		if ( ! is_array( $definitions ) || ! is_array( $values ) ) {
			return $payload;
		}

		$used_ids = [];

		foreach ( $definitions as $field ) {
			if ( ! is_array( $field ) || in_array( $field['tabId'] ?? '', [ 'repeaters', 'customFields' ], true ) ) {
				continue;
			}

			$id = (string) ( $field['id'] ?? '' );

			if ( $id !== '' ) {
				$used_ids[ $id ] = true;
			}
		}

		$migrations = [];

		foreach ( $definitions as &$field ) {
			if ( ! is_array( $field ) || ! in_array( $field['tabId'] ?? '', [ 'repeaters', 'customFields' ], true ) ) {
				continue;
			}

			$old_id = (string) ( $field['id'] ?? '' );
			$new_id = $this->unique_slug( (string) ( $field['label'] ?? $old_id ), $used_ids );
			$type   = (string) ( $field['type'] ?? '' );
			$fields = [];

			if ( $type === 'repeater' ) {
				[ $field['fields'], $fields ] = $this->normalize_field_definitions( is_array( $field['fields'] ?? null ) ? $field['fields'] : [] );
			}

			$field['id'] = $new_id;
			$migrations[] = [
				'old_id' => $old_id,
				'new_id' => $new_id,
				'type'   => $type,
				'fields' => $fields,
			];
		}

		unset( $field );

		$old_values = $values;

		foreach ( $migrations as $migration ) {
			if ( $migration['old_id'] !== $migration['new_id'] ) {
				unset( $values[ $migration['old_id'] ] );
			}
		}

		foreach ( $migrations as $migration ) {
			$old_id = $migration['old_id'];

			if ( ! array_key_exists( $old_id, $old_values ) ) {
				continue;
			}

			$value = $old_values[ $old_id ];

			if ( $migration['type'] === 'repeater' && is_array( $value ) ) {
				$value = $this->normalize_rows( $value, $migration['fields'] );
			}

			$values[ $migration['new_id'] ] = $value;
		}

		$payload['definition']['fields'] = $definitions;
		$payload['values']['fields']     = $values;

		return $payload;
	}

	private function normalize_field_definitions( array $fields ): array
	{
		$used_ids  = [];
		$normalized = [];
		$migrations = [];

		foreach ( $fields as $field ) {
			if ( ! is_array( $field ) ) {
				$normalized[] = $field;
				continue;
			}

			$old_id = (string) ( $field['id'] ?? '' );
			$new_id = $this->unique_slug( (string) ( $field['label'] ?? $old_id ), $used_ids );
			$nested = [];

			if ( ( $field['type'] ?? '' ) === 'repeater' ) {
				[ $field['fields'], $nested ] = $this->normalize_field_definitions( is_array( $field['fields'] ?? null ) ? $field['fields'] : [] );
			}

			$field['id'] = $new_id;
			$normalized[] = $field;
			$migrations[] = [
				'old_id' => $old_id,
				'new_id' => $new_id,
				'type'   => (string) ( $field['type'] ?? '' ),
				'fields' => $nested,
			];
		}

		return [ $normalized, $migrations ];
	}

	private function normalize_rows( array $rows, array $migrations ): array
	{
		foreach ( $rows as &$row ) {
			if ( ! is_array( $row ) || ! is_array( $row['values'] ?? null ) ) {
				continue;
			}

			$old_values = $row['values'];
			$new_values = $old_values;

			foreach ( $migrations as $migration ) {
				if ( $migration['old_id'] !== $migration['new_id'] ) {
					unset( $new_values[ $migration['old_id'] ] );
				}
			}

			foreach ( $migrations as $migration ) {
				$old_id = $migration['old_id'];

				if ( ! array_key_exists( $old_id, $old_values ) ) {
					continue;
				}

				$value = $old_values[ $old_id ];

				if ( $migration['type'] === 'repeater' && is_array( $value ) ) {
					$value = $this->normalize_rows( $value, $migration['fields'] );
				}

				$new_values[ $migration['new_id'] ] = $value;
			}

			$row['values'] = $new_values;
		}

		unset( $row );

		return $rows;
	}

	private function unique_slug( string $label, array &$used_ids ): string
	{
		$base = sanitize_title( $label ) ?: 'field';
		$slug = $base;
		$suffix = 2;

		while ( isset( $used_ids[ $slug ] ) ) {
			$slug = $base . '-' . $suffix++;
		}

		$used_ids[ $slug ] = true;

		return $slug;
	}
}
