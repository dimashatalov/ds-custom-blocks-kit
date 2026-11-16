export type ObjectReferenceType = 'post' | 'taxonomy';

export interface ObjectReferenceModel
{
	id: number;
	type: ObjectReferenceType;
}

export interface ObjectSelectorItemModel extends ObjectReferenceModel
{
	subtype: string;
	label: string;
	typeLabel: string;
}

export interface ObjectSelectorFilterModel
{
	value: string;
	label: string;
}

export interface ObjectSelectorResponseModel
{
	items: ObjectSelectorItemModel[];
	filters: {
		posts: ObjectSelectorFilterModel[];
		taxonomies: ObjectSelectorFilterModel[];
	};
	hasMore: boolean;
	activeLanguage: string;
	selected: ObjectSelectorItemModel | null;
}
