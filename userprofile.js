import { supabase } from "./supabase.js";

const changePhotoBtn = document.getElementById("changePhotoBtn");
const profilePictureInput = document.getElementById("profilePictureInput");
const profileImage = document.getElementById("profileImage");

// Open file picker
changePhotoBtn.addEventListener("click", () => {
    profilePictureInput.click();
});

// Upload image
profilePictureInput.addEventListener("change", async (e) => {
    const file = e.target.files[0];

    if (!file) return;

    try {
        const {
            data: { user },
            error: userError
        } = await supabase.auth.getUser();

        if (userError || !user) {
            alert("You must be logged in.");
            return;
        }

        const fileExt = file.name.split(".").pop();

        // Use user id so each upload replaces previous photo
        const filePath = `${user.id}/profile.${fileExt}`;

        // Upload with upsert=true
        const { error: uploadError } = await supabase.storage
            .from("profile-pictures")
            .upload(filePath, file, {
                upsert: true
            });

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
            .from("profile-pictures")
            .getPublicUrl(filePath);

        const imageUrl =
            publicUrlData.publicUrl + "?t=" + Date.now();

        // Update users table
        const { error: updateError } = await supabase
    .from("users")
    .update({
        profile_picture: imageUrl
    })
    .eq("id", user.id);

        if (updateError) throw updateError;

        // Replace current image immediately
        profileImage.src = imageUrl;

        alert("Profile picture updated successfully!");

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
});

const {
    data: { user }
} = await supabase.auth.getUser();

const { data, error } = await supabase
    .from("users")
    .select("profile_picture")
    .eq("id", user.id) // adjust to your actual key
    .single();

if (!error && data?.profile_picture) {
    profileImage.src = data.profile_picture;
}