import { supabase } from "./supabase.js";

supabase.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_IN") {
        console.log("User logged in");
    }

    if (event === "SIGNED_OUT") {
        console.log("User logged out");
    }
});