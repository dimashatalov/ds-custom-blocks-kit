import type { RepeaterItemModel } from '../repeater-model';

export interface ButtonFormModel extends RepeaterItemModel
{
	template: string;
	label: string;
	url: string;
}

export interface ButtonsFormModel
{
	buttons: ButtonFormModel[];
}
