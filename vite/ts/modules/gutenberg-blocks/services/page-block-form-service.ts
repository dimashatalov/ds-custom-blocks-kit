import type { ButtonFormModel } from '../models/forms/buttons-form-model';
import type { FormFieldValue } from '../models/forms/form-field-model';
import type { MediaItemModel } from '../models/forms/media-form-model';
import type { CustomFieldModel, CustomFieldsFormModel } from '../models/forms/custom-fields-form-model';
import type { CustomRepeaterModel, RepeaterFieldModel, RepeaterRowModel } from '../models/forms/repeaters-form-model';
import type {
	PageBlockChildFieldDefinitionModel,
	PageBlockFieldDefinitionModel,
	PageBlockFormModel,
	PageBlockFormTabModel,
	PageBlockTemplateModel,
	PageBlockTemplatePayloadModel,
	TemplateImageModel,
} from '../models/page-block-form-model';
import { FormFieldService } from './form-field-service';
import { RepeaterRowService } from './repeater-row-service';

interface FieldIdMapping
{
	oldId: string;
	newId: string;
	type: RepeaterFieldModel['type'];
	fields: FieldIdMapping[];
}

export class PageBlockFormService
{
	private readonly rowService = new RepeaterRowService();
	private readonly fieldService = new FormFieldService();
	private readonly tabs: PageBlockFormTabModel[] = [
		{ id: 'content', label: 'Content', visible: true, enabled: true },
		{ id: 'customFields', label: 'Custom Fields', visible: true, enabled: true },
		{ id: 'repeaters', label: 'Repeaters/Lists', visible: true, enabled: true },
		{ id: 'buttons', label: 'Buttons', visible: true, enabled: true },
		{ id: 'media', label: 'Media', visible: true, enabled: true },
		{ id: 'customisations', label: 'Customisation', visible: true, enabled: true },
		{ id: 'settings', label: 'Settings', visible: true, enabled: true },
	];

	getDefaultTemplate(): PageBlockTemplateModel
	{
		const form = this.createForm( '' );

		return {
			id: 'default',
			label: 'Default',
			categoryId: null,
			categoryName: '',
			slug: 'default',
			status: 'active',
			payload: this.createPayload( this.tabs, form ),
		};
	}

	createForm( blockId: string ): PageBlockFormModel
	{
		return {
			content: { content: '' },
			repeaters: { repeaters: [] },
			customFields: { fields: [], values: {} },
			buttons: { buttons: [] },
			media: { image: null, file: null },
			customisations: {
				backgroundColor: '',
				textColor: '',
				customClassName: '',
				customCss: '',
				customJs: '',
			},
			settings: { blockId },
		};
	}

	createEmptyForm( form: PageBlockFormModel ): PageBlockFormModel
	{
		return {
			content: { content: '' },
			repeaters: {
				repeaters: form.repeaters.repeaters.map( ( repeater ) => ( { ...repeater, rows: [] } ) ),
		},
			customFields: {
				fields: form.customFields.fields,
				values: Object.fromEntries( form.customFields.fields.map( ( field ) => [
					field.id,
					this.fieldService.defaultValue( field.type ) as FormFieldValue,
				] ) ),
			},
			buttons: { buttons: [] },
			media: { image: null, file: null },
			customisations: {
				backgroundColor: '',
				textColor: '',
				customClassName: '',
				customCss: '',
				customJs: '',
			},
			settings: form.settings,
		};
	}

	normalizePayload( payload: PageBlockTemplatePayloadModel ): PageBlockTemplatePayloadModel
	{
		const savedTabs = new Map( payload.definition.tabs.map( ( tab ) => [ tab.id, tab ] ) );

		return {
			...payload,
			definition: {
				...payload.definition,
				tabs: this.tabs.map( ( tab ) => {
					const saved = savedTabs.get( tab.id );

					return saved
						? { ...tab, visible: saved.visible, enabled: saved.enabled }
						: tab;
				} ),
			},
		};
	}

