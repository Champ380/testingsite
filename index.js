import { supabase } from "./supabase.js";

const loginBtn = document.getElementById("loginBtn");

console.log("LOGIN SCRIPT LOADED");

// LOGIN HANDLER
loginBtn.addEventListener("click", async () => {

    console.log("LOGIN CLICKED");

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    console.log("EMAIL INPUT:", email);

    if (!email || !password) {
        alert("Please fill in all fields");
        return;
    }

    // LOGIN
    const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password
    });

    if (error) {
        console.log("LOGIN ERROR:", error);
        alert(error.message);
        return;
    }

    const user = data.user;



    console.log("LOGIN SUCCESS:", user);

    // GET PROFILE
    const { data: profile, error: profileError } = await supabase
        .from("users")
        .select("*")
        .eq("id", user.id)
        .maybeSingle()

    if (profileError) {
        console.log("PROFILE ERROR:", profileError);
        alert("User profile not found in users table");
        return;
    }

    console.log("PROFILE:", profile);

    
if (!profile) {
    alert("No profile found. Please contact support.");
    await supabase.auth.signOut();
    return;
}

if (profile.status === "pending") {
    alert("Your account is still pending approval.");
    await supabase.auth.signOut();
    return;
}

if (profile.status === "rejected") {
    alert("Your account has been rejected.");
    await supabase.auth.signOut();
    return;
}

if (profile.status !== "approved") {
    alert("Invalid account status.");
    await supabase.auth.signOut();
    return;
}

    // ✅ REDIRECT INSIDE HERE
    if (profile.role === "admin") {
        window.location.href = "dashboardofficial.html";
    } else {
        window.location.href = "dashboarduser.html";
    }
});

regisBtn.addEventListener("click", async () => {

    console.log("REGISTER CLICKED");

    window.location.href = "register.html";





});


/* AUTO LOGIN CHECK (FIXED - SAFE VERSION)
window.addEventListener("load", async () => {

    console.log("CHECKING SESSION...");

    const { data: sessionData } = await supabase.auth.getSession();
    const session = sessionData.session;

    if (!session) return;

    const { data: profile } = await supabase
        .from("users")
        .select("*")
        .eq("id", session.user.id)
        .maybeSingle();

    console.log("AUTO LOGIN PROFILE:", profile);

    if (!profile) return;

    if (profile.role === "admin") {
        window.location.href = "dashboardofficial.html";
    } else {
        window.location.href = "test.html";
    }
});
*/