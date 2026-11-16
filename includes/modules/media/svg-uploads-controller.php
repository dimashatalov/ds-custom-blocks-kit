<?php

namespace DS_Custom_Blocks_Kit\Modules\Media;

final class SvgUploadsController
{
	public function register(): void
	{
		add_filter( 'upload_mimes', [ $this, 'allow_svg_uploads' ] );
		add_filter( 'wp_check_filetype_and_ext', [ $this, 'allow_svg_filetype' ], 10, 4 );
		add_filter( 'wp_prevent_unsupported_mime_type_uploads', [ $this, 'allow_unsupported_svg_mime_upload' ], 10, 2 );
		add_filter( 'wp_generate_attachment_metadata', [ $this, 'filter_svg_metadata' ], 10, 2 );
		add_filter( 'intermediate_image_sizes_advanced', [ $this, 'skip_svg_intermediate_sizes' ], 10, 3 );
	}

	public function allow_svg_uploads( array $mimes ): array
	{
		if ( ! current_user_can( 'manage_options' ) ) {
			return $mimes;
		}

		$mimes['svg'] = 'image/svg+xml';

		return $mimes;
	}

	public function allow_svg_filetype( array $data, string $file, string $filename, ?array $mimes = null ): array
	{
		if ( ! current_user_can( 'manage_options' ) || strtolower( pathinfo( $filename, PATHINFO_EXTENSION ) ) !== 'svg' ) {
			return $data;
		}

		$data['ext']  = 'svg';
		$data['type'] = 'image/svg+xml';

		return $data;
	}

	public function allow_unsupported_svg_mime_upload( bool $prevent, ?string $mime_type = null ): bool
	{
		if ( current_user_can( 'manage_options' ) && $mime_type === 'image/svg+xml' ) {
			return false;
		}

		return $prevent;
	}

	public function filter_svg_metadata( $metadata, int $attachment_id )
	{
		if ( get_post_mime_type( $attachment_id ) !== 'image/svg+xml' ) {
			return $metadata;
		}

		return [];
	}

	public function skip_svg_intermediate_sizes( array $sizes, array $metadata, int $attachment_id = 0 ): array
	{
		$mime_type = $attachment_id ? get_post_mime_type( $attachment_id ) : '';
		$file      = $metadata['file'] ?? '';

		if ( $mime_type === 'image/svg+xml' || ( is_string( $file ) && strtolower( pathinfo( $file, PATHINFO_EXTENSION ) ) === 'svg' ) ) {
			return [];
		}

		return $sizes;
	}
}
