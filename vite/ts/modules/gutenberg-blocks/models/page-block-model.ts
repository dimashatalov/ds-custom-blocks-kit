import type { PageBlockTemplatePayloadModel } from './page-block-form-model';

export interface PageBlockAttributes {
	blockId?: string;
	templateId?: string;
	templateSlug?: string;
	templateName?: string;
	payload?: PageBlockTemplatePayloadModel;
	align?: string;
}

export interface PageBlockEditProps {
	attributes: PageBlockAttributes;
	setAttributes: ( attributes: PageBlockAttributes ) => void;
}
