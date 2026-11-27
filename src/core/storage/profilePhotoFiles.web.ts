// Web photos use local data URLs; no native file system is bundled for web/SSR.
export async function copyProfilePhotoToStorage(uri: string): Promise<string> { return uri; }
export async function removeProfilePhotoFile(_uri: string): Promise<void> { }
