import { supabase } from "./supabase.js";


const eventFormSection =
    document.getElementById("eventFormSection");

const eventPreviewModal =
    document.getElementById("eventPreviewModal");

const eventPreviewOverlay =
    document.getElementById("eventPreviewOverlay");

const eventPreviewContent =
    document.getElementById("eventPreviewContent");

const closeEventModal =
    document.getElementById("closeEventModal");



let modalPinned = false;


let editingEventId = null;

const calendarDays = document.getElementById("calendarDays");
const calendarMonth = document.getElementById("calendarMonth");

let currentCalendarDate = new Date();
let eventDates = [];



const eventsContainer = document.getElementById("eventsContainer");
const prevBtn = document.getElementById("prevEventBtn");
const nextBtn = document.getElementById("nextEventBtn");

let events = [];
let currentIndex = 0;
const EVENTS_PER_PAGE = 3;

async function loadEvents() {
    try {
        console.log("Loading events...");

        const today = new Date().toISOString().split("T")[0];

        const { data, error } = await supabase
            .from("events")
            .select(`
    event_id,
    event_name,
    event_date,
    event_time,
    description,
    location
`)
            .gte("event_date", today)
            .order("event_date", { ascending: true });

        console.log("Events:", data);
        console.log("Error:", error);

        if (error) {
            throw error;
        }

        events = data || [];

        eventDates = events.map(e => e.event_date);

renderCalendar();

        if (events.length === 0) {
            eventsContainer.innerHTML = `
                <div class="col-span-full text-center py-10">
                    <p class="text-on-surface-variant">
                        No upcoming events found.
                    </p>
                </div>
            `;
            return;
        }

        renderEvents();

    } catch (err) {
        console.error("Error loading events:", err);

        eventsContainer.innerHTML = `
            <div class="col-span-full text-center py-10">
                <p class="text-red-500">
                    Failed to load events.
                </p>
            </div>
        `;
    }
}

