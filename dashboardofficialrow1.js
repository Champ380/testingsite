import { supabase } from "./supabase.js";

async function loadDashboardCounts() {
    try {

        // VERIFIED RESIDENTS
        const { count: residentCount } = await supabase
            .from("users")
            .select("*", { count: "exact", head: true })
            .eq("role", "resident")
            .eq("status", "approved");

        document.getElementById("resident_count").textContent =
            residentCount || 0;

        // PENDING USERS
        const { count: pendingCount } = await supabase
            .from("temp_users")
            .select("*", { count: "exact", head: true });

        document.getElementById("pending_count").textContent =
            pendingCount || 0;

        // BOOKINGS
        const { count: bookingCount } = await supabase
            .from("bookings")
            .select("*", { count: "exact", head: true });

        document.getElementById("booking_count").textContent =
            bookingCount || 0;

        // EVENTS
        const { count: eventCount } = await supabase
            .from("events")
            .select("*", { count: "exact", head: true });

        document.getElementById("event_count").textContent =
            eventCount || 0;

        // FACILITY STATUS
const { data: facilities } = await supabase
    .from("facilities")
    .select("facilities_status");

const availableFacilities =
    facilities?.filter(
        f => f.facilities_status?.toLowerCase() === "available"
    ).length || 0;

const totalFacilities = facilities?.length || 0;

document.getElementById("facility_status").textContent =
    `${availableFacilities} / ${totalFacilities}`;


    
        // INVENTORY
        const { data: assets } = await supabase
            .from("assets")
            .select("available_stock, quantity");

        const totalAvailable =
            assets?.reduce(
                (sum, item) => sum + Number(item.available_stock || 0),
                0
            ) || 0;

        const totalQuantity =
            assets?.reduce(
                (sum, item) => sum + Number(item.quantity || 0),
                0
            ) || 0;

        document.getElementById("inventory_count").textContent =
            `${totalAvailable} / ${totalQuantity}`;

    } catch (error) {
        console.error("Dashboard Error:", error);
    }
}

loadDashboardCounts();