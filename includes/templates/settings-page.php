<div class="wrap ds-custom-blocks-kit-settings" data-ds-cbk-settings>
	<h1><?php esc_html_e( 'DS Custom Blocks Kit Settings', 'ds-custom-blocks-kit' ); ?></h1>

	<div class="notice is-dismissible" data-settings-notice hidden><p></p></div>

	<nav class="nav-tab-wrapper" role="tablist" aria-label="<?php esc_attr_e( 'Settings areas', 'ds-custom-blocks-kit' ); ?>">
		<button type="button" class="nav-tab nav-tab-active" role="tab" aria-selected="true" data-settings-tab="page-blocks-templates">
			<?php esc_html_e( 'Page Blocks Templates', 'ds-custom-blocks-kit' ); ?>
		</button>
		<button type="button" class="nav-tab" role="tab" aria-selected="false" data-settings-tab="general">
			<?php esc_html_e( 'General', 'ds-custom-blocks-kit' ); ?>
		</button>
		<button type="button" class="nav-tab" role="tab" aria-selected="false" data-settings-tab="css">
			<?php esc_html_e( 'CSS', 'ds-custom-blocks-kit' ); ?>
		</button>
		<button type="button" class="nav-tab" role="tab" aria-selected="false" data-settings-tab="javascript">
			<?php esc_html_e( 'JavaScript', 'ds-custom-blocks-kit' ); ?>
		</button>
		<button type="button" class="nav-tab" role="tab" aria-selected="false" data-settings-tab="documentation">
			<?php esc_html_e( 'Documentation', 'ds-custom-blocks-kit' ); ?>
		</button>
	</nav>

	<section class="ds-custom-blocks-kit-settings__panel" role="tabpanel" data-settings-panel="page-blocks-templates">
		<div class="ds-custom-blocks-kit-settings__section-heading">
			<div>
				<h2><?php esc_html_e( 'Page Blocks Templates', 'ds-custom-blocks-kit' ); ?></h2>
				<p><?php esc_html_e( 'Create templates in the Gutenberg editor, then manage their names, images, categories and availability here.', 'ds-custom-blocks-kit' ); ?></p>
			</div>
		</div>
		<div class="ds-custom-blocks-kit-settings__template-transfer">
			<button type="button" class="button button-secondary" data-template-export>
				<?php esc_html_e( 'Export JSON', 'ds-custom-blocks-kit' ); ?>
			</button>
			<label>
				<span><?php esc_html_e( 'Import JSON file', 'ds-custom-blocks-kit' ); ?></span>
				<input type="file" accept=".json,application/json" data-template-import-file>
			</label>
			<button type="button" class="button button-secondary" data-template-import disabled>
				<?php esc_html_e( 'Import templates', 'ds-custom-blocks-kit' ); ?>
			</button>
		</div>
		<p class="ds-custom-blocks-kit-settings__template-transfer-help">
			<?php esc_html_e( 'Matching categories are reused, exact templates are skipped, and other slug conflicts receive a unique suffix. A failed template is skipped so the rest can import.', 'ds-custom-blocks-kit' ); ?>
		</p>

		<div class="ds-custom-blocks-kit-settings__toolbar">
			<label>
				<span class="screen-reader-text"><?php esc_html_e( 'Search templates', 'ds-custom-blocks-kit' ); ?></span>
				<input type="search" placeholder="<?php esc_attr_e( 'Search templates…', 'ds-custom-blocks-kit' ); ?>" data-template-search>
			</label>
			<label>
				<span class="screen-reader-text"><?php esc_html_e( 'Filter by category', 'ds-custom-blocks-kit' ); ?></span>
				<select data-template-category-filter>
					<option value="0"><?php esc_html_e( 'All categories', 'ds-custom-blocks-kit' ); ?></option>
				</select>
			</label>
			<label>
				<span class="screen-reader-text"><?php esc_html_e( 'Filter by status', 'ds-custom-blocks-kit' ); ?></span>
				<select data-template-status-filter>
					<option value=""><?php esc_html_e( 'All statuses', 'ds-custom-blocks-kit' ); ?></option>
					<option value="active"><?php esc_html_e( 'Enabled', 'ds-custom-blocks-kit' ); ?></option>
					<option value="disabled"><?php esc_html_e( 'Disabled', 'ds-custom-blocks-kit' ); ?></option>
				</select>
			</label>
			<label>
				<span class="screen-reader-text"><?php esc_html_e( 'Sort templates', 'ds-custom-blocks-kit' ); ?></span>
				<select data-template-sort>
					<option value="name:asc"><?php esc_html_e( 'Name A–Z', 'ds-custom-blocks-kit' ); ?></option>
					<option value="name:desc"><?php esc_html_e( 'Name Z–A', 'ds-custom-blocks-kit' ); ?></option>
					<option value="updated_at:desc"><?php esc_html_e( 'Recently updated', 'ds-custom-blocks-kit' ); ?></option>
					<option value="status:asc"><?php esc_html_e( 'Status', 'ds-custom-blocks-kit' ); ?></option>
				</select>
			</label>
		</div>

		<div class="ds-custom-blocks-kit-settings__table-shell">
			<div data-template-table></div>
		</div>

		<section class="ds-custom-blocks-kit-settings__categories">
			<div class="ds-custom-blocks-kit-settings__section-heading">
				<div>
					<h2><?php esc_html_e( 'Page Blocks Categories', 'ds-custom-blocks-kit' ); ?></h2>
					<p><?php esc_html_e( 'Create, rename or remove categories. A category must be empty before it can be deleted.', 'ds-custom-blocks-kit' ); ?></p>
				</div>
				<button type="button" class="button button-secondary" data-category-create>
					<?php esc_html_e( 'Create category', 'ds-custom-blocks-kit' ); ?>
				</button>
			</div>
			<label class="ds-custom-blocks-kit-settings__search">
				<span class="screen-reader-text"><?php esc_html_e( 'Search categories', 'ds-custom-blocks-kit' ); ?></span>
				<input type="search" placeholder="<?php esc_attr_e( 'Search categories…', 'ds-custom-blocks-kit' ); ?>" data-category-search>
			</label>
			<div class="ds-custom-blocks-kit-settings__table-shell">
				<div data-category-table></div>
			</div>
		</section>
	</section>

	<section class="ds-custom-blocks-kit-settings__panel" role="tabpanel" data-settings-panel="general" hidden>
		<h2><?php esc_html_e( 'General', 'ds-custom-blocks-kit' ); ?></h2>
		<p><?php esc_html_e( 'General plugin settings will appear here.', 'ds-custom-blocks-kit' ); ?></p>
	</section>

	<section class="ds-custom-blocks-kit-settings__panel" role="tabpanel" data-settings-panel="css" hidden>
		<h2><?php esc_html_e( 'CSS', 'ds-custom-blocks-kit' ); ?></h2>
		<p><?php esc_html_e( 'Choose how page block styles are delivered.', 'ds-custom-blocks-kit' ); ?></p>
		<label class="ds-custom-blocks-kit-settings__setting">
			<input type="checkbox" data-css-inline-all-styles>
			<span><?php esc_html_e( 'Inline all styles', 'ds-custom-blocks-kit' ); ?></span>
		</label>
		<p class="description"><?php esc_html_e( 'Combines and minifies the styles used by the page blocks, then caches the result for each page until that page or a shared block source is updated.', 'ds-custom-blocks-kit' ); ?></p>
		<button type="button" class="button button-primary" data-css-settings-save>
			<?php esc_html_e( 'Save CSS settings', 'ds-custom-blocks-kit' ); ?>
		</button>
	</section>

	<section class="ds-custom-blocks-kit-settings__panel" role="tabpanel" data-settings-panel="javascript" hidden>
		<h2><?php esc_html_e( 'JavaScript', 'ds-custom-blocks-kit' ); ?></h2>
		<p><?php esc_html_e( 'JavaScript settings will appear here.', 'ds-custom-blocks-kit' ); ?></p>
	</section>

	<section class="ds-custom-blocks-kit-settings__panel" role="tabpanel" data-settings-panel="documentation" hidden>
		<?php require __DIR__ . '/page-block-documentation.php'; ?>
	</section>

	<dialog class="ds-custom-blocks-kit-settings__dialog" data-template-dialog>
		<form data-template-form>
			<header>
			<h2 data-template-dialog-title><?php esc_html_e( 'Edit template', 'ds-custom-blocks-kit' ); ?></h2>
				<button type="button" class="button-link" aria-label="<?php esc_attr_e( 'Close', 'ds-custom-blocks-kit' ); ?>" data-template-close>×</button>
			</header>
			<input type="hidden" data-template-id>
			<label>
				<span><?php esc_html_e( 'Name', 'ds-custom-blocks-kit' ); ?></span>
				<input type="text" maxlength="191" required data-template-name>
			</label>
			<label>
				<span><?php esc_html_e( 'Slug', 'ds-custom-blocks-kit' ); ?></span>
				<input type="text" maxlength="191" required data-template-slug>
			</label>
			<label>
				<span><?php esc_html_e( 'Category', 'ds-custom-blocks-kit' ); ?></span>
				<select required data-template-category></select>
			</label>
			<label>
				<span><?php esc_html_e( 'Status', 'ds-custom-blocks-kit' ); ?></span>
				<select data-template-status>
					<option value="active"><?php esc_html_e( 'Enabled', 'ds-custom-blocks-kit' ); ?></option>
					<option value="disabled"><?php esc_html_e( 'Disabled', 'ds-custom-blocks-kit' ); ?></option>
				</select>
			</label>
			<div class="ds-custom-blocks-kit-settings__image-field">
				<span><?php esc_html_e( 'Template image', 'ds-custom-blocks-kit' ); ?></span>
				<div data-template-image-preview hidden><img alt="" data-template-image-preview-img><span data-template-image-name></span></div>
				<div class="ds-custom-blocks-kit-settings__image-actions">
					<input type="file" accept="image/jpeg,image/png,image/gif,image/webp" data-template-image>
					<button type="button" class="button-link ds-custom-blocks-kit-settings__delete" data-template-image-remove hidden><?php esc_html_e( 'Remove image', 'ds-custom-blocks-kit' ); ?></button>
				</div>
				<small><?php esc_html_e( 'Stored in uploads without creating a Media Library item.', 'ds-custom-blocks-kit' ); ?></small>
			</div>
			<p class="ds-custom-blocks-kit-settings__dialog-message" data-template-message hidden></p>
			<footer>
				<button type="button" class="button" data-template-cancel><?php esc_html_e( 'Cancel', 'ds-custom-blocks-kit' ); ?></button>
				<button type="submit" class="button button-primary" data-template-save><?php esc_html_e( 'Save template', 'ds-custom-blocks-kit' ); ?></button>
			</footer>
		</form>
	</dialog>

	<dialog class="ds-custom-blocks-kit-settings__dialog ds-custom-blocks-kit-settings__dialog--small" data-category-dialog>
		<form data-category-form>
			<header>
				<h2 data-category-dialog-title><?php esc_html_e( 'Create category', 'ds-custom-blocks-kit' ); ?></h2>
				<button type="button" class="button-link" aria-label="<?php esc_attr_e( 'Close', 'ds-custom-blocks-kit' ); ?>" data-category-close>×</button>
			</header>
			<input type="hidden" data-category-id>
			<label>
				<span><?php esc_html_e( 'Name', 'ds-custom-blocks-kit' ); ?></span>
				<input type="text" maxlength="191" required data-category-name>
			</label>
			<p class="ds-custom-blocks-kit-settings__dialog-message" data-category-message hidden></p>
			<footer>
				<button type="button" class="button" data-category-cancel><?php esc_html_e( 'Cancel', 'ds-custom-blocks-kit' ); ?></button>
				<button type="submit" class="button button-primary" data-category-save><?php esc_html_e( 'Save category', 'ds-custom-blocks-kit' ); ?></button>
			</footer>
		</form>
	</dialog>
</div>
