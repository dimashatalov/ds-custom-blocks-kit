import type { WPElement } from './editor-wp-model';

export interface RepeaterItemModel
{
	id: string;
}

export type DropPosition = 'before' | 'after';

export interface RepeaterControllerProps<T extends RepeaterItemModel>
{
	title: string;
	itemLabel: string;
	addLabel: string;
	emptyMessage: string;
	items: T[];
	createItem: () => T;
	getCollapsedLabel?: ( item: T, index: number ) => string;
	onChange: ( items: T[] ) => void;
	renderFields?: ( item: T, onChange: ( item: T ) => void ) => WPElement;
	reorderable?: boolean;
}
