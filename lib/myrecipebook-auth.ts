import { auth as firebaseAuth } from './firebase';
import { onAuthStateChanged as firebaseListen, signOut as firebaseSignOut, signInWithPopup as firebasePopup, GoogleAuthProvider } from 'firebase/auth';
import { getSupabase } from './supabase';
import { useSupabaseRecipeBook, SUPABASE_OWNER_UID } from './myrecipebook-mode';
export { GoogleAuthProvider };
export type User = { uid: string; email: string | null; displayName: string | null };
let current: User | null = null;
export const auth = { get currentUser(): User | null { return useSupabaseRecipeBook ? current : firebaseAuth.currentUser; } };
type Listener = (user: User | null) => void;
const listeners = new Set<Listener>();
let started = false, ready = false, generation = 0;
let verifiedId: string | null = null;
function publish(user: User | null) {
  if (ready && current?.uid === user?.uid && current?.email === user?.email) return;
  current = user; ready = true;
  listeners.forEach(fn => fn(user));
}
function start() {
  if (started) return;
  started = true;
  getSupabase().auth.onAuthStateChange((event, session) => {
    if (!session) {
      if (event === 'SIGNED_OUT' || event === 'INITIAL_SESSION') {
        ++generation; verifiedId = null; publish(null);
      }
      return;
    }
    const u = session.user;
    if (verifiedId === u.id && current?.uid === u.id) return;
    const seq = ++generation;
    if (current && current.uid !== u.id) { current = null; ready = false; }
    const verify = async (attempt = 0) => {
      if (seq !== generation) return;
      try {
        const result = u.id === SUPABASE_OWNER_UID
          ? await getSupabase().from('profiles').select('user_id').eq('user_id', u.id).maybeSingle()
          : await getSupabase().from('staff_access').select('staff_id').eq('owner_id', SUPABASE_OWNER_UID).eq('staff_id', u.id).maybeSingle();
        if (seq !== generation) return;
        if (result.error) throw result.error;
        if (!result.data) { verifiedId = null; publish(null); return; }
        verifiedId = u.id;
        publish({uid:u.id,email:u.email ?? null,displayName:u.user_metadata?.full_name ?? null});
      } catch {
        if (seq !== generation) return;
        // A network or database error is not a sign-out.
        window.setTimeout(() => void verify(attempt + 1), Math.min(1000 * 2 ** Math.min(attempt, 4), 15000));
      }
    };
    window.setTimeout(() => void verify(), 0);
  });
}
export function onAuthStateChanged(_auth: typeof auth, callback: Listener) {
  if (!useSupabaseRecipeBook) return firebaseListen(firebaseAuth, callback);
  listeners.add(callback);
  if (ready) callback(current);
  start();
  return () => { listeners.delete(callback); };
}
export async function signInWithPopup(_auth: typeof auth, provider: GoogleAuthProvider) {
  if (!useSupabaseRecipeBook) { await firebasePopup(firebaseAuth, provider); return; }
  const { error } = await getSupabase().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/myrecipebook`, queryParams: { prompt: 'select_account' } } });
  if (error) throw error;
}
export async function signOut(_auth: typeof auth) {
  if (!useSupabaseRecipeBook) { await firebaseSignOut(firebaseAuth); return; }
  const { error } = await getSupabase().auth.signOut(); if (error) throw error;
}

export async function getRecipeBookAccessToken() {
  if (!useSupabaseRecipeBook) return firebaseAuth.currentUser?.getIdToken();
  const { data, error } = await getSupabase().auth.getSession();
  if (error) throw error;
  return data.session?.access_token;
}
