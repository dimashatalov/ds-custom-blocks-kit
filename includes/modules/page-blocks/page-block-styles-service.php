<?php

namespace DS_Custom_Blocks_Kit\Modules\Page_Blocks;

use DS_Custom_Blocks_Kit\Modules\Page_Templates\PageTemplatesService;

final class PageBlockStylesService
{
	public const INLINE_STYLES_OPTION = 'ds_cbk_inline_all_styles';

	private const PAGE_BLOCK          = 'ds-custom-blocks-kit/page-block';
	private const PAGE_CONTENT_BLOCK  = 'ds-custom-blocks-kit/page-content-for-template';
	private const REUSABLE_PAGE_BLOCK = 'ds-custom-blocks-kit/reusable-page-block';

	public function __construct(
		private readonly PageBlockFileService $file_service,
		private readonly PageTemplatesService $page_templates_service,
		private readonly PageBlockStylesCacheService $cache_service
	) {
	}

	public function styles_for_current_page(): string
	{
		$post          = is_singular() ? get_queried_object() : null;

		return $this->styles_for_post_context( $post instanceof \WP_Post ? $post : null );
	}

	public function styles_for_post( \WP_Post $post ): string
	{
		return $this->styles_for_post_context( $post );
	}

	public function styles_for_editor_post( \WP_Post $post ): string
	{
		$css = $this->styles_for_post_context( $post );

		return $css !== '' ? $this->scope_css_rules( $css, '.editor-styles-wrapper' ) : '';
	}

	public function inline_styles_enabled(): bool
	{
		return (bool) get_option( self::INLINE_STYLES_OPTION, true );
	}

	private function styles_for_post_context( ?\WP_Post $post ): string
	{
		$post_id       = $post instanceof \WP_Post ? $post->ID : 0;
		$generation    = $this->cache_service->generation();
		$cached        = $post_id > 0 ? $this->cache_service->get( $post_id, $generation ) : null;

		if ( $cached !== null ) {
			return $cached;
		}

		$styles         = [];
		$seen_reusables = [];
		$stylesheet     = $this->file_service->theme_stylesheet_path();

		if ( $stylesheet !== null ) {
			$styles[] = [
				'path'       => $stylesheet,
				'custom_css' => '',
				'block_id'   => '',
			];
		}

		if ( $post instanceof \WP_Post ) {
			$template = $this->page_templates_service->template_for_render( $post );

			$this->collect_blocks(
				parse_blocks( $template instanceof \WP_Post ? $template->post_content : $post->post_content ),
				$post,
				$styles,
				$seen_reusables
			);
		} else {
			global $wp_query;

			foreach ( $wp_query->posts ?? [] as $post ) {
				if ( $post instanceof \WP_Post ) {
					$this->collect_blocks( parse_blocks( $post->post_content ), $post, $styles, $seen_reusables );
				}
			}
		}

		$css_chunks = [];

		foreach ( $styles as $style ) {
			$path = $style['path'];

			if ( $path !== null ) {
				$css = $this->file_service->read_css( $path );

				if ( $css !== null && trim( $css ) !== '' ) {
					$this->add_css_chunk( $css_chunks, $this->minify( $this->rebase_urls( $css, $path ) ) );
				}
			}

			$custom_css = trim( $style['custom_css'] );

			if ( $custom_css !== '' ) {
				if ( $style['block_id'] !== '' ) {
					$custom_css = $this->scope_custom_css( $custom_css, $style['block_id'] );
				}

				$this->add_css_chunk( $css_chunks, $this->minify( $custom_css ) );
			}
		}

		$css = str_ireplace( '</style', '<\/style', implode( ' ', $css_chunks ) );

		if ( $post_id > 0 ) {
			$this->cache_service->set( $post_id, $css, $generation );
		}

		return $css;
	}

	private function add_css_chunk( array &$css_chunks, string $css ): void
	{
		if ( $css === '' ) {
			return;
		}

		$css_chunks[ md5( $css ) ] = $css;
	}

	private function rebase_urls( string $css, string $path ): string
	{
		$url = $this->file_service->url_for_path( $path );

		if ( $url === null ) {
			return $css;
		}

		$base = substr( $url, 0, strrpos( $url, '/' ) + 1 );

		return preg_replace_callback(
			'~url\(\s*(?:(["\'])(.*?)\1|([^)]*))\s*\)~i',
			static function ( array $matches ) use ( $base ): string {
				$source = trim( ( $matches[2] ?? '' ) !== '' ? $matches[2] : ( $matches[3] ?? '' ) );

				if ( $source === '' || preg_match( '~^(?:[a-z][a-z0-9+.-]*:|//|/|#)~i', $source ) ) {
					return $matches[0];
				}

				return 'url("' . str_replace( '"', '%22', $base . $source ) . '")';
			},
			$css
		) ?? $css;
	}

