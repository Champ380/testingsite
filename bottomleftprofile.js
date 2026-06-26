import { supabase } from "./supabase.js";

// ------------------------------------------ //

const menuBtn = document.getElementById("profile_menu_btn");
const dropdown = document.getElementById("profile_dropdown");

if (menuBtn && dropdown) {

    menuBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        dropdown.classList.toggle("hidden");
    });

    document.addEventListener("click", () => {
        dropdown.classList.add("hidden");
    });

}

// ELEMENTS
const userName =
    document.getElementById("user_name");

const userRole =
    document.getElementById("user_role");

const userInitial =
    document.getElementById("user_initial");

const userAvatar =
    document.getElementById("user_avatar");

const logoutBtn =
    document.getElementById("logout_btn");

// LOAD USER
async function loadUser() {

    const {
        data: { user },
        error
    } = await supabase.auth.getUser();

    if (error || !user) {

        window.location.href = "login.html";
        return;
    }

    // FETCH USER PROFILE
    const { data, error: profileError } =
        await supabase
            .from("users")
            .select("*")
            .eq("id", user.id)
            .single();

    if (profileError) {

        console.error(profileError);
        return;
    }

    // FULL NAME
    const fullName =
        `${data.first_name} ${data.last_name}`;

    userName.textContent = fullName;

    // ROLE
    userRole.textContent = data.role;

    // INITIAL
    userInitial.textContent =
        data.first_name.charAt(0).toUpperCase();

    // AVATAR
    if (data.avatar_url) {

        userAvatar.src = data.avatar_url;

        userAvatar.classList.remove("hidden");

        userInitial.classList.add("hidden");
    }
}

// LOGOUT
logoutBtn.addEventListener("click", async () => {

    await supabase.auth.signOut();

    window.location.href = "login.html";
});

// RUN
loadUser();

// ------------------------------------------ //