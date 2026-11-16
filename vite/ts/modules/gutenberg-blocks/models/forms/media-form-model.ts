export interface MediaItemModel
{
	id: number;
	url: string;
	title: string;
}

export interface MediaFormModel
{
	image: MediaItemModel | null;
	file: MediaItemModel | null;
}
