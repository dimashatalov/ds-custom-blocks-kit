export interface ReusablePageBlockAttributes
{
	postId?: number;
	postType?: string;
	postTitle?: string;
}

export interface ReusablePageBlockEditProps
{
	attributes: ReusablePageBlockAttributes;
	setAttributes: ( attributes: ReusablePageBlockAttributes ) => void;
}
