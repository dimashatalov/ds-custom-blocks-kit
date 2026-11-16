<?php
/**
 * Plugin Name: DS Custom Blocks Kit
 * Description: Custom Gutenberg page blocks, reusable templates, and settings.
 * Version: 1.0.1
 * Text Domain: ds-custom-blocks-kit
 */

defined( 'ABSPATH' ) || exit;

use DS_Custom_Blocks_Kit\Modules\Page_Blocks\PageBlocksController;
use DS_Custom_Blocks_Kit\Modules\Page_Blocks\LanguageService as PageBlocksLanguageService;
use DS_Custom_Blocks_Kit\Modules\Page_Blocks\ObjectSearchService as PageBlocksObjectSearchService;
use DS_Custom_Blocks_Kit\Modules\Page_Blocks\PageBlocksRepository;
use DS_Custom_Blocks_Kit\Modules\Page_Blocks\PageBlocksService;
use DS_Custom_Blocks_Kit\Modules\Page_Blocks\PageBlockFileService;
use DS_Custom_Blocks_Kit\Modules\Page_Blocks\PageBlockFieldIdMigrationService;
use DS_Custom_Blocks_Kit\Modules\Page_Blocks\PageBlockFieldIdService;
use DS_Custom_Blocks_Kit\Modules\Page_Blocks\PageBlockRendererService;
use DS_Custom_Blocks_Kit\Modules\Page_Blocks\PageBlockStylesController;
use DS_Custom_Blocks_Kit\Modules\Page_Blocks\PageBlockStylesService;
use DS_Custom_Blocks_Kit\Modules\Page_Blocks\PageBlockStylesCacheController;
use DS_Custom_Blocks_Kit\Modules\Page_Blocks\PageBlockStylesCacheService;
use DS_Custom_Blocks_Kit\Modules\Page_Blocks\TemplateImageService as PageBlocksTemplateImageService;
use DS_Custom_Blocks_Kit\Modules\Gutenberg\GutenbergController;
use DS_Custom_Blocks_Kit\Modules\Gutenberg\PageContentForTemplateService;
use DS_Custom_Blocks_Kit\Modules\Media\SvgUploadsController;
use DS_Custom_Blocks_Kit\Modules\Page_Templates\PageTemplatesController;
use DS_Custom_Blocks_Kit\Modules\Page_Templates\PageTemplatesRepository;
use DS_Custom_Blocks_Kit\Modules\Page_Templates\PageTemplatesService;
use DS_Custom_Blocks_Kit\Modules\Post_Content_Interceptor\PostContentInterceptorController;
use DS_Custom_Blocks_Kit\Modules\Post_Content_Interceptor\PostContentInterceptorService;
use DS_Custom_Blocks_Kit\Modules\Reusable_Page_Blocks\ReusablePageBlocksController;
use DS_Custom_Blocks_Kit\Modules\Reusable_Page_Blocks\ReusablePageBlockRendererService;
use DS_Custom_Blocks_Kit\Modules\Reusable_Page_Blocks\ReusablePageBlocksService;
use DS_Custom_Blocks_Kit\Modules\Settings\SettingsController;
use DS_Custom_Blocks_Kit\Modules\Settings\SettingsService;

define( 'DS_CUSTOM_BLOCKS_KIT_VERSION', '1.0.1' );
define( 'DS_CUSTOM_BLOCKS_KIT_FILE', __FILE__ );

require_once __DIR__ . '/autoloader.php';

( new SvgUploadsController() )->register();

$page_blocks_repository             = new PageBlocksRepository();
$page_blocks_service                = new PageBlocksService( $page_blocks_repository );
$page_block_field_id_service        = new PageBlockFieldIdService();
$page_block_field_id_migration       = new PageBlockFieldIdMigrationService( $page_block_field_id_service );
$page_blocks_language_service       = new PageBlocksLanguageService();
$page_blocks_object_search_service  = new PageBlocksObjectSearchService( $page_blocks_language_service );
$page_blocks_template_image_service = new PageBlocksTemplateImageService();
$page_block_file_service            = new PageBlockFileService();
$page_blocks_controller             = new PageBlocksController(
	$page_blocks_service,
	$page_blocks_object_search_service,
	$page_blocks_template_image_service,
	new PageBlockRendererService( $page_block_file_service )
);
$page_templates_repository           = new PageTemplatesRepository();
$page_templates_service              = new PageTemplatesService( $page_templates_repository );
$page_content_for_template_service   = new PageContentForTemplateService();
$reusable_page_blocks_service        = new ReusablePageBlocksService();
$reusable_page_block_renderer_service = new ReusablePageBlockRendererService();
$post_content_interceptor_service    = new PostContentInterceptorService( $page_templates_service );
$settings_service                    = new SettingsService( $page_blocks_service, $page_blocks_template_image_service );
$page_block_styles_cache_service     = new PageBlockStylesCacheService();
$page_block_styles_service           = new PageBlockStylesService(
	$page_block_file_service,
	$page_templates_service,
	$page_block_styles_cache_service
);

$page_blocks_controller->register();
add_action( 'admin_init', [ $page_block_field_id_migration, 'maybe_migrate' ], 1 );
( new PageBlockStylesController( $page_block_styles_service ) )->register();
( new PageBlockStylesCacheController( $page_block_styles_cache_service ) )->register();
$page_templates_controller = new PageTemplatesController( $page_templates_service );
$page_templates_controller->register();
( new ReusablePageBlocksController( $reusable_page_blocks_service ) )->register();
( new PostContentInterceptorController( $post_content_interceptor_service, $page_content_for_template_service ) )->register();
register_activation_hook( DS_CUSTOM_BLOCKS_KIT_FILE, [ $page_blocks_service, 'install' ] );
( new GutenbergController( $page_blocks_controller, $page_content_for_template_service, $reusable_page_block_renderer_service ) )->register();
( new SettingsController( $settings_service ) )->register();
