export class GutenbergBlocksService
{
	createBlockId(): string
	{
		return crypto.randomUUID();
	}
}
