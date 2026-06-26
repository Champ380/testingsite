import { supabase } from "./supabase.js";


window.loadFacilities = async function() {

    const { data, error } = await supabase
        .from('facilities')
        .select('*');

    if (error) {
        console.error(error);
        return;
    }

    const container = document.getElementById("facilitiesContainer");

    container.innerHTML = "";



data.forEach((facility) => {

    const statusClass =
        facility.facilities_status === "Available"
        ? "bg-green-100 text-green-700"
        : facility.facilities_status === "Reserved"
        ? "bg-gray-100 text-gray-700"
        : "bg-orange-100 text-orange-700";

    container.innerHTML += `
        <div class="bg-white rounded-2xl shadow-md overflow-hidden hover:shadow-lg transition">

            <!-- IMAGE -->
            <img
                src="${facility.facilities_img_path}"
                class="w-full h-56 object-cover">

            <!-- CONTENT -->
            <div class="p-5">

                <div class="flex justify-between items-center mb-3">

                    <span class="text-xs font-semibold px-3 py-1 rounded-full ${statusClass}">
                        ${facility.facilities_status}
                    </span>

                    <span class="text-xs font-medium text-slate-500">
                        Capacity: ${facility.facilities_capacity}
                    </span>

                </div>

                <h3 class="text-xl font-bold mb-2">
                    ${facility.facilities_name}
                </h3>

                <p class="text-slate-600 text-sm mb-4 line-clamp-3">
                    ${facility.facilities_description}
                </p>

                <button
                    onclick="openEditModal('${facility.facilities_name}')"
                    class="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg">

                    Edit Facility

                </button>

            </div>

        </div>
    `;
});

};

window.openEditModal = async function(name) {

    const { data, error } = await supabase
        .from("facilities")
        .select("*")
        .eq("facilities_name", name)
        .single();

    if (error) {
        console.error(error);
        return;
    }

document.getElementById("facilityName").value =
    data.facilities_name;

document.getElementById("editDescription").value =
    data.facilities_description;

document.getElementById("editCapacity").value =
    data.facilities_capacity;

document.getElementById("editStatus").value =
    data.facilities_status;

    document.getElementById("editModal")
        .classList.remove("hidden");
};


window.closeModal = function() {

    document.getElementById("editModal")
        .classList.add("hidden");

};

window.saveFacility = async function() {

    const name =
        document.getElementById("facilityName").value;

    const description =
        document.getElementById("editDescription").value;

    const capacity =
        parseInt(document.getElementById("editCapacity").value);

    const status =
        document.getElementById("editStatus").value;

    let updateData = {
        facilities_description: description,
        facilities_capacity: capacity,
        facilities_status: status
    };

    const imageFile =
        document.getElementById("editImage").files[0];

    if (imageFile) {

        const fileName =
            `${Date.now()}-${imageFile.name}`;

        const { error: uploadError } =
            await supabase.storage
                .from("facilities")
                .upload(fileName, imageFile);

        if (uploadError) {
            alert(uploadError.message);
            return;
        }

        const { data } =
            supabase.storage
                .from("facilities")
                .getPublicUrl(fileName);

        updateData.facilities_img_path =
            data.publicUrl;
    }

    const { error } = await supabase
        .from("facilities")
        .update(updateData)
        .eq("facilities_name", name);

    if (error) {
        alert(error.message);
        return;
    }

    alert("Facility updated successfully!");

    closeModal();

    loadFacilities();
};

window.previewImage = function(event) {

    const file = event.target.files[0];

    if (file) {

        document.getElementById("imagePreview").src =
            URL.createObjectURL(file);

    }
}

loadFacilities();