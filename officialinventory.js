import { supabase } from "./supabase.js";

// ============================================================
// Barangay Portal — Inventory Management
// ============================================================

// Asset Tag Generator
function generateAssetTag() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let tag = "AST-";

    for (let i = 0; i < 8; i++) {
        tag += chars[Math.floor(Math.random() * chars.length)];
    }

    return tag;
}

// State
let currentAssetTag = "";
let selectedImageFile = null;

function openAddEquipmentModal() {

    currentAssetTag = generateAssetTag();

    addEquipmentModalBody.innerHTML = `
    
        <div class="p-8">

            <!-- Header -->
            <div class="flex justify-between items-center mb-6">

                <h2 class="text-2xl font-bold text-primary">
                    Add New Equipment
                </h2>

                <button id="closeEquipmentModal">
                    <span class="material-symbols-outlined">
                        close
                    </span>
                </button>

            </div>

            <!-- Asset Tag -->
            <div class="mb-4">

                <label class="block text-sm font-semibold mb-2">
                    Asset Tag
                </label>

                <div
                    class="bg-gray-100 px-4 py-3 rounded-lg font-mono"
                >
                    ${currentAssetTag}
                </div>

            </div>

            <!-- Asset Name -->
            <div class="mb-4">

                <label class="block text-sm font-semibold mb-2">
                    Asset Name
                </label>

                <input
                    id="modal-asset-name"
                    type="text"
                    class="w-full border rounded-lg px-4 py-3"
                    placeholder="e.g. Projector"
                >

            </div>

            <!-- Quantity -->
            <div class="mb-4">

                <label class="block text-sm font-semibold mb-2">
                    Quantity
                </label>

                <input
                    id="modal-asset-quantity"
                    type="number"
                    min="1"
                    class="w-full border rounded-lg px-4 py-3"
                    placeholder="Enter quantity"
                >

            </div>

            <!-- Description -->
            <div class="mb-4">

                <label class="block text-sm font-semibold mb-2">
                    Description
                </label>

                <textarea
                    id="modal-asset-description"
                    rows="4"
                    class="w-full border rounded-lg px-4 py-3"
                ></textarea>

            </div>

            <!-- Photo -->
            <div class="mb-6">

                <label class="block text-sm font-semibold mb-2">
                    Equipment Photo
                </label>

                <div
                    id="modal-photo-area"
                    class="border-2 border-dashed rounded-xl p-6 text-center cursor-pointer"
                >

                    <img
                        id="modal-photo-preview"
                        class="hidden w-full h-48 object-cover rounded-lg"
                    >

                    <div
                        id="modal-photo-hint"
                        class="flex flex-col items-center gap-2"
                    >
                        <span class="material-symbols-outlined text-4xl">
                            upload
                        </span>

                        <span>
                            Click to upload equipment photo
                        </span>

                    </div>

                </div>

                <input
                    id="modal-photo-input"
                    type="file"
                    accept="image/*"
                    class="hidden"
                >

            </div>

            <div
                id="modal-feedback"
                class="hidden mb-4 text-sm font-medium"
            ></div>

            <div class="flex justify-end">

                <button
                    id="modal-confirm-btn"
                    class="bg-primary text-white px-5 py-3 rounded-lg"
                >
                    Save Equipment
                </button>

            </div>

        </div>

    `;

    addEquipmentModal.classList.remove(
        "opacity-0",
        "pointer-events-none"
    );

    addEquipmentModal.classList.add(
        "opacity-100"
    );

    document.body.style.overflow = "hidden";

    // Upload Click
    document
        .getElementById("modal-photo-area")
        ?.addEventListener("click", () => {

            document
                .getElementById("modal-photo-input")
                .click();

        });

    // Upload Change
    document
        .getElementById("modal-photo-input")
        ?.addEventListener("change", handlePhotoUpload);

    // Save Button
    document
        .getElementById("modal-confirm-btn")
        ?.addEventListener("click", confirmAddEquipment);

    // Close Button
    document
        .getElementById("closeEquipmentModal")
        ?.addEventListener("click", closeAddEquipmentModal);
}

