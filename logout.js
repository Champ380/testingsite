import { supabase } from "./supabase.js";

export async function logout() {
    await supabase.auth.signOut();
    window.location.href = "index.html";
}