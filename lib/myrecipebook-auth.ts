import { auth as firebaseAuth } from './firebase';
import { onAuthStateChanged as firebaseListen, signOut as firebaseSignOut, signInWithPopup as firebasePopup, GoogleAuthProvider } from 'firebase/auth';
import { supabase } from './supabase';
import { useSupabaseRecipeBook, SUPABASE_OWNER_UID } from './myrecipebook-mode';
export { GoogleAuthProvider };
export type User = { uid: string; email: string | null; displayName: string | null };
let current: User | null = null;
export const auth = { get currentUser(): User | null { return useSupabaseRecipeBook ? current : firebaseAuth.currentUser; } };
export function onAuthStateChanged(_auth: typeof auth, callback: (user: User | null) => void) {
  if (!useSupabaseRecipeBook) return firebaseListen(firebaseAuth, callback);
  let active = true, version = 0;
  const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
    const seq = ++version;
    if (!session) { current = null; callback(null); return; }
    // Defer database requests outside the auth callback lock.
    setTimeout(async () => {
      if (!active || seq !== version) return;
      const u = session.user;
      try {
        const result = u.id === SUPABASE_OWNER_UID
          ? await supabase.from('profiles').select('user_id').eq('user_id', u.id).maybeSingle()
          : await supabase.from('staff_access').select('staff_id').eq('owner_id', SUPABASE_OWNER_UID).eq('staff_id', u.id).maybeSingle();
        if (!active || seq !== version) return;
        current = !result.error && result.data ? { uid: u.id, email: u.email ?? null, displayName: u.user_metadata?.full_name ?? null } : null;
        callback(current);
      } catch { if (active && seq === version) { current = null; callback(null); } }
    }, 0);
  });
  return () => { active = false; subscription.unsubscribe(); };
}
export async function signInWithPopup(_auth: typeof auth, provider: GoogleAuthProvider) {
  if (!useSupabaseRecipeBook) { await firebasePopup(firebaseAuth, provider); return; }
  const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/myrecipebook`, queryParams: { prompt: 'select_account' } } });
  if (error) throw error;
}
export async function signOut(_auth: typeof auth) {
  if (!useSupabaseRecipeBook) { await firebaseSignOut(firebaseAuth); return; }
  const { error } = await supabase.auth.signOut(); if (error) throw error;
}
