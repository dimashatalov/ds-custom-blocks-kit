import type { RepeaterFieldModel, RepeaterRowModel } from '../models/forms/repeaters-form-model';
import { FormFieldService } from './form-field-service';

export class RepeaterRowService
{
	private readonly fieldService = new FormFieldService();

	createRow( fields: RepeaterFieldModel[] ): RepeaterRowModel
	{
		return {
			id: crypto.randomUUID(),
			values: Object.fromEntries(
				fields.map( ( field ) => [ field.id, this.fieldService.defaultValue( field.type ) ] )
			),
		};
	}

	reconcileRows(
		previousFields: RepeaterFieldModel[],
		nextFields: RepeaterFieldModel[],
		rows: RepeaterRowModel[]
	): RepeaterRowModel[]
	{
		const previousById = new Map( previousFields.map( ( field ) => [ field.id, field ] ) );

		return rows.map( ( row ) => ( {
			...row,
			values: Object.fromEntries( nextFields.map( ( field ) => {
				const previousField = previousById.get( field.id );
				const previousValue = row.values?.[ field.id ];
				const keepRepeater = previousField?.type === 'repeater'
					&& field.type === 'repeater'
					&& Array.isArray( previousValue );
				const keepText = previousField
					&& this.fieldService.isTextType( previousField.type )
					&& this.fieldService.isTextType( field.type )
					&& typeof previousValue === 'string';
				const keepMedia = previousField?.type === field.type
					&& this.fieldService.isMediaType( field.type )
					&& typeof previousValue === 'object';
				const keepObject = previousField?.type === field.type
					&& this.fieldService.isObjectType( field.type )
					&& previousValue !== null
					&& typeof previousValue === 'object'
					&& ! Array.isArray( previousValue );
				const nextValue = keepRepeater
					? this.reconcileRows( previousField.fields ?? [], field.fields ?? [], previousValue )
					: previousValue;

				return [
					field.id,
					keepRepeater || keepText || keepMedia || keepObject
						? nextValue
						: this.fieldService.defaultValue( field.type ),
				];
			} ) ),
		} ) );
	}
}
