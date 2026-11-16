import type { DropPosition, RepeaterItemModel } from '../models/repeater-model';

export class RepeaterService
{
	add<T extends RepeaterItemModel>( items: T[], createItem: () => T ): T[]
	{
		return [ ...items, createItem() ];
	}

	replace<T extends RepeaterItemModel>( items: T[], updated: T ): T[]
	{
		return items.map( ( item ) => item.id === updated.id ? updated : item );
	}

	remove<T extends RepeaterItemModel>( items: T[], id: string ): T[]
	{
		return items.filter( ( item ) => item.id !== id );
	}

	moveBy<T extends RepeaterItemModel>( items: T[], id: string, offset: number ): T[]
	{
		const from = items.findIndex( ( item ) => item.id === id );
		const to = from + offset;

		if ( from < 0 || to < 0 || to >= items.length ) {
			return items;
		}

		const next = [ ...items ];
		const [ moved ] = next.splice( from, 1 );
		next.splice( to, 0, moved );

		return next;
	}

	moveTo<T extends RepeaterItemModel>(
		items: T[],
		sourceId: string,
		targetId: string,
		position: DropPosition
	): T[]
	{
		if ( sourceId === targetId ) {
			return items;
		}

		const source = items.find( ( item ) => item.id === sourceId );

		if ( ! source || ! items.some( ( item ) => item.id === targetId ) ) {
			return items;
		}

		const next = this.remove( items, sourceId );
		const targetIndex = next.findIndex( ( item ) => item.id === targetId );
		next.splice( targetIndex + ( position === 'after' ? 1 : 0 ), 0, source );

		return next;
	}
}
