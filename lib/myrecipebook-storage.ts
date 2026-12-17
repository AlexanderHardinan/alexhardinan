import { getSupabase } from './supabase';
const bucket = 'recipe-images';
const prefix = 'mrb-storage:';
const signedPaths = new Map<string, string>();
export async function resolveRecipeImage<T>(value: T): Promise<T> {
  const record = value as T & { imageDataUrl?: string };
  const ref = record.imageDataUrl;
  if (!ref?.startsWith(prefix)) return value;
  const path = ref.slice(prefix.length);
  const { data, error } = await getSupabase().storage.from(bucket).createSignedUrl(path, 3600);
  if (error || !data) throw new Error(error?.message || 'Unable to load recipe image');
  signedPaths.set(data.signedUrl, path);
  if (signedPaths.size > 20000) signedPaths.delete(signedPaths.keys().next().value!);
  return { ...record, imageDataUrl: data.signedUrl };
}
export async function prepareRecipeImage<T extends {id:string;imageDataUrl?:string}>(uid:string, value:T): Promise<T> {
  const image = value.imageDataUrl?.trim() || '';
  const knownPath = signedPaths.get(image);
  if (knownPath) {
    if (!knownPath.startsWith(`${uid}/${encodeURIComponent(value.id)}/`)) throw new Error('Image belongs to another recipe');
    return {...value, imageDataUrl: prefix + knownPath};
  }
  if (!image.startsWith('data:')) return value;
  const match = /^data:(image\/(?:jpeg|png|webp|avif));base64,([A-Za-z0-9+/=]+)$/.exec(image);
  if (!match) throw new Error('Unsupported recipe image format');
  const bytes = Uint8Array.from(atob(match[2]), c => c.charCodeAt(0));
  if (bytes.length > 10 * 1024 * 1024) throw new Error('Recipe image exceeds 10 MB');
  const extension = match[1].split('/')[1];
  const path = `${uid}/${encodeURIComponent(value.id)}/${crypto.randomUUID()}.${extension}`;
  const {error} = await getSupabase().storage.from(bucket).upload(path, bytes, {contentType:match[1], upsert:false});
  if (error) throw new Error(error.message);
  return {...value, imageDataUrl:prefix + path};
}
