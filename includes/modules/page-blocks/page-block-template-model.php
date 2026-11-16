<?php

namespace DS_Custom_Blocks_Kit\Modules\Page_Blocks;

final class PageBlockTemplateModel
{
	public function __construct(
		public readonly int $id,
		public readonly int $category_id,
		public readonly string $category_name,
		public readonly string $name,
		public readonly string $slug,
		public readonly array $payload,
		public readonly string $status,
		public readonly string $updated_at
	) {
	}

	public static function from_row( object $row ): self
	{
		$payload = json_decode( (string) $row->large_text, true );

		return new self(
			(int) $row->id,
			(int) $row->category_id,
			(string) $row->category_name,
			(string) $row->name,
			(string) $row->slug,
			is_array( $payload ) ? $payload : [],
			(string) ( $row->status ?? 'active' ),
			(string) ( $row->update_time ?? '' )
		);
	}

	public function to_array(): array
	{
		return [
			'id'           => (string) $this->id,
			'categoryId'   => $this->category_id,
			'categoryName' => $this->category_name,
			'name'         => $this->name,
			'slug'         => $this->slug,
			'payload'      => $this->payload,
			'status'       => $this->status,
			'updatedAt'    => $this->updated_at,
		];
	}
}
