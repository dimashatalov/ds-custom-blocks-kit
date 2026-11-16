export class ColorFieldService
{
	normalizeHex( input: string ): string | null
	{
		const hex = input.trim().replace( /^#/, '' );

		if ( /^[0-9a-f]{6}$/i.test( hex ) ) {
			return `#${ hex.toLowerCase() }`;
		}

		if ( /^[0-9a-f]{3}$/i.test( hex ) ) {
			return `#${ [ ...hex.toLowerCase() ].map( ( digit ) => digit + digit ).join( '' ) }`;
		}

		return null;
	}
}
