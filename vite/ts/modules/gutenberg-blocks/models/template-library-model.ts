import type { PageBlockTemplateModel, PageBlockTemplatePayloadModel } from './page-block-form-model';

export interface TemplateCategoryModel
{
	id: number;
	name: string;
}

export interface StoredTemplateModel
{
	id: string;
	categoryId: number;
	categoryName: string;
	name: string;
	slug: string;
	status: 'active' | 'disabled';
	payload: PageBlockTemplatePayloadModel;
}

export interface TemplateLibraryResponseModel
{
	categories: TemplateCategoryModel[];
	templates: StoredTemplateModel[];
}

export interface TemplateLibraryModel
{
	categories: TemplateCategoryModel[];
	templates: PageBlockTemplateModel[];
}