function showEventModal(eventsForDate) {

    const html = eventsForDate
        .slice(0, 4)
        .map(event => {

            const formattedTime =
                event.event_time
                    ? event.event_time.substring(0, 5)
                    : "TBA";

            return `
    <div class="
    bg-surface-container-low
    rounded-2xl
    p-6
    shadow-sm
    border border-outline-variant/10
    mb-4
    hover:shadow-md
    transition-all
">

    <!-- Header -->
    <div class="flex justify-between items-start mb-5">

        <div class="flex-1">

            <p class="text-[11px] uppercase tracking-[0.2em] font-bold text-primary-container">
                Community Event
            </p>

            <h4 class="text-xl font-bold text-primary mt-1 leading-tight">
                ${event.event_name}
            </h4>

        </div>

        <div class="
            w-12 h-12
            rounded-xl
            bg-primary-container/10
            flex items-center justify-center
            shrink-0
        ">
            <span class="material-symbols-outlined text-primary">
                event
            </span>
        </div>

    </div>

    ${
        event.description
            ? `
            <p class="
                text-on-surface-variant
                leading-relaxed
                mb-5
            ">
                ${event.description}
            </p>
            `
            : ""
    }

    <!-- Details -->
    <div class="grid gap-3">

        <!-- Date -->
        <div class="
            flex items-center gap-3
            bg-surface rounded-xl
            px-4 py-3
        ">
            <span class="material-symbols-outlined text-primary">
                calendar_month
            </span>

            <div>
                <p class="text-[11px] uppercase font-bold text-on-surface-variant">
                    Date
                </p>

                <p class="font-semibold">
                    ${event.event_date}
                </p>
            </div>
        </div>

        <!-- Time -->
        <div class="
            flex items-center gap-3
            bg-surface rounded-xl
            px-4 py-3
        ">
            <span class="material-symbols-outlined text-primary">
                schedule
            </span>

            <div>
                <p class="text-[11px] uppercase font-bold text-on-surface-variant">
                    Time
                </p>

                <p class="font-semibold">
                    ${formattedTime}
                </p>
            </div>
        </div>

        <!-- Location -->
        <div class="
            flex items-center gap-3
            bg-surface rounded-xl
            px-4 py-3
        ">
            <span class="material-symbols-outlined text-primary">
                location_on
            </span>

            <div>
                <p class="text-[11px] uppercase font-bold text-on-surface-variant">
                    Location
                </p>

                <p class="font-semibold">
                    ${event.location || "TBA"}
                </p>
            </div>
        </div>

    </div>

    <!-- Actions -->
    <div class="flex gap-3 mt-5">

        <button
            class="edit-event-btn flex-1 px-4 py-3 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition"
            data-id="${event.event_id}"
        >
            <span class="material-symbols-outlined text-sm align-middle mr-1">
                edit
            </span>
            Edit
        </button>

        <button
            class="delete-event-btn flex-1 px-4 py-3 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 transition"
            data-id="${event.event_id}"
        >
            <span class="material-symbols-outlined text-sm align-middle mr-1">
                delete
            </span>
            Cancel Event
        </button>

    </div>

</div>

`;       })
        .join("");

    eventPreviewContent.innerHTML = `
    <div class="mb-8">

        <p class="text-xs uppercase tracking-[0.25em] font-bold text-primary-container">
            Scheduled Activities
        </p>

        <h2 class="text-3xl font-extrabold text-primary mt-2">
            Events on This Day
        </h2>

        <p class="text-on-surface-variant mt-2">
            ${eventsForDate.length} event${eventsForDate.length > 1 ? "s" : ""} scheduled
        </p>

    </div>

    ${html}
`;

document
    .querySelectorAll(".delete-event-btn")
    .forEach(btn => {

        btn.addEventListener(
            "click",
            async () => {

                const eventId =
                    btn.dataset.id;

                const confirmed =
                    confirm(
                        "Cancel this event?"
                    );

                if (!confirmed) return;

                const { error } =
                    await supabase
                        .from("events")
                        .delete()
                        .eq("event_id", eventId);

                if (error) {
                    console.error(error);
                    alert(
                        "Failed to cancel event."
                    );
                    return;
                }

                alert(
    wasEditing
        ? "Event updated successfully!"
        : "Event created successfully!"
);
                forceCloseModal();

                await loadEvents();

            }
        );

    });

    document
    .querySelectorAll(".edit-event-btn")
    .forEach(btn => {

        btn.addEventListener(
            "click",
            () => {

                const eventId =
                    btn.dataset.id;

                const eventData =
                    events.find(
                        e => e.event_id == eventId
                    );

                if (!eventData) return;

                editingEventId =
                    eventData.event_id;

                    document.getElementById("eventFormTitle").textContent =
    "Edit Event";

document.getElementById("eventSubmitBtn").innerHTML = `
    <span class="material-symbols-outlined text-sm">
        save
    </span>
    Update Event
`;

                document.getElementById(
                    "event_name"
                ).value =
                    eventData.event_name;

                document.getElementById(
                    "event_date"
                ).value =
                    eventData.event_date;

                document.getElementById(
                    "event_time"
                ).value =
                    eventData.event_time
    ? eventData.event_time.substring(0, 5)
    : "";

                document.getElementById(
                    "event_location"
                ).value =
                    eventData.location || "";

                document.getElementById(
                    "event_description"
                ).value =
                    eventData.description || "";

                forceCloseModal();

                document
                    .getElementById(
                        "event_name"
                    )
                    .focus();

            }
        );

    });

    eventPreviewModal.style.left = "50%";
    eventPreviewModal.style.top = "50%";
    eventPreviewModal.style.transform =
        "translate(-50%, -50%)";

    eventPreviewModal.classList.remove("hidden");
    eventPreviewOverlay.classList.remove("hidden");

    eventFormSection.classList.add(
        "blur-sm",
        "pointer-events-none"
    );
}

