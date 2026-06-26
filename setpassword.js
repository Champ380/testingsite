import { supabase } from "./supabase.js";

function togglePassword(inputId, iconId) {
    const input = document.getElementById(inputId);
    const icon = document.getElementById(iconId);

    if (input.type === "password") {
        input.type = "text";
        icon.innerText = "visibility_off";
    } else {
        input.type = "password";
        icon.innerText = "visibility";
    }
}

window.togglePassword = togglePassword;

// Check session from invite link
const {
    data: { session }
} = await supabase.auth.getSession();

console.log("SESSION:", session);

const form = document.getElementById("passwordForm");

if (!form) {
    console.error("passwordForm not found");
} else {

    form.addEventListener("submit", async (e) => {

        e.preventDefault();

        const password =
            document.getElementById("password").value;

        const { data, error } =
            await supabase.auth.updateUser({
                password
            });

        console.log("DATA:", data);
        console.log("ERROR:", error);

        if (error) {
            alert(error.message);
            return;
        }

        alert("Password set successfully!");

        window.location.href = "/login.html";
    });

}

console.log("URL:", window.location.href);
console.log("hash:", window.location.hash);
console.log("search:", window.location.search);

supabase.auth.onAuthStateChange((event, session) => {
    console.log("AUTH EVENT:", event, session);
});