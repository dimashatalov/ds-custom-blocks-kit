import { templateConfig } from '../models/editor-wp-model';
import type { ObjectReferenceModel, ObjectSelectorResponseModel } from '../models/object-selector-model';
import { AdminApiService } from './admin-api-service';

export class ObjectSelectorApiService
{
	private readonly api = new AdminApiService();

	search(
		search: string,
		filter: string,
		page: number,
		selected: ObjectReferenceModel | null
	): Promise<ObjectSelectorResponseModel>
	{
		return this.api.request<ObjectSelectorResponseModel>( templateConfig.actions.searchObjects, {
			search,
			filter,
			page,
			selectedId: selected?.id ?? 0,
			selectedType: selected?.type ?? '',
		} );
	}
}