function hideEventModal() {

    if (modalPinned) return;

    eventPreviewModal.classList.add("hidden");
    eventPreviewOverlay.classList.add("hidden");

    eventFormSection.classList.remove(
        "blur-sm",
        "pointer-events-none"
    );
}

function forceCloseModal() {

    modalPinned = false;

    eventPreviewModal.classList.add("hidden");
    eventPreviewOverlay.classList.add("hidden");

    eventFormSection.classList.remove(
        "blur-sm",
        "pointer-events-none"
    );
}












function renderEvents() {
    eventsContainer.innerHTML = "";

    const visibleEvents = events.slice(
        currentIndex,
        currentIndex + EVENTS_PER_PAGE
    );

    visibleEvents.forEach(event => {
        const date = new Date(event.event_date);

        const day = date.toLocaleDateString("en-US", {
            day: "2-digit"
        });

        const month = date.toLocaleDateString("en-US", {
            month: "short"
        }).toUpperCase();

        const formattedTime = event.event_time
            ? event.event_time.substring(0, 5)
            : "TBA";

        const card = document.createElement("div");

        card.className =
            "bg-surface-container-lowest p-8 rounded-lg shadow-sm border-b-4 border-primary space-y-6 flex flex-col justify-between h-full";

        card.innerHTML = `
            <div>
                <div class="flex justify-between items-start mb-6">
                    <div class="bg-surface-container px-3 py-2 text-center rounded">
                        <span class="block text-2xl font-bold text-primary leading-none">
                            ${day}
                        </span>
                        <span class="text-[10px] font-bold text-on-surface-variant uppercase tracking-tighter">
                            ${month}
                        </span>
                    </div>

                    <span class="material-symbols-outlined text-primary-container">
                        event
                    </span>
                </div>

                <h4 class="text-2xl font-bold text-primary mb-4 font-headline leading-tight">
                    ${event.event_name}
                </h4>

                <p class="text-on-surface-variant leading-relaxed mb-4">
                    ${event.description || ""}
                </p>

                <div class="text-sm text-on-surface-variant">
                    <strong>Time:</strong> ${formattedTime}
                </div>
            </div>

            <div class="pt-6 border-t border-outline-variant/20 flex items-center gap-2 text-xs font-bold text-primary-container uppercase">
                <span class="material-symbols-outlined text-sm">
                    location_on
                </span>

                <span>${event.location || "TBA"}</span>
            </div>
        `;

        eventsContainer.appendChild(card);
    });

    prevBtn.disabled = currentIndex === 0;

    nextBtn.disabled =
        currentIndex + EVENTS_PER_PAGE >= events.length;

    prevBtn.classList.toggle(
        "opacity-50",
        currentIndex === 0
    );

    nextBtn.classList.toggle(
        "opacity-50",
        currentIndex + EVENTS_PER_PAGE >= events.length
    );
}

prevBtn.addEventListener("click", () => {
    if (currentIndex > 0) {
        currentIndex -= EVENTS_PER_PAGE;

        if (currentIndex < 0) {
            currentIndex = 0;
        }

        renderEvents();
    }
});

nextBtn.addEventListener("click", () => {
    if (currentIndex + EVENTS_PER_PAGE < events.length) {
        currentIndex += EVENTS_PER_PAGE;
        renderEvents();
    }
});





const createEventForm = document.getElementById("createEventForm");

