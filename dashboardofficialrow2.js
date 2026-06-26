import { supabase } from "./supabase.js";

async function loadResidentChart() {

    // Approved Residents
    const { count: approvedCount } = await supabase
        .from("users")
        .select("*", { count: "exact", head: true })
        .eq("role", "resident")
        .eq("status", "approved");

    // Pending Residents
    const { count: pendingCount } = await supabase
        .from("temp_users")
        .select("*", { count: "exact", head: true });

    const ctx = document
        .getElementById("residentChart")
        .getContext("2d");

    new Chart(ctx, {
        type: "doughnut",
        data: {
            labels: ["Approved", "Pending"],
            datasets: [{
                data: [
                    approvedCount || 0,
                    pendingCount || 0
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "bottom"
                }
            }
        }
    });
}

async function loadBookingStatusChart() {

    const { data } = await supabase
        .from("bookings")
        .select("status");


    const counts = {};

    data.forEach(row => {
        const status = row.status;

        counts[status] = (counts[status] || 0) + 1;
    });

    new Chart(
        document.getElementById("bookingStatusChart"),
        {
            type: "doughnut",
            data: {
                labels: Object.keys(counts),
                datasets: [{
                    data: Object.values(counts)
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        }
    );
}

async function loadBookingTrendChart() {

    const { data } = await supabase
        .from("bookings")
        .select("created_at");

    const months = {
        Jan: 0,
        Feb: 0,
        Mar: 0,
        Apr: 0,
        May: 0,
        Jun: 0,
        Jul: 0,
        Aug: 0,
        Sep: 0,
        Oct: 0,
        Nov: 0,
        Dec: 0
    };

    data.forEach(row => {

        const date = new Date(row.created_at);

        const month = date.toLocaleString(
            "en-US",
            { month: "short" }
        );

        months[month]++;
    });

    new Chart(
        document.getElementById("bookingTrendChart"),
        {
            type: "line",
            data: {
                labels: Object.keys(months),
                datasets: [{
                    label: "Reservations",
                    data: Object.values(months),
                    tension: 0.3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        }
    );
}

loadBookingStatusChart();
loadBookingTrendChart();
loadResidentChart();