	createPayload(
		tabs: PageBlockFormTabModel[],
		form: PageBlockFormModel,
		templateImage: TemplateImageModel | null = null
	): PageBlockTemplatePayloadModel
	{
		const usedIds = new Set( [
			'content',
			'buttons',
			'image',
			'file',
			'backgroundColor',
			'textColor',
			'customClassName',
			'customCss',
			'customJs',
			'blockId',
		] );
		const customRepeaters = form.repeaters.repeaters.map( ( repeater ) => {
			const id = this.uniqueFieldSlug( repeater.name, usedIds );
			const normalized = this.normalizeRepeaterFields( repeater.fields );

			return {
				...repeater,
				id,
				fields: normalized.fields,
				rows: this.normalizeRepeaterRows( repeater.rows, normalized.migrations ),
			};
		} );
		const customFields = form.customFields.fields.map( ( field ) => ( {
			...field,
			id: this.uniqueFieldSlug( field.name, usedIds ),
		} ) );
		const customRepeaterDefinitions = customRepeaters.map<PageBlockFieldDefinitionModel>( ( repeater ) => ( {
			id: repeater.id,
			tabId: 'repeaters',
			label: repeater.name,
			type: 'repeater',
			fields: repeater.fields.map( ( field ) => this.fieldToDefinition( field ) ),
		} ) );
		const customFieldDefinitions = customFields.map<PageBlockFieldDefinitionModel>( ( field ) => ( {
			id: field.id,
			tabId: 'customFields',
			label: field.name,
			type: field.type,
			displayInContentTab: field.displayInContentTab,
			contentPosition: field.contentPosition,
		} ) );
		const customFieldValues = Object.fromEntries( customFields.map( ( field, index ) => {
			const source = form.customFields.fields[index];

			return [
				field.id,
				Object.hasOwn( form.customFields.values, source.id )
					? form.customFields.values[source.id]
					: this.fieldService.defaultValue( field.type ) as FormFieldValue,
			];
		} ) );

		const fields: Record<string, unknown> = {
			content: form.content.content,
			buttons: form.buttons.buttons,
			...customFieldValues,
			image: form.media.image,
			file: form.media.file,
			backgroundColor: form.customisations.backgroundColor,
			textColor: form.customisations.textColor,
			customClassName: form.customisations.customClassName,
			customCss: form.customisations.customCss,
			customJs: form.customisations.customJs,
		};

		customRepeaters.forEach( ( repeater ) => {
			fields[ repeater.id ] = repeater.rows;
		} );

		return {
			schemaVersion: 1,
			templateImage,
			definition: {
				tabs: this.normalizeTabs( tabs ),
				fields: [ ...this.standardFieldDefinitions(), ...customRepeaterDefinitions, ...customFieldDefinitions ],
			},
			values: { fields },
		};
	}

	createFormFromTemplate( template: PageBlockTemplateModel, blockId: string ): PageBlockFormModel
	{
		return this.createFormFromPayload( template.payload, blockId );
	}

	isPayload( value: unknown ): value is PageBlockTemplatePayloadModel
	{
		if ( ! value || typeof value !== 'object' ) {
			return false;
		}

		const payload = value as Partial<PageBlockTemplatePayloadModel>;
		const fields = payload.values?.fields;

		return payload.schemaVersion === 1
			&& Array.isArray( payload.definition?.tabs )
			&& Array.isArray( payload.definition?.fields )
			&& Boolean( fields )
			&& typeof fields === 'object'
			&& ! Array.isArray( fields );
	}

