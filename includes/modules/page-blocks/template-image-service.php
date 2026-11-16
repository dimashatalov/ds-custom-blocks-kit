<?php

namespace DS_Custom_Blocks_Kit\Modules\Page_Blocks;

final class TemplateImageService
{
	private const MAX_FILE_SIZE = 10485760;
	private const UPLOAD_FOLDER = '/ds-custom-blocks-kit/template-images';
	private const ALLOWED_MIMES = [
		'jpg|jpeg|jpe' => 'image/jpeg',
		'png'          => 'image/png',
		'gif'          => 'image/gif',
		'webp'         => 'image/webp',
	];

	public function upload( array $file ): array
	{
		if ( empty( $file['tmp_name'] ) || ! empty( $file['error'] ) || (int) ( $file['size'] ?? 0 ) > self::MAX_FILE_SIZE ) {
			throw new \InvalidArgumentException( __( 'Choose an image smaller than 10 MB.', 'ds-custom-blocks-kit' ) );
		}

		$file_type = wp_check_filetype_and_ext( $file['tmp_name'], $file['name'], self::ALLOWED_MIMES );

		if ( ! in_array( $file_type['type'] ?? '', self::ALLOWED_MIMES, true ) ) {
			throw new \InvalidArgumentException( __( 'Upload a JPG, PNG, GIF or WebP image.', 'ds-custom-blocks-kit' ) );
		}

		require_once ABSPATH . 'wp-admin/includes/file.php';

		$upload_dir_filter = static function ( array $uploads ): array {
			$uploads['subdir'] = self::UPLOAD_FOLDER;
			$uploads['path']   = $uploads['basedir'] . self::UPLOAD_FOLDER;
			$uploads['url']    = $uploads['baseurl'] . self::UPLOAD_FOLDER;

			return $uploads;
		};

		add_filter( 'upload_dir', $upload_dir_filter );

		try {
			$upload = wp_handle_upload(
				$file,
				[
					'test_form' => false,
					'mimes'     => self::ALLOWED_MIMES,
				]
			);
		} finally {
			remove_filter( 'upload_dir', $upload_dir_filter );
		}

		if ( isset( $upload['error'] ) ) {
			throw new \RuntimeException( $upload['error'] );
		}

		$uploads = wp_upload_dir();
		$path    = ltrim( str_replace( $uploads['basedir'], '', $upload['file'] ), '/\\' );

		return [
			'url'      => esc_url_raw( $upload['url'] ),
			'path'     => str_replace( '\\', '/', $path ),
			'fileName' => sanitize_file_name( wp_basename( $upload['file'] ) ),
			'mimeType' => sanitize_mime_type( $upload['type'] ),
		];
	}

	public function export_image( array $image ): array
	{
		$relative_path = (string) ( $image['path'] ?? '' );

		if ( ! str_starts_with( $relative_path, 'ds-custom-blocks-kit/template-images/' ) || str_contains( $relative_path, '..' ) ) {
			throw new \RuntimeException( __( 'A template image could not be exported.', 'ds-custom-blocks-kit' ) );
		}

		$uploads   = wp_upload_dir();
		$base_path = realpath( $uploads['basedir'] );
		$file_path = realpath( trailingslashit( $uploads['basedir'] ) . $relative_path );

		if ( ! $base_path || ! $file_path || ! is_file( $file_path ) || ! str_starts_with( $file_path, $base_path . DIRECTORY_SEPARATOR ) ) {
			throw new \RuntimeException( __( 'A template image file is missing; export could not be completed.', 'ds-custom-blocks-kit' ) );
		}

		$file_contents = file_get_contents( $file_path );

		if ( ! is_string( $file_contents ) || strlen( $file_contents ) > self::MAX_FILE_SIZE ) {
			throw new \RuntimeException( __( 'A template image exceeds the 10 MB export limit.', 'ds-custom-blocks-kit' ) );
		}

		return [
			'fileName' => sanitize_file_name( (string) ( $image['fileName'] ?? wp_basename( $file_path ) ) ),
			'mimeType' => sanitize_mime_type( (string) ( $image['mimeType'] ?? '' ) ),
			'data'     => base64_encode( $file_contents ),
		];
	}

	public function decode_exported_image( array $image ): array
	{
		$file_name = sanitize_file_name( (string) ( $image['fileName'] ?? '' ) );
		$mime_type = sanitize_mime_type( (string) ( $image['mimeType'] ?? '' ) );
		$data      = base64_decode( (string) ( $image['data'] ?? '' ), true );
		$file_type = wp_check_filetype( $file_name, self::ALLOWED_MIMES );
		$finfo     = finfo_open( FILEINFO_MIME_TYPE );
		$data_type = $finfo ? finfo_buffer( $finfo, is_string( $data ) ? $data : '' ) : false;

		if ( $finfo ) {
			finfo_close( $finfo );
		}

		if ( ! is_string( $data ) || $data === '' || strlen( $data ) > self::MAX_FILE_SIZE || $file_name === '' || ! in_array( $mime_type, self::ALLOWED_MIMES, true ) || ( $file_type['type'] ?? '' ) !== $mime_type || $data_type !== $mime_type ) {
			throw new \InvalidArgumentException( __( 'A template image in the JSON file is invalid.', 'ds-custom-blocks-kit' ) );
		}

		return [
			'fileName' => $file_name,
			'mimeType' => $mime_type,
			'data'     => $data,
		];
	}

	public function store_exported_image( array $image ): array
	{
		$uploads = wp_upload_dir();

		if ( ! empty( $uploads['error'] ) ) {
			throw new \RuntimeException( $uploads['error'] );
		}

		$directory = trailingslashit( $uploads['basedir'] ) . ltrim( self::UPLOAD_FOLDER, '/' );

		if ( ! wp_mkdir_p( $directory ) ) {
			throw new \RuntimeException( __( 'The template image directory could not be created.', 'ds-custom-blocks-kit' ) );
		}

		$file_name = wp_unique_filename( $directory, $image['fileName'] );
		$file_path = trailingslashit( $directory ) . $file_name;
		$written   = file_put_contents( $file_path, $image['data'], LOCK_EX );

		if ( $written !== strlen( $image['data'] ) ) {
			if ( file_exists( $file_path ) ) {
				unlink( $file_path );
			}

			throw new \RuntimeException( __( 'The template image could not be imported.', 'ds-custom-blocks-kit' ) );
		}

		return [
			'url'      => esc_url_raw( trailingslashit( $uploads['baseurl'] ) . ltrim( self::UPLOAD_FOLDER, '/' ) . '/' . rawurlencode( $file_name ) ),
			'path'     => ltrim( self::UPLOAD_FOLDER, '/' ) . '/' . $file_name,
			'fileName' => $file_name,
			'mimeType' => $image['mimeType'],
		];
	}
}
