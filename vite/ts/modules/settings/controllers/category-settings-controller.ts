import type { SettingsCategoryModel, SimpleTablesConstructor, SimpleTablesInstanceModel, SimpleTablesOptionsModel } from '../models/settings-model';
import { SettingsApiService } from '../services/settings-api-service';

type NoticeCallback = ( message: string, isError?: boolean ) => void;

export class CategorySettingsController
{
	private readonly config = window.dsCustomBlocksKitSettingsConfig;
	private readonly table: SimpleTablesInstanceModel | null;
	private searchTimer = 0;
	private editingCategoryId = 0;

	constructor(
		private readonly root: HTMLElement,
		private readonly api: SettingsApiService,
		private readonly showNotice: NoticeCallback,
		private readonly onCategoriesChanged: () => void
	) {
		this.table = this.createTable( {
			target: this.element( '[data-category-table]' ),
			ajax_url: this.config.ajaxUrl,
			ajax_vars: {
				action: this.config.actions.categoryRows,
				nonce: this.config.nonce,
				page: 1,
				per_page: 25,
				search_string: '',
			},
			items_per_page: 25,
			cols: [
				{ title: this.config.labels.categoryName, display: 'name' },
				{ title: this.config.labels.templates, display: 'template_count' },
				{ title: this.config.labels.actions, display: 'actions' },
			],
			empty_message: this.config.labels.categoryEmpty,
		} );
	}

	register(): void
	{
		this.table?.update();
		this.element<HTMLInputElement>( '[data-category-search]' ).addEventListener( 'input', ( event ) => {
			window.clearTimeout( this.searchTimer );
			this.searchTimer = window.setTimeout( () => {
				this.updateTableVariables( { search_string: ( event.currentTarget as HTMLInputElement ).value, page: 1 } );
			}, 250 );
		} );
		this.element<HTMLButtonElement>( '[data-category-create]' ).addEventListener( 'click', () => this.openDialog() );
		this.element( '[data-category-table]' ).addEventListener( 'click', ( event ) => this.handleTableAction( event ) );
		this.registerDialog();
	}

	private registerDialog(): void
	{
		const dialog = this.element<HTMLDialogElement>( '[data-category-dialog]' );
		const form = this.element<HTMLFormElement>( '[data-category-form]' );

		this.root.querySelectorAll<HTMLButtonElement>( '[data-category-close], [data-category-cancel]' ).forEach( ( button ) => {
			button.addEventListener( 'click', () => dialog.close() );
		} );

		form.addEventListener( 'submit', ( event ) => {
			event.preventDefault();
			this.saveCategory();
		} );
	}

	private handleTableAction( event: Event ): void
	{
		const button = ( event.target as Element ).closest<HTMLButtonElement>( '[data-category-action]' );
		const categoryId = Number( button?.dataset.id );

		if ( ! button || ! categoryId ) {
			return;
		}

		if ( button.dataset.categoryAction === 'edit' ) {
			const row = button.closest( '.st-row' );
			const name = row?.querySelector( '.st-cell' )?.textContent?.trim() ?? '';
			this.openDialog( categoryId, name );
		}

		if ( button.dataset.categoryAction === 'delete' ) {
			this.deleteCategory( categoryId );
		}
	}

	private openDialog( categoryId = 0, name = '' ): void
	{
		this.editingCategoryId = categoryId;
		this.element<HTMLInputElement>( '[data-category-id]' ).value = categoryId ? String( categoryId ) : '';
		this.element<HTMLInputElement>( '[data-category-name]' ).value = name;
		this.element<HTMLHeadingElement>( '[data-category-dialog-title]' ).textContent = categoryId ? this.config.labels.renameCategoryTitle : this.config.labels.createCategoryTitle;
		this.element<HTMLParagraphElement>( '[data-category-message]' ).hidden = true;
		this.element<HTMLDialogElement>( '[data-category-dialog]' ).showModal();
	}

	private async saveCategory(): Promise<void>
	{
		const name = this.element<HTMLInputElement>( '[data-category-name]' ).value.trim();
		const saveButton = this.element<HTMLButtonElement>( '[data-category-save]' );

		if ( ! name ) {
			return;
		}

		saveButton.disabled = true;

		try {
			const action = this.editingCategoryId ? this.config.actions.renameCategory : this.config.actions.createCategory;
			const values: Record<string, string | number> = { name };

			if ( this.editingCategoryId ) {
				values.categoryId = this.editingCategoryId;
			}

			await this.api.request<SettingsCategoryModel>( action, values );
			this.element<HTMLDialogElement>( '[data-category-dialog]' ).close();
			this.showNotice( this.config.labels.categorySaved );
			this.refreshTable();
			this.onCategoriesChanged();
		} catch ( error ) {
			const message = error instanceof Error ? error.message : this.config.labels.error;
			const messageElement = this.element<HTMLParagraphElement>( '[data-category-message]' );
			messageElement.textContent = message;
			messageElement.hidden = false;
		} finally {
			saveButton.disabled = false;
		}
	}

	private async deleteCategory( categoryId: number ): Promise<void>
	{
		if ( ! window.confirm( this.config.labels.confirmDeleteCategory ) ) {
			return;
		}

		try {
			await this.api.request( this.config.actions.deleteCategory, { categoryId } );
			this.showNotice( this.config.labels.categoryDeleted );
			this.refreshTable();
			this.onCategoriesChanged();
		} catch ( error ) {
			this.showNotice( error instanceof Error ? error.message : this.config.labels.error, true );
		}
	}

	private updateTableVariables( values: Record<string, string | number> ): void
	{
		if ( ! this.table ) {
			return;
		}

		this.table.set_ajax_vars( { ...this.table.getAjaxVars(), ...values } );
		this.table.update();
	}

	private refreshTable(): void
	{
		this.updateTableVariables( { page: 1 } );
	}

	private createTable( options: SimpleTablesOptionsModel ): SimpleTablesInstanceModel | null
	{
		const library = window.SimpleTables;
		const Constructor = ( typeof library === 'function' ? library : library?.default ) as SimpleTablesConstructor | undefined;

		return Constructor ? new Constructor( options ) : null;
	}

	private element<T extends HTMLElement = HTMLElement>( selector: string ): T
	{
		const element = this.root.querySelector<T>( selector );

		if ( ! element ) {
			throw new Error( `Missing settings element: ${ selector }` );
		}

		return element;
	}
}