	createFormFromPayload( sourcePayload: PageBlockTemplatePayloadModel, blockId: string ): PageBlockFormModel
	{
		const payload = this.normalizePayload( sourcePayload );
		const values = payload.values.fields;
		const customRepeaters = payload.definition.fields
			.filter( ( field ) => field.tabId === 'repeaters' && field.type === 'repeater' )
			.map<CustomRepeaterModel>( ( field ) => ( {
				id: field.id,
				name: field.label,
				fields: ( field.fields ?? [] ).map( ( child ) => this.definitionToField( child ) ),
				rows: this.arrayValue<RepeaterRowModel>( values[ field.id ] ),
			} ) );
		const customFields = payload.definition.fields
			.filter( ( field ) => field.tabId === 'customFields' && field.type !== 'repeater' )
			.map<CustomFieldModel>( ( field ) => ( {
				id: field.id,
				name: field.label,
				type: field.type as CustomFieldModel['type'],
				displayInContentTab: field.displayInContentTab === true,
				contentPosition: field.contentPosition === 'below' ? 'below' : 'above',
			} ) );

		return {
			content: {
				content: this.stringValue( values.content ),
			},
			repeaters: { repeaters: customRepeaters },
			customFields: {
				fields: customFields,
				values: Object.fromEntries( customFields.map( ( field ) => [
					field.id,
					Object.hasOwn( values, field.id )
						? values[ field.id ] as CustomFieldsFormModel['values'][ string ]
						: this.fieldService.defaultValue( field.type ) as CustomFieldsFormModel['values'][ string ],
				] ) ),
			},
			buttons: { buttons: this.arrayValue<ButtonFormModel>( values.buttons ) },
			media: {
				image: this.mediaValue( values.image ),
				file: this.mediaValue( values.file ),
			},
			customisations: {
				backgroundColor: this.stringValue( values.backgroundColor ),
				textColor: this.stringValue( values.textColor ),
				customClassName: this.stringValue( values.customClassName ),
				customCss: this.stringValue( values.customCss ),
				customJs: this.stringValue( values.customJs ),
			},
			settings: { blockId },
		};
	}

	createButton(): ButtonFormModel
	{
		return {
			id: crypto.randomUUID(),
			template: 'primary',
			label: '',
			url: '',
		};
	}

	createRepeater( name: string ): CustomRepeaterModel
	{
		return {
			id: crypto.randomUUID(),
			name,
			fields: [],
			rows: [],
		};
	}

	createRepeaterField(): RepeaterFieldModel
	{
		return {
			id: crypto.randomUUID(),
			name: '',
			type: 'text',
		};
	}

	createCustomField(): CustomFieldModel
	{
		return {
			id: crypto.randomUUID(),
			name: '',
			type: 'text',
			displayInContentTab: false,
			contentPosition: 'above',
		};
	}

	createRepeaterRow( fields: RepeaterFieldModel[] ): RepeaterRowModel
	{
		return this.rowService.createRow( fields );
	}

	private normalizeRepeaterFields(
		fields: RepeaterFieldModel[]
	): { fields: RepeaterFieldModel[]; migrations: FieldIdMapping[] }
	{
		const usedIds = new Set<string>();
		const migrations: FieldIdMapping[] = [];
		const normalized = fields.map( ( field ) => {
			const id = this.uniqueFieldSlug( field.name, usedIds );
			const nested = field.type === 'repeater'
				? this.normalizeRepeaterFields( field.fields ?? [] )
				: { fields: [], migrations: [] };

			migrations.push( {
				oldId: field.id,
				newId: id,
				type: field.type,
				fields: nested.migrations,
			} );

			return {
				...field,
				id,
				...( field.type === 'repeater' ? { fields: nested.fields } : {} ),
			};
		} );

		return { fields: normalized, migrations };
	}

	private normalizeRepeaterRows( rows: RepeaterRowModel[], migrations: FieldIdMapping[] ): RepeaterRowModel[]
	{
		return rows.map( ( row ) => {
			const values = { ...row.values };

			migrations.forEach( ( field ) => {
				delete values[field.oldId];
			} );

			migrations.forEach( ( field ) => {
				if ( ! Object.hasOwn( row.values, field.oldId ) ) {
					return;
				}

				const value = row.values[field.oldId];
				values[field.newId] = field.type === 'repeater' && Array.isArray( value )
					? this.normalizeRepeaterRows( value as RepeaterRowModel[], field.fields )
					: value;
			} );

			return { ...row, values };
		} );
	}

