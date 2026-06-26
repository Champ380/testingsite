    import { supabase } from "./supabase.js";

    const registerForm = document.getElementById("registerForm");

    registerForm.addEventListener("submit", async (e) => {

        e.preventDefault();

        console.log("REGISTER BUTTON CLICKED");

        // GET INPUT VALUES
        const firstName = document.getElementById("first_name").value;
        const lastName = document.getElementById("last_name").value;
        const middleInitial = document.getElementById("middle_initial").value;
        const suffix = document.getElementById("suffix").value;

        const dob = document.getElementById("dob").value;
        const gender = document.getElementById("gender").value;

        const street = document.getElementById("street").value;
        const purok = document.getElementById("purok").value;
        const barangay = document.getElementById("barangay").value;

        const contact = document.getElementById("contact").value;

        const email = document.getElementById("email").value;

        const idType = document.getElementById("id_type").value;

    const frontIdFile =
        document.getElementById("id_front").files[0];

    const backIdFile =
        document.getElementById("id_back").files[0];

        // VALIDATION
        if (
            !firstName ||
            !lastName ||
            !dob ||
            !gender ||
            !street ||
            !purok ||
            !barangay ||
            !contact ||
            !email 
        ) {
            alert("Please fill in all required fields.");
            return;
        }

        if (!idType) {
        alert("Please select a valid ID type.");
        return;
    }

    if (!frontIdFile || !backIdFile) {
        alert("Please upload both front and back ID images.");
        return;
    }


        try {

    // =========================================
    // 1.1. UPLOAD FRONT ID
    // =========================================

try {

    const formData = new FormData();

    formData.append("first_name", firstName);
    formData.append("last_name", lastName);
    formData.append("middle_initial", middleInitial);
    formData.append("suffix", suffix);

    formData.append("date_of_birth", dob);
    formData.append("gender", gender);

    formData.append("street", street);
    formData.append("purok", purok);
    formData.append("barangay", barangay);

    formData.append("contact_number", contact);

    formData.append("email", email);

    formData.append("valid_id_type", idType);

    formData.append("front_id", frontIdFile);
    formData.append("back_id", backIdFile);

    const { data, error } =
        await supabase.functions.invoke(
            "register-resident",
            {
                body: formData
            }
        );

    if (error) {

        console.log(error);

        alert(error.message);

        return;
    }

const fullName = [
    firstName,
    middleInitial,
    lastName,
    suffix
]
.filter(Boolean)
.join(" ");


try {
await supabase
    .from("activities")
    .insert({
        activity_type: "Resident",
        activity_description:
            `${fullName} submitted a registration request`
    });
} catch (activityError) {
    console.error("Activity log error:", activityError);
} 

    alert(
        "Registration submitted successfully. Await admin approval."
    );

    window.location.href = "login.html";

} catch (err) {

    console.log(err);

    alert("Something went wrong.");
}




        } catch (err) {

            console.log("UNKNOWN ERROR:", err);

            alert("Something went wrong.");
        }
    });

    const idTypeSelect =
        document.getElementById("id_type");

    const uploadSection =
        document.getElementById("upload_section");

    idTypeSelect.addEventListener("change", () => {

        if (idTypeSelect.value) {

            uploadSection.classList.remove("hidden");

        } else {

            uploadSection.classList.add("hidden");
        }

    });


    // FRONT PREVIEW
        const frontInput = document.getElementById("id_front");
        const frontPreview = document.getElementById("front_preview_container");

        frontInput.addEventListener("change", () => {

            const file = frontInput.files[0];

            if (!file) return;

            // IMAGE PREVIEW
            if (file.type.startsWith("image/")) {

                const reader = new FileReader();

                reader.onload = (e) => {

                    frontPreview.innerHTML = `
                        <img
                            src="${e.target.result}"
                            class="w-full h-full object-cover"
                        />
                    `;
                };

                reader.readAsDataURL(file);

            } else {

                // PDF PREVIEW
                frontPreview.innerHTML = `
                    <div class="flex flex-col items-center justify-center text-center p-4">
                        <span class="material-symbols-outlined text-4xl text-primary mb-2">
                            picture_as_pdf
                        </span>

                        <p class="text-sm font-medium text-on-surface">
                            ${file.name}
                        </p>
                    </div>
                `;
            }
        });

        // BACK PREVIEW
        const backInput = document.getElementById("id_back");
        const backPreview = document.getElementById("back_preview_container");

        backInput.addEventListener("change", () => {

            const file = backInput.files[0];

            if (!file) return;

            // IMAGE PREVIEW
            if (file.type.startsWith("image/")) {

                const reader = new FileReader();

                reader.onload = (e) => {

                    backPreview.innerHTML = `
                        <img
                            src="${e.target.result}"
                            class="w-full h-full object-cover"
                        />
                    `;
                };

                reader.readAsDataURL(file);

            } else {

                // PDF PREVIEW
                backPreview.innerHTML = `
                    <div class="flex flex-col items-center justify-center text-center p-4">
                        <span class="material-symbols-outlined text-4xl text-primary mb-2">
                            picture_as_pdf
                        </span>

                        <p class="text-sm font-medium text-on-surface">
                            ${file.name}
                        </p>
                    </div>
                `;
            }
        }
    
    );
