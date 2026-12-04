/** dossiers/{dossierId}/{documentId}/{uuid}.{ext} in the private bucket. */
export const storagePathFor = (dossierId: string, documentId: string, uuid: string, ext: string) => `dossiers/${dossierId}/${documentId}/${uuid}.${ext}`;
export const formPathFor = (documentTypeId: string, uuid: string, ext: string) => `forms/${documentTypeId}/${uuid}.${ext}`;
export const fileExtension = (name: string) => (name.split('.').pop() ?? 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'bin';
