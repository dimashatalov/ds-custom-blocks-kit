export class PageTemplateSelectorController
{
	public register(): void
	{
		document.addEventListener( 'change', ( event: Event ) => {
			const target = event.target;

			if ( !( target instanceof HTMLSelectElement ) || ! target.matches( '[data-page-template-select]' ) ) {
				return;
			}

			const metabox = target.closest( '.inside' ) ?? document;
			const explicitSelection = metabox.querySelector<HTMLInputElement>( '[data-page-template-explicit]' );

			if ( explicitSelection ) {
				explicitSelection.value = '1';
			}
		} );
	}
}
