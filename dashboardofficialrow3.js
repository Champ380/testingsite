import { supabase } from "./supabase.js";

async function loadDashboardSummaries() {

    /* =========================
       RESIDENT PROFILING
    ========================= */

    const { count: approvedResidents } = await supabase
        .from("users")
        .select("*", { count: "exact", head: true })
        .eq("role", "resident")
        .eq("status", "approved");

    const { count: pendingResidents } = await supabase
        .from("temp_users")
        .select("*", { count: "exact", head: true });

    document.getElementById("approved_residents").textContent =
        approvedResidents || 0;

    document.getElementById("pending_residents").textContent =
        pendingResidents || 0;

    document.getElementById("total_residents").textContent =
        approvedResidents || 0;

    // If you don't have a rejected_users table yet
    document.getElementById("rejected_residents").textContent = 0;

    /* =========================
       FACILITY RESERVATIONS
    ========================= */

    const { data: bookings } = await supabase
        .from("bookings")
        .select("status, created_at");

    let approved = 0;
    let pending = 0;
    let declined = 0;
    let today = 0;

    const todayDate = new Date().toISOString().split("T")[0];

    bookings?.forEach(booking => {

        const status = booking.status?.toLowerCase();

        if (status === "approved") approved++;
        else if (status === "pending") pending++;
        else if (
            status === "declined" ||
            status === "rejected"
        ) declined++;

        const bookingDate =
            new Date(booking.created_at)
                .toISOString()
                .split("T")[0];

        if (bookingDate === todayDate) {
            today++;
        }

    });

    document.getElementById("approved_bookings").textContent = approved;
    document.getElementById("pending_bookings").textContent = pending;
    document.getElementById("declined_bookings").textContent = declined;
    document.getElementById("today_bookings").textContent = today;

    /* =========================
       INVENTORY MANAGEMENT
    ========================= */

    const { data: assets } = await supabase
        .from("assets")
        .select("quantity, available_stock");

    let totalAssets = 0;
    let availableAssets = 0;
    let borrowedAssets = 0;
    let lowStockAssets = 0;

    assets?.forEach(asset => {

        const quantity = Number(asset.quantity || 0);
        const available = Number(asset.available_stock || 0);

        totalAssets += quantity;
        availableAssets += available;
        borrowedAssets += (quantity - available);

        if (available <= 5) {
            lowStockAssets++;
        }

    });

    document.getElementById("available_assets").textContent =
        availableAssets;

    document.getElementById("low_stock_assets").textContent =
        lowStockAssets;

    document.getElementById("borrowed_assets").textContent =
        borrowedAssets;

    document.getElementById("total_assets").textContent =
        totalAssets;
}

loadDashboardSummaries();