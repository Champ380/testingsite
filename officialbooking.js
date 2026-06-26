import { supabase } from "./supabase.js";

const calendarGrid = document.getElementById("calendarGrid");

const monthTitle = document.getElementById("monthTitle");

const prevMonthBtn =
  document.getElementById("prevMonth");

const nextMonthBtn =
  document.getElementById("nextMonth");


const reviewModal = document.getElementById("reviewModal");

const residentName = document.getElementById("residentName");
const residentEmail = document.getElementById("residentEmail");
const residentPhone = document.getElementById("residentPhone");

const reviewFacility = document.getElementById("reviewFacility");
const reviewDate = document.getElementById("reviewDate");
const reviewTime = document.getElementById("reviewTime");

const reviewBookingID = document.getElementById("reviewBookingID");
const reviewStatus = document.getElementById("reviewStatus");

const assetsTableBody =
document.getElementById("assetsTableBody");

const approveModalBtn =
document.getElementById("approveModalBtn");

const declineModalBtn =
document.getElementById("declineModalBtn");


function formatDate(dateString){

    const date = new Date(dateString);

    return date.toLocaleDateString("en-US",{
        year:"numeric",
        month:"long",
        day:"numeric"
    });

}
function formatTime(time){

    return new Date(
        `1970-01-01T${time}`
    ).toLocaleTimeString("en-US",{

        hour:"numeric",
        minute:"2-digit"

    });

}




/*
  SAMPLE EVENTS
*/
let bookings = {};

async function loadBookings() {

  const { data, error } = await supabase
    .from("bookings")
    .select(`
      *,
      facilities(facilities_name)
    `);

  if(error){
    console.error(error);
    return;
  }

  bookings = {};

  data.forEach(booking => {

    if(!bookings[booking.date]){
      bookings[booking.date] = [];
    }

    bookings[booking.date].push({
      id: booking.id,
      facility: booking.facilities?.facilities_name || "Facility",
      status: booking.status,
      time_start: booking.time_start,
      time_end: booking.time_end
    });

  });

  renderCalendar(currentYear, currentMonth);
}



/*
  GMT+8 DATE
*/
function getPHDate() {

  const now = new Date();

  return new Date(
    now.toLocaleString("en-US", {
      timeZone: "Asia/Manila"
    })
  );
}

const today = getPHDate();

let currentMonth = today.getMonth();
let currentYear = today.getFullYear();

/*
  MONTH NAMES
*/
const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];

