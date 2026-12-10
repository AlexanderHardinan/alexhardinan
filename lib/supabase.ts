import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL!;

const supabasePublishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

const createRecipeBookClient = () => createClient(
  supabaseUrl,
  supabasePublishableKey,
  {
    db: {
      schema: "myrecipebook",
    },
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

let client: ReturnType<typeof createRecipeBookClient> | undefined;

export function getSupabase() {
  return client ??= createRecipeBookClient();
}
