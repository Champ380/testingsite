import { supabase } from "./supabase.js";

async function loadRecentActivities() {

    const container =
        document.getElementById("recentActivities");

    const { data, error } = await supabase
        .from("activities")
        .select("*")
        .order("created_at", {
            ascending: false
        })
        .limit(5);

    if (error) {
        console.error(error);
        return;
    }

    container.innerHTML = "";

    if (!data.length) {

        container.innerHTML = `
            <div class="text-slate-500">
                No recent activities.
            </div>
        `;

        return;
    }

    data.forEach(activity => {

        let color = "border-blue-600";

        if (activity.activity_type === "Resident")
            color = "border-green-600";

        if (activity.activity_type === "Reservation")
            color = "border-purple-600";

        if (activity.activity_type === "Inventory")
            color = "border-orange-600";

        if (activity.activity_type === "Event")
            color = "border-rose-600";

        container.innerHTML += `
            <div class="border-l-4 ${color} pl-4">
                <div class="font-medium">
                    ${activity.activity_description}
                </div>

                <div class="text-xs text-slate-500 mt-1">
                    ${new Date(activity.created_at)
                        .toLocaleString()}
                </div>
            </div>
        `;
    });
}

const fullName = [
    user.first_name,
    user.middle_initial,
    user.last_name
].filter(Boolean).join(" ");

await supabase
    .from("activities")
    .insert({
        activity_type: "Resident",
        activity_description:
            `${fullName} was approved as a resident`
    });

await supabase
    .from("activities")
    .insert({
        activity_type: "Resident",
        activity_description:
            `${fullName} submitted a registration request`
    });

await supabase
    .from("activities")
    .insert({
        activity_type: "Reservation",
        activity_description:
            "A facility reservation was submitted"
    });

await supabase
    .from("activities")
    .insert({
        activity_type: "Reservation",
        activity_description:
            "A reservation was approved"
    });

await supabase
    .from("activities")
    .insert({
        activity_type: "Event",
        activity_description:
            `${eventName} event was created`
    });

await supabase
    .from("activities")
    .insert({
        activity_type: "Inventory",
        activity_description:
            `${assetName} was borrowed`
    });

supabase
    .channel("activities-feed")
    .on(
        "postgres_changes",
        {
            event: "*",
            schema: "public",
            table: "activities"
        },
        () => {
            loadRecentActivities();
        }
    )
    .subscribe();




async function loadSystemAlerts() {

    /* ==========================
       Pending Registrations
    ========================== */
    const { count: pendingUsers } = await supabase
        .from("temp_users")
        .select("*", {
            count: "exact",
            head: true
        });

    document.getElementById("alert_pending_users").textContent =
        pendingUsers || 0;


    /* ==========================
       Low Stock Assets
       (available_stock <= 5)
    ========================== */
    const { data: assets } = await supabase
        .from("assets")
        .select("available_stock");

    const lowStockAssets =
        assets?.filter(
            asset => Number(asset.available_stock) <= 5
        ).length || 0;

    document.getElementById("alert_low_stock").textContent =
        lowStockAssets;


    /* ==========================
       Facilities Under Maintenance
    ========================== */
    const { data: facilities } = await supabase
        .from("facilities")
        .select("facilities_status");

    const maintenanceFacilities =
        facilities?.filter(
            facility =>
                facility.facilities_status?.toLowerCase() ===
                "under maintenance"
        ).length || 0;

    document.getElementById("alert_maintenance").textContent =
        maintenanceFacilities;


    /* ==========================
       Today's Reservations
    ========================== */
    const today =
        new Date().toISOString().split("T")[0];

    const { count: todayBookings } = await supabase
        .from("bookings")
        .select("*", {
            count: "exact",
            head: true
        })
        .eq("date", today);

    document.getElementById("alert_today_bookings").textContent =
        todayBookings || 0;
}

supabase
    .channel("dashboard-alerts")

    .on(
        "postgres_changes",
        {
            event: "*",
            schema: "public",
            table: "temp_users"
        },
        loadSystemAlerts
    )

    .on(
        "postgres_changes",
        {
            event: "*",
            schema: "public",
            table: "assets"
        },
        loadSystemAlerts
    )

    .on(
        "postgres_changes",
        {
            event: "*",
            schema: "public",
            table: "facilities"
        },
        loadSystemAlerts
    )

    .on(
        "postgres_changes",
        {
            event: "*",
            schema: "public",
            table: "bookings"
        },
        loadSystemAlerts
    )

    .subscribe();
loadRecentActivities();
loadSystemAlerts();