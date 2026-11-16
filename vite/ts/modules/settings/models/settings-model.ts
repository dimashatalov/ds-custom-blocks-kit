import type { PageBlockTemplatePayloadModel, TemplateImageModel } from '../../gutenberg-blocks/models/page-block-form-model';

export interface SettingsConfigModel
{
	ajaxUrl: string;
	nonce: string;
	actions: {
		templateRows: string;
		categoryRows: string;
		categories: string;
		getTemplate: string;
		updateTemplate: string;
		setStatus: string;
		deleteTemplate: string;
		createCategory: string;
		renameCategory: string;
		deleteCategory: string;
		uploadImage: string;
		saveCssSettings: string;
	};
	cssInlineEnabled: boolean;
	labels: {
		error: string;
		confirmDeleteTemplate: string;
		confirmDeleteCategory: string;
		templateSaved: string;
		templateDeleted: string;
		templateStatusChanged: string;
		categorySaved: string;
		categoryDeleted: string;
		cssSettingsSaved: string;
		templateEmpty: string;
		categoryEmpty: string;
		allCategories: string;
		templateName: string;
		templateSlug: string;
		categoryName: string;
		status: string;
		updated: string;
		actions: string;
		templates: string;
		createCategoryTitle: string;
		renameCategoryTitle: string;
	};
}

export interface SettingsCategoryModel
{
	id: number;
	name: string;
}

export interface SettingsTemplateModel
{
	id: string;
	categoryId: number;
	categoryName: string;
	name: string;
	slug: string;
	status: 'active' | 'disabled';
	payload: PageBlockTemplatePayloadModel;
}

export interface SimpleTablesInstanceModel
{
	getAjaxVars: () => Record<string, string | number>;
	set_ajax_vars: ( variables: Record<string, string | number> ) => void;
	update: () => Promise<unknown>;
}

export interface SimpleTablesOptionsModel
{
	target: Element;
	ajax_url: string;
	ajax_vars: Record<string, string | number>;
	items_per_page: number;
	cols: Array<{ title: string; display: string }>;
	empty_message: string;
}

export type SimpleTablesConstructor = new ( options: SimpleTablesOptionsModel ) => SimpleTablesInstanceModel;

declare global
{
	interface Window
	{
		dsCustomBlocksKitSettingsConfig: SettingsConfigModel;
		SimpleTables?: SimpleTablesConstructor | { default: SimpleTablesConstructor };
	}
}
