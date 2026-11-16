<?php

namespace DS_Custom_Blocks_Kit\Modules\Settings;

final class SettingsQueryDTO
{
	public function __construct(
		public readonly int $page,
		public readonly int $per_page,
		public readonly string $search,
		public readonly string $status,
		public readonly int $category_id,
		public readonly string $sort_by,
		public readonly string $sort_dir
	) {
	}

	public static function from_request( array $request ): self
	{
		return new self(
			max( 1, absint( $request['page'] ?? 1 ) ),
			min( 100, max( 1, absint( $request['per_page'] ?? 50 ) ) ),
			sanitize_text_field( (string) ( $request['search_string'] ?? '' ) ),
			sanitize_key( (string) ( $request['status'] ?? '' ) ),
			absint( $request['category_id'] ?? 0 ),
			sanitize_key( (string) ( $request['sort_by'] ?? 'name' ) ),
			sanitize_key( (string) ( $request['sort_dir'] ?? 'asc' ) )
		);
	}

	public function to_array(): array
	{
		return [
			'page'          => $this->page,
			'per_page'      => $this->per_page,
			'search_string' => $this->search,
			'status'        => $this->status,
			'category_id'   => $this->category_id,
			'sort_by'       => $this->sort_by,
			'sort_dir'      => $this->sort_dir,
		];
	}
}