	private function collect_blocks(
		array $blocks,
		\WP_Post $post,
		array &$styles,
		array &$seen_reusables,
		bool $inside_original_content = false
	): void
	{
		foreach ( $blocks as $block ) {
			$name = $block['blockName'] ?? '';

			if ( $name === self::PAGE_BLOCK ) {
				$attributes = $block['attrs'] ?? [];
				$slug       = (string) ( $attributes['templateSlug'] ?? 'default' );
				$template   = $this->file_service->resolve_template( $slug );
				$css_path   = $this->file_service->css_path_for_template( $template );
				$custom_css = $attributes['payload']['values']['fields']['customCss'] ?? '';
				$block_id   = sanitize_html_class( (string) ( $attributes['blockId'] ?? '' ) );

				if ( $css_path !== null || ( is_string( $custom_css ) && trim( $custom_css ) !== '' ) ) {
					$styles[] = [
						'path'       => $css_path,
						'custom_css' => is_string( $custom_css ) ? $custom_css : '',
						'block_id'   => $block_id,
					];
				}
			} elseif ( $name === self::PAGE_CONTENT_BLOCK && ! $inside_original_content ) {
				$this->collect_blocks( parse_blocks( $post->post_content ), $post, $styles, $seen_reusables, true );
			} elseif ( $name === self::REUSABLE_PAGE_BLOCK ) {
				$attributes    = $block['attrs'] ?? [];
				$reusable_id   = absint( $attributes['postId'] ?? 0 );
				$reusable_type = sanitize_key( (string) ( $attributes['postType'] ?? '' ) );

				if ( $reusable_type === 'ds_cbk_reusable' && $reusable_id > 0 && ! isset( $seen_reusables[ $reusable_id ] ) ) {
					$seen_reusables[ $reusable_id ] = true;
					$reusable = get_post( $reusable_id );

					if ( $reusable instanceof \WP_Post && $reusable->post_type === $reusable_type && $reusable->post_status === 'publish' ) {
						$this->collect_blocks( parse_blocks( $reusable->post_content ), $post, $styles, $seen_reusables, $inside_original_content );
					}
				}
			} elseif ( $name === 'core/block' ) {
				$reference_id = absint( $block['attrs']['ref'] ?? 0 );

				if ( $reference_id > 0 && ! isset( $seen_reusables[ $reference_id ] ) ) {
					$seen_reusables[ $reference_id ] = true;
					$reusable = get_post( $reference_id );

					if ( $reusable instanceof \WP_Post && $reusable->post_type === 'wp_block' ) {
						$this->collect_blocks( parse_blocks( $reusable->post_content ), $post, $styles, $seen_reusables, $inside_original_content );
					}
				}
			}

			if ( ! empty( $block['innerBlocks'] ) ) {
				$this->collect_blocks( $block['innerBlocks'], $post, $styles, $seen_reusables, $inside_original_content );
			}
		}
	}

	private function scope_custom_css( string $css, string $block_id ): string
	{
		return $this->scope_css_rules( $css, $this->css_id_selector( $block_id ) );
	}

	private function scope_css_rules( string $css, string $scope ): string
	{
		$result = '';
		$start  = 0;
		$length = strlen( $css );

		while ( $start < $length ) {
			$delimiter = $this->find_css_delimiter( $css, $start );

			if ( $delimiter === null ) {
				return $result . substr( $css, $start );
			}

			[ $position, $character ] = $delimiter;

			if ( $character === ';' ) {
				$result .= substr( $css, $start, $position - $start + 1 );
				$start   = $position + 1;
				continue;
			}

			$close = $this->find_css_block_end( $css, $position );

			if ( $close === null ) {
				return $result . substr( $css, $start );
			}

			$prelude = substr( $css, $start, $position - $start );
			$body    = substr( $css, $position + 1, $close - $position - 1 );

			if ( preg_match( '/^\s*@([a-z-]+)/i', $prelude, $matches ) ) {
				$containers = [ 'container', 'document', 'layer', 'media', 'scope', 'starting-style', 'supports' ];
				$rule_body  = in_array( strtolower( $matches[1] ), $containers, true )
					? $this->scope_css_rules( $body, $scope )
					: $body;

				$result .= $prelude . '{' . $rule_body . '}';
			} else {
				$selectors = $this->split_css_selectors( trim( $prelude ) );
				$selectors = array_map( fn ( string $selector ): string => $this->scope_css_selector( $selector, $scope ), $selectors );

				$result .= implode( ', ', $selectors ) . '{' . $body . '}';
			}

			$start = $close + 1;
		}

		return $result;
	}

	private function find_css_delimiter( string $css, int $start ): ?array
	{
		$quote    = '';
		$comment  = false;
		$parens   = 0;
		$brackets = 0;

		for ( $index = $start, $length = strlen( $css ); $index < $length; $index++ ) {
			$character = $css[ $index ];

			if ( $comment ) {
				if ( $character === '*' && ( $css[ $index + 1 ] ?? '' ) === '/' ) {
					$comment = false;
					$index++;
				}

				continue;
			}

			if ( $quote !== '' ) {
				if ( $character === '\\' ) {
					$index++;
				} elseif ( $character === $quote ) {
					$quote = '';
				}

				continue;
			}

			if ( $character === '/' && ( $css[ $index + 1 ] ?? '' ) === '*' ) {
				$comment = true;
				$index++;
			} elseif ( $character === '"' || $character === "'" ) {
				$quote = $character;
			} elseif ( $character === '(' ) {
				$parens++;
			} elseif ( $character === ')' ) {
				$parens--;
			} elseif ( $character === '[' ) {
				$brackets++;
			} elseif ( $character === ']' ) {
				$brackets--;
			} elseif ( $parens === 0 && $brackets === 0 && ( $character === '{' || $character === ';' ) ) {
				return [ $index, $character ];
			}
		}

		return null;
	}