createEventForm.addEventListener("submit", async (e) => {

    e.preventDefault();

    const event_name = document.getElementById("event_name").value.trim();
    const event_date = document.getElementById("event_date").value;
    const event_time = document.getElementById("event_time").value;
    const location = document.getElementById("event_location").value.trim();
    const description = document.getElementById("event_description").value.trim();

    if (
        !event_name ||
        !event_date ||
        !event_time ||
        !location
    ) {
        alert("Please complete all required fields.");
        return;
    }

 let data;
let error;

if (editingEventId) {

    ({ data, error } =
        await supabase
            .from("events")
            .update({
                event_name,
                event_date,
                event_time,
                location,
                description
            })
            .eq(
                "event_id",
                editingEventId
            )
            .select());

} else {

    ({ data, error } =
        await supabase
            .from("events")
            .insert([
                {
                    event_name,
                    event_date,
                    event_time,
                    location,
                    description
                }
            ])
            .select());

}
    if (error) {
        console.error(error);
        alert("Failed to create event.");
        return;
    }

/* Activity Log */
try{
await supabase
    .from("activities")
    .insert({
        activity_type: "Event",
        activity_description: editingEventId
            ? `${event_name} event was updated`
            : `${event_name} event was created`
    });
} catch (activityError) {
    console.error("Activity log error:", activityError);
}     


alert(
    editingEventId
        ? "Event updated successfully!"
        : "Event created successfully!"
);

editingEventId = null;

createEventForm.reset();

document.getElementById("eventFormTitle").textContent =
    "Create New Event";

document.getElementById("eventSubmitBtn").innerHTML = `
    <span class="material-symbols-outlined text-sm">
        publish
    </span>
    Publish Event
`;

currentIndex = 0;

// Reload events from Supabase
await loadEvents();

console.log("Created Event:", data);
});
function renderCalendar() {


    calendarDays.innerHTML = "";

    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();

    calendarMonth.textContent =
        currentCalendarDate.toLocaleString("en-US", {
            month: "long",
            year: "numeric"
        });

    const firstDay =
        new Date(year, month, 1).getDay();

    const daysInMonth =
        new Date(year, month + 1, 0).getDate();

    for (let i = 0; i < firstDay; i++) {

        calendarDays.innerHTML += `<div></div>`;

    }

    for (let day = 1; day <= daysInMonth; day++) {

        const fullDate =
            `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

        const hasEvent =
            eventDates.includes(fullDate);

            if (hasEvent) {
    console.log("Event date found:", fullDate);
}

const eventsForDate =
    events.filter(
        e => e.event_date === fullDate
    );

const dayDiv = document.createElement("div");

dayDiv.className = `
    relative
    h-10
    flex
    items-center
    justify-center
    rounded
    text-sm
    cursor-pointer
    ${
        hasEvent
            ? "bg-blue-600 text-white font-bold"
            : "hover:bg-slate-100"
    }
`;
dayDiv.innerHTML = `
    ${day}

    ${
        eventsForDate.length > 1
            ? `
            <span class="
                absolute
                -top-1
                -right-1
                bg-red-500
                text-white
                text-[10px]
                rounded-full
                w-4
                h-4
                flex
                items-center
                justify-center
            ">
                ${Math.min(eventsForDate.length, 9)}
            </span>
            `
            : ""
    }
`;

if (eventsForDate.length > 0) {


    dayDiv.addEventListener(
        "click",
        (e) => {

            modalPinned = true;

            showEventModal(eventsForDate);

        }
    );
}

calendarDays.appendChild(dayDiv);
    }
}
document.getElementById("prevMonth")
.addEventListener("click", () => {

    currentCalendarDate.setMonth(
        currentCalendarDate.getMonth() - 1
    );

    renderCalendar();
});

document.getElementById("nextMonth")
.addEventListener("click", () => {

    currentCalendarDate.setMonth(
        currentCalendarDate.getMonth() + 1
    );

    renderCalendar();
}); 

closeEventModal.addEventListener(
    "click",
    forceCloseModal
);

eventPreviewOverlay.addEventListener(
    "click",
    forceCloseModal
);

const submitBtn = document.querySelector(
    "#createEventForm button[type='submit']"
);

function resetEventForm() {
    editingEventId = null;

    createEventForm.reset();

    document.getElementById("eventFormTitle").textContent =
        "Create New Event";

    document.getElementById("eventSubmitBtn").innerHTML = `
        <span class="material-symbols-outlined text-sm">
            publish
        </span>
        Publish Event
    `;
}

resetEventForm();

loadEvents();
