export interface VisualEditorModel
{
	label?: string;
	value: string;
	onChange: ( value: string ) => void;
}