function closeAddEquipmentModal() {

    addEquipmentModal.classList.remove(
        "opacity-100"
    );

    addEquipmentModal.classList.add(
        "opacity-0",
        "pointer-events-none"
    );

    document.body.style.overflow = "";
}

// ============================================================
// PHOTO UPLOAD
// ============================================================
function handlePhotoUpload(event) {

    const file = event.target.files[0];

    if (!file) return;

    selectedImageFile = file;

    const preview =
        document.getElementById("modal-photo-preview");

    preview.src = URL.createObjectURL(file);

    preview.classList.remove("hidden");

    document
        .getElementById("modal-photo-hint")
        .classList.add("hidden");
}

// ============================================================
// SAVE EQUIPMENT
// ============================================================
async function confirmAddEquipment() {

    const assetName =
        document.getElementById("modal-asset-name")
        .value
        .trim();

    const quantity =
        parseInt(
            document.getElementById("modal-asset-quantity")
            .value
        );

    const description =
        document.getElementById("modal-asset-description")
        .value
        .trim();

    if (!assetName) {
        showModalError("Please enter an asset name.");
        return;
    }

    if (!quantity || quantity < 1) {
        showModalError("Please enter a valid quantity.");
        return;
    }

    if (!selectedImageFile) {
        showModalError("Please upload an equipment photo.");
        return;
    }

    try {

        // Create unique filename
        const extension =
            selectedImageFile.name.split(".").pop();

        const fileName =
            `${currentAssetTag}.${extension}`;

        // Upload to asset-pictures bucket
        const { error: uploadError } =
            await supabase.storage
                .from("asset-pictures")
                .upload(
                    fileName,
                    selectedImageFile,
                    {
                        upsert: false
                    }
                );

        if (uploadError) {
            console.error(uploadError);
            showModalError(uploadError.message);
            return;
        }

        // Save asset record
        const { error: insertError } =
            await supabase
                .from("assets")
                .insert([
                    {
                        asset_tag: currentAssetTag,
                        asset_name: assetName,
                        asset_img_path: fileName,
                        quantity: quantity,
                        available_stock: quantity,
                        asset_description: description
                    }
                ]);

        if (insertError) {
            console.error(insertError);
            showModalError(insertError.message);
            return;
        }

        showModalSuccess(
            "Equipment added successfully!"
        );

        setTimeout(() => {

            closeAddEquipmentModal();

            location.reload();

        }, 1500);

    } catch (err) {

        console.error(err);

        showModalError(
            "Failed to save equipment."
        );
    }
} 


// ============================================================
// FEEDBACK
// ============================================================
function showModalError(message) {

    const feedback =
        document.getElementById("modal-feedback");

    feedback.textContent = message;
    feedback.className =
        "text-red-600 text-sm font-medium mb-4";

    feedback.style.display = "block";
}

function showModalSuccess(message) {

    const feedback =
        document.getElementById("modal-feedback");

    feedback.textContent = message;
    feedback.className =
        "text-green-600 text-sm font-medium mb-4";

    feedback.style.display = "block";
}

// ============================================================
// EVENTS
// ============================================================
document.addEventListener("DOMContentLoaded", async () => {

    await loadAssets();

    document
        .getElementById("add-equipment-btn")
        ?.addEventListener(
            "click",
            openAddEquipmentModal
        );

    addEquipmentModal?.addEventListener(
        "click",
        (e) => {

            if (e.target === addEquipmentModal) {
                closeAddEquipmentModal();
            }

        }
    );

});

const addEquipmentModal =
    document.getElementById("addEquipmentModal");

const addEquipmentModalBody =
    document.getElementById("addEquipmentModalBody");