/*
  RENDER CALENDAR
*/
function renderCalendar(year, month) {

  /*
    SMOOTH ANIMATION
  */
  calendarGrid.classList.add(
    "opacity-0",
    "translate-y-2"
  );

  setTimeout(() => {

    calendarGrid.innerHTML = "";

    /*
      UPDATE TITLE
    */
    monthTitle.textContent =
      `${monthNames[month]} ${year}`;

    const firstDay =
      new Date(year, month, 1);

    const lastDay =
      new Date(year, month + 1, 0);

    const startingDay =
      firstDay.getDay();

    const totalDays =
      lastDay.getDate();

    /*
      PREVIOUS MONTH CELLS
    */
    const prevMonthLastDay =
      new Date(year, month, 0).getDate();

    for(let i = startingDay - 1; i >= 0; i--) {

      const div =
        document.createElement("div");

      div.className =
        "calendar-day other-month";

        

      div.innerHTML = `
        <span class="calendar-number">
          ${prevMonthLastDay - i}
        </span>
      `;

      calendarGrid.appendChild(div);
    }

    /*
      CURRENT MONTH
    */
    for(let day = 1; day <= totalDays; day++) {

      const div =
        document.createElement("div");

      const dateKey =
        `${year}-${String(month + 1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;

      const dayEvents =
bookings[dateKey] || [];

      const isToday =
        today.getFullYear() === year &&
        today.getMonth() === month &&
        today.getDate() === day;

        let dotColor = "#3b82f6";

if(dayEvents.some(x => x.status === "approved")){
  dotColor = "#10b981";
}
else if(dayEvents.some(x => x.status === "pending")){
  dotColor = "#f59e0b";
}
else if(dayEvents.some(x => x.status === "declined")){
  dotColor = "#ef4444";
}

      div.className = `
        calendar-day
        ${isToday ? "today" : ""}
      `;

      let tooltipContent = "";

if(dayEvents.length > 0){

  tooltipContent = `
    <div>
      ${dayEvents.length} Booking(s)
    </div>
  `;

} else {

  tooltipContent = `
    <div>Available</div>
  `;
}

      div.innerHTML = `
        <span class="calendar-number">
          ${day}
        </span>

        ${
  dayEvents.length > 0
  ? `
    <div
      class="event-dot"
      style="background:${dotColor}"
    ></div>
  `
  : ``
}

        <div class="tooltip">
          ${tooltipContent}
        </div>
      `;

      calendarGrid.appendChild(div);
    }

    /*
      NEXT MONTH FILLERS
    */
    const totalCells =
      startingDay + totalDays;

const totalGridCells =
  Math.ceil(totalCells / 7) * 7;

const remaining =
  totalGridCells - totalCells;

    for(let i = 1; i <= remaining; i++){

      const div =
        document.createElement("div");

      div.className =
        "calendar-day other-month";

      div.innerHTML = `
        <span class="calendar-number">
          ${i}
        </span>
      `;

      calendarGrid.appendChild(div);
    }

    /*
      FADE IN
    */
    calendarGrid.classList.remove(
      "opacity-0",
      "translate-y-2"
    );

  }, 150);
}

/*
  PREVIOUS MONTH
*/
prevMonthBtn.addEventListener(
  "click",
  () => {

    currentMonth--;

    if(currentMonth < 0){

      currentMonth = 11;
      currentYear--;
    }

    renderCalendar(
      currentYear,
      currentMonth
    );
  }
);

/*
  NEXT MONTH
*/
nextMonthBtn.addEventListener(
  "click",
  () => {

    currentMonth++;

    if(currentMonth > 11){

      currentMonth = 0;
      currentYear++;
    }

    renderCalendar(
      currentYear,
      currentMonth
    );
  }
);

/*
  INITIAL RENDER
*/
renderCalendar(
  currentYear,
  currentMonth
);




async function renderBookingsTable() {

  const tbody =
    document.getElementById(
      "bookingsTableBody"
    );

  const { data, error } =
    await supabase
      .from("bookings")
      .select(`
        *,
        users(last_name,first_name,middle_initial),
        facilities(facilities_name)
      `)
      .order("created_at", {
        ascending:false
      });

  if(error){
    console.error(error);
    return;
  }

  tbody.innerHTML = "";

  data.forEach(booking => {
        // Create the status badge
    let statusBadge = "";

    if (booking.status === "approved") {
        statusBadge = `
            <span class="inline-flex items-center px-3 py-1 rounded-full bg-green-100 text-green-700 text-xs font-semibold">
                Approved
            </span>
        `;
    }
    else if (booking.status === "pending") {
        statusBadge = `
            <span class="inline-flex items-center px-3 py-1 rounded-full bg-yellow-100 text-yellow-700 text-xs font-semibold">
                Pending
            </span>
        `;
    }
    else {
        statusBadge = `
            <span class="inline-flex items-center px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-semibold">
                Declined  
            </span>
        `;
    }
    tbody.innerHTML += `
      <tr class="hover:bg-slate-50 transition-colors duration-200">

        <td class="px-6 py-5">
        <div class="font-semibold text-slate-800">
          ${
        booking.users
        ? ` ${booking.users.first_name} ${booking.users.middle_initial} ${booking.users.last_name}`
        
        : "Unknown"
        }
        </div>
        <div class="text-xs text-slate-500">
        Resident
        </div>
        </td>


        <td class="px-6 py-5">
         <span class="inline-flex px-3 py-1 rounded-full bg-blue-100 text-blue-700 font-medium text-xs">
          ${booking.facilities?.facilities_name || "Facility"}
          </span>
        </td>

        <td class="px-6 py-5">
        <div class="font-medium text-slate-800">
          ${formatDate(booking.date)}
          </div>
          <div class="text-xs text-slate-500 mt-1">
          ${formatTime(booking.time_start)}
-
${formatTime(booking.time_end)}
          </div>
        </td>
        
        <td class="px-6 py-5">
            ${statusBadge}
        </td>

<td class="px-6 py-5 text-right">

<button
onclick="openReviewModal('${booking.id}')"
class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white">

<span class="material-symbols-outlined text-[18px]">
visibility
</span>

Review

</button>

</td>

      </tr>
    `;
  });

};


async function openReviewModal(id){
reviewModal.classList.remove("hidden");
reviewModal.classList.add("flex");

residentName.textContent="Loading...";
residentEmail.textContent="Loading...";
residentPhone.textContent="Loading...";

reviewFacility.textContent="Loading...";
reviewDate.textContent="Loading...";
reviewTime.textContent="Loading...";
assetsTableBody.innerHTML = `
<tr>

<td colspan="2"
class="text-center py-8 text-slate-500">

Loading assets...

</td>

</tr>
`;
    const { data, error } = await supabase
    .from("bookings")
    .select(`
        *,
        users(
            first_name,
            middle_initial,
            last_name,
            email,
            contact_number
        ),
        facilities(
            facilities_name
        ),
        booking_assets(
            quantity,
            assets(
                asset_name
            )
        )
    `)
    .eq("id", id)
    .single();

if(error){

console.error(error);

closeReviewModal();

return;

}
    
    const created =
new Date(data.created_at);

reviewBookingID.innerHTML=`

<div class="font-semibold">

Booking #${data.id}

</div>

<div class="text-sm text-slate-500 mt-1">

Submitted ${created.toLocaleDateString("en-US",{
    month:"long",
    day:"numeric",
    year:"numeric"
})}

</div>

`;  

    residentName.textContent =
    `${data.users.last_name},
     ${data.users.first_name}
     ${data.users.middle_initial ?? ""}`;

    residentEmail.textContent =
    data.users.email ?? "N/A";

    residentPhone.textContent =
    data.users.contact_number ?? "N/A";

    reviewFacility.textContent =
    data.facilities.facilities_name;

    reviewDate.textContent =
    formatDate(data.date);

    reviewTime.textContent =
    `${formatTime(data.time_start)} - ${formatTime(data.time_end)}`;
    reviewStatus.className =
    "px-3 py-1 rounded-full text-xs font-semibold";

    if(data.status=="approved"){

        reviewStatus.classList.add(
            "bg-green-100",
            "text-green-700"
        );

        reviewStatus.textContent="Approved";
    }

    else if(data.status=="pending"){

        reviewStatus.classList.add(
            "bg-yellow-100",
            "text-yellow-700"
        );

        reviewStatus.textContent="Pending";
    }

    else{

        reviewStatus.classList.add(
            "bg-red-100",
            "text-red-700"
        );

        reviewStatus.textContent="Declined";

    }

        assetsTableBody.innerHTML = "";

    if(
        !data.booking_assets ||
        data.booking_assets.length===0
    ){

        assetsTableBody.innerHTML=`

<tr>

<td colspan="2">

<div class="py-8 text-center">

<span class="material-symbols-outlined text-5xl text-slate-300">

inventory_2

</span>

<p class="mt-2 text-slate-500">

No assets were requested.

</p>

</div>

</td>

</tr>

        `;

    }

    else{

        data.booking_assets.forEach(asset=>{

            assetsTableBody.innerHTML += `

            <tr class="border-t">

                <td class="px-6 py-4">

<div class="flex items-center gap-3">

<div
class="w-10 h-10 rounded-lg bg-blue-100
flex items-center justify-center">

<span class="material-symbols-outlined text-blue-600">

inventory_2

</span>

</div>

<div>

<div class="font-semibold">

${asset.assets.asset_name}

</div>

</div>

</div>

</td>

                <td class="px-6 py-4 text-center font-semibold">

                    ${asset.quantity}

                </td>

            </tr>

            `;

        });

    }
        approveModalBtn.onclick = async ()=>{
          
    approveModalBtn.disabled=true;
    declineModalBtn.disabled=true;

    approveModalBtn.innerHTML=`
        Processing...
    `;

const success =
await approveBooking(
        id,
        approveModalBtn
    );
if(success){

    closeReviewModal();

}

};

declineModalBtn.onclick = async ()=>{

    approveModalBtn.disabled=true;
    declineModalBtn.disabled=true;

    declineModalBtn.innerHTML=`
        Processing...
    `;

    await declineBooking(id);

    closeReviewModal();

};

    reviewModal.classList.remove("hidden");

    reviewModal.classList.add("flex");
}

function closeReviewModal(){

    approveModalBtn.disabled=false;
    declineModalBtn.disabled=false;

    approveModalBtn.innerHTML=`
        Approve Reservation
    `;

    declineModalBtn.innerHTML=`
        Decline Reservation
    `;

    reviewModal.classList.remove("flex");
    reviewModal.classList.add("hidden");

}
    

async function approveBooking(id, btn) {

    btn.disabled = true;

    try {
    // 1. Check if booking exists
    const {
        data: booking,
        error: bookingError
    } = await supabase
        .from("bookings")
        .select("status")
        .eq("id", id)
        .single();

    if (bookingError || !booking) {
        alert("Booking not found.");
        return;
    }

    // 2. Check if already processed
    if (booking.status !== "pending") {
        alert("This booking has already been processed.");
        return;
    }

    // 3. Get borrowed assets
    const {
        data: bookingAssets,
        error
    } = await supabase
        .from("booking_assets")
        .select(`
            quantity,
            assets(id, asset_name, available_stock)
        `)
        .eq("booking_id", id);

    if (error) {
        console.error(error);
        return;
    }

    // 4. No assets? Approve immediately.
    if (!bookingAssets || bookingAssets.length === 0) {

        await supabase
            .from("bookings")
            .update({
                status: "approved",
                approved_at: new Date().toISOString()
            })
            .eq("id", id);

        await loadBookings();
        await renderBookingsTable();

        return true;
    }

    // 5. Validate stock
    for (const item of bookingAssets) {

        if (!item.assets) {
            alert("One of the requested assets no longer exists.");
            return;
        }

        if (item.assets.available_stock < item.quantity) {
            alert(
`Not enough ${item.assets.asset_name}

Available: ${item.assets.available_stock}
Requested: ${item.quantity}`
            );
            return;
        }
    }

    // 6. Deduct stock
    for (const item of bookingAssets) {

        const { error: updateError } = await supabase
            .from("assets")
            .update({
                available_stock:
                    item.assets.available_stock - item.quantity
            })
            .eq("id", item.assets.id);

        if (updateError) {
            console.error(updateError);
            return;
        }
    }

    // 7. APPROVE THE BOOKING ← PUT IT HERE
    const { error: approveError } = await supabase
        .from("bookings")
        .update({
            status: "approved",
            approved_at: new Date().toISOString()
        })
        .eq("id", id);
        if (approveError) {
    console.error(approveError);
    return;
}
    // 8. Refresh page
    await loadBookings();
    await renderBookingsTable();
}
 finally {

        btn.disabled = false;

    }
}
async function declineBooking(id){

await supabase
.from("bookings")
.update({
  status: "declined",
  declined_at: new Date().toISOString(),
  declined_by: null,
  remarks: "Facility unavailable"
})
.eq("id", id);

  await loadBookings();
  await renderBookingsTable();
}
reviewModal.addEventListener("click",(e)=>{

    if(e.target===reviewModal){

        closeReviewModal();

    }

});

loadBookings();
renderBookingsTable();
window.approveBooking = approveBooking;
window.declineBooking = declineBooking;
window.openReviewModal = openReviewModal;
window.closeReviewModal = closeReviewModal;
//--    <button
//        onclick="approveBooking('${booking.id}', this)"
//        class="approve-btn">
//        Approve
 //   </button>

 //   <button
 //       onclick="declineBooking('${booking.id}')"
 //       class="decline-btn">
 //       Decline
//</button>