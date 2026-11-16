import { templateConfig } from '../models/editor-wp-model';

interface AdminApiResponseModel<T>
{
	success: boolean;
	data: T | { message?: string };
}

export class AdminApiService
{
	get canManage(): boolean
	{
		return Boolean( templateConfig?.canManageTemplates );
	}

	request<T>( action: string, data: Record<string, string | number> = {} ): Promise<T>
	{
		const body = new URLSearchParams( {
			action,
			nonce: templateConfig.nonce,
		} );

		Object.entries( data ).forEach( ( [ key, value ] ) => body.set( key, String( value ) ) );

		return fetch( templateConfig.ajaxUrl, {
			method: 'POST',
			headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
			credentials: 'same-origin',
			body,
		} ).then( ( response ) => this.readResponse<T>( response ) );
	}

	uploadFile<T>( action: string, file: File ): Promise<T>
	{
		const body = new FormData();
		body.set( 'action', action );
		body.set( 'nonce', templateConfig.nonce );
		body.set( 'image', file );

		return fetch( templateConfig.ajaxUrl, {
			method: 'POST',
			credentials: 'same-origin',
			body,
		} ).then( ( response ) => this.readResponse<T>( response ) );
	}

	private readResponse<T>( response: Response ): Promise<T>
	{
		return response.json().then( ( result: AdminApiResponseModel<T> ) => {
			if ( ! result.success ) {
				const error = result.data as { message?: string };
				throw new Error( error.message ?? 'The request could not be completed.' );
			}

			return result.data as T;
		} );
	}
}
