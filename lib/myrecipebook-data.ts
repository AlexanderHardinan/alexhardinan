import * as legacy from './myrecipebook-data-firebase';
import { getSupabase } from './supabase';
import { prepareRecipeImage, resolveRecipeImage } from './myrecipebook-storage';
import { useSupabaseRecipeBook as enabled, SUPABASE_OWNER_UID } from './myrecipebook-mode';
export const MY_RECIPE_BOOK_OWNER_UID = enabled ? SUPABASE_OWNER_UID : legacy.MY_RECIPE_BOOK_OWNER_UID;
type Table = 'raw_materials' | 'recipes' | 'staff_recipes' | 'costing';
type ErrorHandler = (error: Error) => void;
function subscribe<T>(table: Table, uid: string, onData: (items:T[])=>void, onError?: ErrorHandler) {
  let active = true, running = false, pending = false;
  async function refresh() {
    if (!active) return;
    if (running) { pending = true; return; }
    running = true;
    try {
      const items: T[] = [];
      for (let offset = 0; ; offset += 200) {
        const { data, error } = await getSupabase().from(table).select('id,data').eq('owner_id',uid).order('id').range(offset,offset+199);
        if (error) throw error;
        if (!active) return;
        items.push(...(data ?? []).map(row => row.data as T));
        if (!data || data.length < 200) break;
      }
      const resolved = table === 'recipes' || table === 'staff_recipes' ? await Promise.all(items.map(resolveRecipeImage)) : items;
      if (active) onData(resolved);
    } catch (e) { if (active) onError?.(new Error(e instanceof Error ? e.message : String((e as {message?:string})?.message ?? e))); }
    finally { running = false; if (pending && active) { pending = false; void refresh(); } }
  }
  const channel = getSupabase().channel(`mrb-${table}-${uid}-${Math.random()}`).on('postgres_changes', {event:'*',schema:'myrecipebook',table}, () => void refresh()).subscribe(status => { if (status === 'SUBSCRIBED') void refresh(); });
  void refresh();
  // Reconcile missed events, including deletes and reconnects.
  const timer = setInterval(() => void refresh(), 30000);
  return () => { active = false; clearInterval(timer); void getSupabase().removeChannel(channel); };
}
export function subscribeRawMaterials<T>(uid:string, cb:(items:T[])=>void, err?:ErrorHandler) { return enabled ? subscribe('raw_materials',uid,cb,err) : legacy.subscribeRawMaterials(uid,cb,err); }
export function subscribeRecipes<T>(uid:string, cb:(items:T[])=>void, err?:ErrorHandler) { return enabled ? subscribe('recipes',uid,cb,err) : legacy.subscribeRecipes(uid,cb,err); }
export function subscribeStaffRecipes<T>(uid:string, cb:(items:T[])=>void, err?:ErrorHandler) { return enabled ? subscribe('staff_recipes',uid,cb,err) : legacy.subscribeStaffRecipes(uid,cb,err); }
export function subscribeCostingRecords<T>(uid:string, cb:(items:T[])=>void, err?:ErrorHandler) { return enabled ? subscribe('costing',uid,cb,err) : legacy.subscribeCostingRecords(uid,cb,err); }
async function save(table:Table,uid:string,id:string,value:object) {
  if (!id || !uid) throw new Error('Owner and record ID required');
  const {error} = await getSupabase().from(table).upsert({owner_id:uid,id,data:JSON.parse(JSON.stringify({...value,ownerUid:uid}))},{onConflict:'owner_id,id'});
  if(error) throw new Error(error.message);
}
async function remove(table:Table,uid:string,id:string) {
  if (!id) return;
  const {error} = await getSupabase().from(table).delete().eq('owner_id',uid).eq('id',id);
  if(error) throw new Error(error.message);
}
export async function saveRawMaterial<T extends {id:string}>(uid:string,value:T) { if(!enabled) return legacy.saveRawMaterial(uid,value); await save('raw_materials',uid,value.id,value); }
export async function deleteRawMaterial(uid:string,id:string) { if(!enabled) return legacy.deleteRawMaterial(uid,id); await remove('raw_materials',uid,id); }
export async function saveRecipe<T extends {id:string;imageDataUrl?:string}>(uid:string,value:T,expectedUpdatedAt?:number):Promise<T> {
  if(!enabled) return legacy.saveRecipe(uid,value,expectedUpdatedAt);
  const stored = await prepareRecipeImage(uid,value);
  if (expectedUpdatedAt === undefined) {
    await save('recipes', uid, value.id, stored);
  } else {
    const update = getSupabase().from('recipes')
      .update({ data: { ...stored, ownerUid: uid } })
      .eq('owner_id', uid)
      .eq('id', value.id);
    const { data, error } = await (expectedUpdatedAt === 0
      ? update.or('data->>updatedAt.is.null,data->>updatedAt.eq.0')
      : update.eq('data->>updatedAt', String(expectedUpdatedAt)))
      .select('id').maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new Error('The recipe changed while the command was running. Run the command again.');
  }
  return resolveRecipeImage(stored);
}
export async function deleteRecipe(uid:string,id:string) { if(!enabled) return legacy.deleteRecipe(uid,id); await remove('recipes',uid,id); }
export async function saveCostingRecord<T extends {recipeId:string}>(uid:string,value:T) { if(!enabled) return legacy.saveCostingRecord(uid,value); await save('costing',uid,value.recipeId,value); }
export async function deleteCostingRecord(uid:string,id:string) { if(!enabled) return legacy.deleteCostingRecord(uid,id); await remove('costing',uid,id); }
export async function syncStaffRecipesFromOwner(uid:string) {
  if(!enabled) return legacy.syncStaffRecipesFromOwner(uid);
  // Phase 07A trigger maintains the projection atomically; no client writes.
  const {count,error} = await getSupabase().from('recipes').select('id',{count:'exact',head:true}).eq('owner_id',uid);
  if(error) throw new Error(error.message);
  return {totalRecipes:count ?? 0,changedRecords:0};
}
