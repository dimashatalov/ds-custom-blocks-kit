import { CategorySettingsController } from './category-settings-controller';
import { TemplateSettingsController } from './template-settings-controller';
import { SettingsApiService } from '../services/settings-api-service';

export class SettingsPageController
{
	register(): void
	{
		const root = document.querySelector<HTMLElement>( '[data-ds-cbk-settings]' );

		if ( ! root || ! window.dsCustomBlocksKitSettingsConfig ) {
			return;
		}

		const api = new SettingsApiService();
		const showNotice = ( message: string, isError = false ): void => this.showNotice( root, message, isError );
		const templateController = new TemplateSettingsController( root, api, showNotice );
		const categoryController = new CategorySettingsController(
			root,
			api,
			showNotice,
			() => {
				templateController.refreshCategories().catch( ( error: unknown ) => showNotice( error instanceof Error ? error.message : window.dsCustomBlocksKitSettingsConfig.labels.error, true ) );
			}
		);

		this.registerTabs( root );
		this.registerCssSettings( root, api, showNotice );
		templateController.register();
		categoryController.register();
	}

	private registerCssSettings(
		root: HTMLElement,
		api: SettingsApiService,
		showNotice: ( message: string, isError?: boolean ) => void
	): void
	{
		const inlineStyles = root.querySelector<HTMLInputElement>( '[data-css-inline-all-styles]' );
		const saveButton = root.querySelector<HTMLButtonElement>( '[data-css-settings-save]' );

		if ( ! inlineStyles || ! saveButton ) {
			return;
		}

		const config = window.dsCustomBlocksKitSettingsConfig;
		inlineStyles.checked = config.cssInlineEnabled;
		saveButton.addEventListener( 'click', async () => {
			saveButton.disabled = true;

			try {
				await api.request( config.actions.saveCssSettings, { inlineAllStyles: inlineStyles.checked ? 1 : 0 } );
				showNotice( config.labels.cssSettingsSaved );
			} catch ( error ) {
				showNotice( error instanceof Error ? error.message : config.labels.error, true );
			} finally {
				saveButton.disabled = false;
			}
		} );
	}

	private registerTabs( root: HTMLElement ): void
	{
		root.querySelectorAll<HTMLButtonElement>( '[data-settings-tab]' ).forEach( ( tab ) => {
			tab.addEventListener( 'click', () => {
				const activeTab = tab.dataset.settingsTab;

				root.querySelectorAll<HTMLButtonElement>( '[data-settings-tab]' ).forEach( ( item ) => {
					const isActive = item === tab;
					item.classList.toggle( 'nav-tab-active', isActive );
					item.setAttribute( 'aria-selected', String( isActive ) );
				} );

				root.querySelectorAll<HTMLElement>( '[data-settings-panel]' ).forEach( ( panel ) => {
					panel.hidden = panel.dataset.settingsPanel !== activeTab;
				} );
			} );
		} );
	}

	private showNotice( root: HTMLElement, message: string, isError: boolean ): void
	{
		const notice = root.querySelector<HTMLElement>( '[data-settings-notice]' );

		if ( ! notice ) {
			return;
		}

		notice.hidden = false;
		notice.className = `notice is-dismissible ${ isError ? 'notice-error' : 'notice-success' }`;
		notice.querySelector( 'p' )!.textContent = message;
	}
}