	private function find_css_block_end( string $css, int $open ): ?int
	{
		$depth   = 1;
		$quote   = '';
		$comment = false;

		for ( $index = $open + 1, $length = strlen( $css ); $index < $length; $index++ ) {
			$character = $css[ $index ];

			if ( $comment ) {
				if ( $character === '*' && ( $css[ $index + 1 ] ?? '' ) === '/' ) {
					$comment = false;
					$index++;
				}

				continue;
			}

			if ( $quote !== '' ) {
				if ( $character === '\\' ) {
					$index++;
				} elseif ( $character === $quote ) {
					$quote = '';
				}

				continue;
			}

			if ( $character === '/' && ( $css[ $index + 1 ] ?? '' ) === '*' ) {
				$comment = true;
				$index++;
			} elseif ( $character === '"' || $character === "'" ) {
				$quote = $character;
			} elseif ( $character === '{' ) {
				$depth++;
			} elseif ( $character === '}' && --$depth === 0 ) {
				return $index;
			}
		}

		return null;
	}

	private function split_css_selectors( string $selectors ): array
	{
		$result   = [];
		$start    = 0;
		$quote    = '';
		$comment  = false;
		$parens   = 0;
		$brackets = 0;

		for ( $index = 0, $length = strlen( $selectors ); $index < $length; $index++ ) {
			$character = $selectors[ $index ];

			if ( $comment ) {
				if ( $character === '*' && ( $selectors[ $index + 1 ] ?? '' ) === '/' ) {
					$comment = false;
					$index++;
				}

				continue;
			}

			if ( $quote !== '' ) {
				if ( $character === '\\' ) {
					$index++;
				} elseif ( $character === $quote ) {
					$quote = '';
				}

				continue;
			}

			if ( $character === '/' && ( $selectors[ $index + 1 ] ?? '' ) === '*' ) {
				$comment = true;
				$index++;
			} elseif ( $character === '"' || $character === "'" ) {
				$quote = $character;
			} elseif ( $character === '(' ) {
				$parens++;
			} elseif ( $character === ')' ) {
				$parens--;
			} elseif ( $character === '[' ) {
				$brackets++;
			} elseif ( $character === ']' ) {
				$brackets--;
			} elseif ( $character === ',' && $parens === 0 && $brackets === 0 ) {
				$result[] = trim( substr( $selectors, $start, $index - $start ) );
				$start    = $index + 1;
			}
		}

		$result[] = trim( substr( $selectors, $start ) );

		return $result;
	}

	private function scope_css_selector( string $selector, string $scope ): string
	{
		if ( $selector === '' || str_starts_with( $selector, $scope ) ) {
			return $selector;
		}

		if ( $selector[0] === '&' ) {
			return $scope . substr( $selector, 1 );
		}

		if ( preg_match( '/^(?:html|body|:root)(?=$|[\s>+~.#:\[])/i', $selector, $matches ) ) {
			return $scope . substr( $selector, strlen( $matches[0] ) );
		}

		if ( $selector[0] === ':' ) {
			return $scope . $selector;
		}

		return $scope . ' ' . $selector;
	}

	private function css_id_selector( string $block_id ): string
	{
		$escaped_id = preg_replace_callback(
			'/^([0-9])/',
			static fn ( array $matches ): string => '\\' . dechex( ord( $matches[1] ) ) . ' ',
			$block_id
		);

		return '#' . ( $escaped_id ?? $block_id );
	}

	private function minify( string $css ): string
	{
		$result        = '';
		$quote         = '';
		$pending_space = false;
		$length        = strlen( $css );

		for ( $index = 0; $index < $length; $index++ ) {
			$character = $css[ $index ];

			if ( $quote !== '' ) {
				$result .= $character;

				if ( $character === '\\' && $index + 1 < $length ) {
					$result .= $css[ ++$index ];
				} elseif ( $character === $quote ) {
					$quote = '';
				}

				continue;
			}

			if ( $character === '/' && ( $css[ $index + 1 ] ?? '' ) === '*' ) {
				$end   = strpos( $css, '*/', $index + 2 );
				$index = $end === false ? $length : $end + 1;
				continue;
			}

			if ( ctype_space( $character ) ) {
				$pending_space = true;
				continue;
			}

			if ( $pending_space && $result !== '' ) {
				$result .= ' ';
			}

			$pending_space = false;
			$result       .= $character;

			if ( $character === '"' || $character === "'" ) {
				$quote = $character;
			}
		}

		return trim( $result );
	}
}