	private uniqueFieldSlug( name: string, usedIds: Set<string> ): string
	{
		const base = name.normalize( 'NFKD' )
			.replace( /[\u0300-\u036f]/g, '' )
			.toLowerCase()
			.replace( /[^a-z0-9]+/g, '-' )
			.replace( /^-+|-+$/g, '' ) || 'field';
		let slug = base;
		let suffix = 2;

		while ( usedIds.has( slug ) ) {
			slug = `${ base }-${ suffix++ }`;
		}

		usedIds.add( slug );

		return slug;
	}

	private fieldToDefinition( field: RepeaterFieldModel ): PageBlockChildFieldDefinitionModel
	{
		return {
			id: field.id,
			label: field.name,
			type: field.type,
			...( field.type === 'repeater'
				? { fields: ( field.fields ?? [] ).map( ( child ) => this.fieldToDefinition( child ) ) }
				: {} ),
		};
	}

	private definitionToField( field: PageBlockChildFieldDefinitionModel ): RepeaterFieldModel
	{
		const type = field.type === 'url' || field.type === 'select' ? 'text' : field.type;

		return {
			id: field.id,
			name: field.label,
			type,
			...( type === 'repeater'
				? { fields: ( field.fields ?? [] ).map( ( child ) => this.definitionToField( child ) ) }
				: {} ),
		};
	}

	private standardFieldDefinitions(): PageBlockFieldDefinitionModel[]
	{
		return [
			{ id: 'content', tabId: 'content', label: 'Content', type: 'visual-editor' },
			{
				id: 'buttons',
				tabId: 'buttons',
				label: 'Buttons',
				type: 'repeater',
				fields: [
					{
						id: 'template',
						label: 'Template',
						type: 'select',
						settings: {
							options: [
								{ value: 'primary', label: 'Primary' },
								{ value: 'secondary', label: 'Secondary' },
								{ value: 'text', label: 'Text link' },
							],
						},
					},
					{ id: 'label', label: 'Label', type: 'text' },
					{ id: 'url', label: 'URL', type: 'url' },
				],
			},
			{ id: 'image', tabId: 'media', label: 'Image', type: 'image' },
			{ id: 'file', tabId: 'media', label: 'File', type: 'file' },
			{ id: 'backgroundColor', tabId: 'customisations', label: 'Background color', type: 'color' },
			{ id: 'textColor', tabId: 'customisations', label: 'Text color', type: 'color' },
			{ id: 'customClassName', tabId: 'customisations', label: 'Custom class name', type: 'text' },
			{
				id: 'customCss',
				tabId: 'customisations',
				label: 'Custom CSS',
				type: 'textarea',
				settings: { rows: 7, code: true },
			},
			{
				id: 'customJs',
				tabId: 'customisations',
				label: 'Custom JS',
				type: 'textarea',
				settings: { rows: 7, code: true },
			},
			{
				id: 'blockId',
				tabId: 'settings',
				label: 'ID',
				type: 'text',
				settings: { templateValue: false },
			},
		];
	}

	private normalizeTabs( tabs: PageBlockFormTabModel[] ): PageBlockFormTabModel[]
	{
		const savedTabs = new Map( tabs.map( ( tab ) => [ tab.id, tab ] ) );

		return this.tabs.map( ( tab ) => {
			const saved = savedTabs.get( tab.id );

			return saved
				? { ...tab, visible: saved.visible, enabled: saved.enabled }
				: tab;
		} );
	}

	private stringValue( value: unknown, fallback = '' ): string
	{
		return typeof value === 'string' ? value : fallback;
	}

	private arrayValue<T>( value: unknown ): T[]
	{
		return Array.isArray( value ) ? value as T[] : [];
	}

	private mediaValue( value: unknown ): MediaItemModel | null
	{
		return value && typeof value === 'object' ? value as MediaItemModel : null;
	}
}
