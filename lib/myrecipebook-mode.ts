// Explicit local opt-in; production remains on Firebase until cutover.
export const useSupabaseRecipeBook = process.env.NEXT_PUBLIC_MYRECIPEBOOK_BACKEND === 'supabase';
export const SUPABASE_OWNER_UID = 'ef0466f4-d137-4da4-8d33-b320cf68267a';
export const FIREBASE_OWNER_UID = 'eyAjJmcGFqdWSjpqbdHUGt6ftey1';
