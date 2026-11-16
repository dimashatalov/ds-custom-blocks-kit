import { templateConfig } from '../models/editor-wp-model';
import type { PageBlockTemplateModel, PageBlockTemplatePayloadModel, TemplateImageModel } from '../models/page-block-form-model';
import type {
	StoredTemplateModel,
	TemplateCategoryModel,
	TemplateLibraryModel,
	TemplateLibraryResponseModel,
} from '../models/template-library-model';
import { AdminApiService } from './admin-api-service';

export class TemplateLibraryService
{
	private readonly api = new AdminApiService();
	private library: TemplateLibraryModel = { categories: [], templates: [] };
	private loadRequest: Promise<TemplateLibraryModel> | null = null;

	get canManage(): boolean
	{
		return this.api.canManage;
	}

	getSnapshot(): TemplateLibraryModel
	{
		return {
			categories: [ ...this.library.categories ],
			templates: [ ...this.library.templates ],
		};
	}

	load(): Promise<TemplateLibraryModel>
	{
		if ( this.loadRequest ) {
			return this.loadRequest;
		}

		this.loadRequest = this.api.request<TemplateLibraryResponseModel>( templateConfig.actions.load )
			.then( ( response ) => {
				this.library = {
					categories: response.categories,
					templates: response.templates.map( ( template ) => this.mapTemplate( template ) ),
				};

				return this.getSnapshot();
			} )
			.catch( ( error ) => {
				this.loadRequest = null;
				throw error;
			} );

		return this.loadRequest;
	}

	saveTemplate(
		name: string,
		slug: string,
		categoryId: number,
		payload: PageBlockTemplatePayloadModel
	): Promise<PageBlockTemplateModel>
	{
		return this.api.request<StoredTemplateModel>( templateConfig.actions.save, {
			name,
			slug,
			categoryId,
			payload: JSON.stringify( payload ),
		} ).then( ( stored ) => {
			const template = this.mapTemplate( stored );
			this.library.templates = [ ...this.library.templates, template ]
				.sort( ( first, second ) => `${ first.categoryName } ${ first.label }`
					.localeCompare( `${ second.categoryName } ${ second.label }` ) );

			return template;
		} );
	}

	updateTemplate(
		templateId: string,
		name: string,
		slug: string,
		categoryId: number,
		status: 'active' | 'disabled',
		payload: PageBlockTemplatePayloadModel
	): Promise<PageBlockTemplateModel>
	{
		return this.api.request<StoredTemplateModel>( templateConfig.actions.update, {
			templateId,
			name,
			slug,
			categoryId,
			status,
			payload: JSON.stringify( payload ),
		} ).then( ( stored ) => {
			const template = this.mapTemplate( stored );
			this.library.templates = this.library.templates
				.map( ( item ) => item.id === template.id ? template : item )
				.sort( ( first, second ) => `${ first.categoryName } ${ first.label }`
					.localeCompare( `${ second.categoryName } ${ second.label }` ) );

			return template;
		} );
	}

	deleteTemplate( templateId: string ): Promise<string>
	{
		return this.api.request<{ id: number | string }>( templateConfig.actions.delete, { templateId } )
			.then( ( response ) => {
				const deletedId = String( response.id );
				this.library.templates = this.library.templates.filter( ( template ) => template.id !== deletedId );

				return deletedId;
			} );
	}

	uploadTemplateImage( file: File ): Promise<TemplateImageModel>
	{
		return this.api.uploadFile<TemplateImageModel>( templateConfig.actions.uploadTemplateImage, file );
	}

	createCategory( name: string ): Promise<TemplateCategoryModel>
	{
		return this.api.request<TemplateCategoryModel>( templateConfig.actions.createCategory, { name } )
			.then( ( category ) => {
				this.library.categories = [ ...this.library.categories, category ]
					.sort( ( first, second ) => first.name.localeCompare( second.name ) );

				return category;
			} );
	}

	renameCategory( categoryId: number, name: string ): Promise<TemplateCategoryModel>
	{
		return this.api.request<TemplateCategoryModel>( templateConfig.actions.renameCategory, { categoryId, name } )
			.then( ( category ) => {
				this.library.categories = this.library.categories
					.map( ( item ) => item.id === category.id ? category : item )
					.sort( ( first, second ) => first.name.localeCompare( second.name ) );
				this.library.templates = this.library.templates.map( ( template ) => template.categoryId === category.id
					? { ...template, categoryName: category.name }
					: template );

				return category;
			} );
	}

	deleteCategory( categoryId: number ): Promise<number>
	{
		return this.api.request<{ id: number }>( templateConfig.actions.deleteCategory, { categoryId } )
			.then( ( response ) => {
				this.library.categories = this.library.categories.filter( ( category ) => category.id !== response.id );

				return response.id;
			} );
	}

	private mapTemplate( stored: StoredTemplateModel ): PageBlockTemplateModel
	{
		return {
			id: stored.id,
			label: stored.name,
			categoryId: stored.categoryId,
			categoryName: stored.categoryName,
			slug: stored.slug,
			status: stored.status,
			payload: stored.payload,
		};
	}
}
