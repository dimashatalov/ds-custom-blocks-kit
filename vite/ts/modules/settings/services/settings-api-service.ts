import type { TemplateImageModel } from '../../gutenberg-blocks/models/page-block-form-model';
import type { SettingsConfigModel } from '../models/settings-model';

export class SettingsApiService
{
	private readonly config: SettingsConfigModel = window.dsCustomBlocksKitSettingsConfig;

	request<T>( action: string, data: Record<string, string | number> = {} ): Promise<T>
	{
		const body = new URLSearchParams( {
			action,
			nonce: this.config.nonce,
		} );

		Object.entries( data ).forEach( ( [ key, value ] ) => body.set( key, String( value ) ) );

		return fetch( this.config.ajaxUrl, {
			method: 'POST',
			headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
			credentials: 'same-origin',
			body,
		} ).then( ( response ) => this.readResponse<T>( response ) );
	}

	uploadImage( file: File ): Promise<TemplateImageModel>
	{
		const body = new FormData();
		body.set( 'action', this.config.actions.uploadImage );
		body.set( 'nonce', this.config.nonce );
		body.set( 'image', file );

		return fetch( this.config.ajaxUrl, {
			method: 'POST',
			credentials: 'same-origin',
			body,
		} ).then( ( response ) => this.readResponse<TemplateImageModel>( response ) );
	}

	private readResponse<T>( response: Response ): Promise<T>
	{
		return response.json().then( ( result: { success: boolean; data: T | { message?: string } } ) => {
			if ( ! response.ok || ! result.success ) {
				const error = result.data as { message?: string };
				throw new Error( error.message ?? this.config.labels.error );
			}

			return result.data as T;
		} );
	}
}