async function loadAssets() {

    const tableBody =
        document.getElementById("inventory-table-body");

    if (!tableBody) return;

    tableBody.innerHTML = `
        <tr>
            <td colspan="4" class="text-center py-8">
                Loading assets...
            </td>
        </tr>
    `;

    const { data, error } = await supabase
        .from("assets")
        .select("*")
        .order("created_at", { ascending: false });

        // Total Assets Count


    const totalAssets = data.reduce(
    (sum, asset) => sum + (asset.quantity || 0),
    0
);

    renderAssets(data);
}

function getAssetStatus(asset) {

    const available =
        asset.available_stock ?? asset.quantity;

    if (asset.status === "Under Maintenance") {
        return {
            label: "Under Maintenance",
            color: "text-blue-700",
            dot: "bg-blue-600"
        };
    }

    const percentage =
        (available / asset.quantity) * 100;

    if (percentage <= 0) {
        return {
            label: "Out of Stock",
            color: "text-error",
            dot: "bg-error"
        };
    }

    if (percentage <= 50) {
        return {
            label: "Low Stock",
            color: "text-orange-700",
            dot: "bg-orange-500"
        };
    }

    return {
        label: "In Stock",
        color: "text-green-700",
        dot: "bg-green-600"
    };
}

function renderAssets(assets) {

    const tableBody =
        document.getElementById("inventory-table-body");

    tableBody.innerHTML = "";

    if (!assets.length) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="4" class="text-center py-8">
                    No assets found.
                </td>
            </tr>
        `;

        return;
    }

    assets.forEach(asset => {

        const status = getAssetStatus(asset);

        const imageUrl =
            asset.asset_img_path
            ? supabase.storage
                  .from("asset-pictures")
                  .getPublicUrl(asset.asset_img_path)
                  .data.publicUrl
            : "https://placehold.co/80x80";

        tableBody.innerHTML += `
            <tr class="hover:bg-surface-container/30 transition-colors group">

                <!-- Item Name -->
                <td class="px-6 py-5">
                    <div class="flex items-center gap-4">

                        <div class="w-12 h-12 rounded-lg bg-surface-container-low overflow-hidden flex-shrink-0">
                            <img
                                src="${imageUrl}"
                                alt="${asset.asset_name}"
                                class="w-full h-full object-cover"
                            >
                        </div>

                        <div>
                            <div class="font-bold text-primary">
                                ${asset.asset_name}
                            </div>

                            <div class="text-[11px] font-medium text-on-surface-variant">
                                ${asset.asset_tag}
                            </div>
                        </div>

                    </div>
                </td>

                <!-- Stock -->
                <td class="px-6 py-5">

                    <div class="text-sm font-bold text-primary">
                        ${asset.available_stock} / ${asset.quantity}
                    </div>

                    <div class="text-[10px] text-on-surface-variant">
                        Available
                    </div>

                </td>

                <!-- Status -->
                <td class="px-6 py-5">

                    <div class="flex items-center gap-1.5 ${status.color}">

                        <span
                            class="w-2 h-2 rounded-full ${status.dot}"
                        ></span>

                        <span class="text-xs font-bold">
                            ${status.label}
                        </span>

                    </div>

                </td>

                <!-- Actions -->
                <td class="px-6 py-5 text-right">

                    <div class="flex justify-end gap-2">

                        <button
                            class="edit-btn p-2 hover:bg-surface-container rounded-md"
                            data-id="${asset.asset_tag}"
                        >
                            <span class="material-symbols-outlined text-[18px]">
                                edit
                            </span>
                        </button>

                        <button
                            class="delete-btn p-2 hover:bg-surface-container rounded-md"
                            data-id="${asset.asset_tag}"
                        >
                            <span class="material-symbols-outlined text-[18px]">
                                delete
                            </span>
                        </button>

                    </div>

                </td>

            </tr>
        `;
    });
}