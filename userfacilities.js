import { supabase } from './supabase.js';

// ─── State ────────────────────────────────────────────────────────────────────
const state = {
  facilities: [],
  selectedFacility: null,
  selectedDate: null,
  bookedDates: {},        // { 'YYYY-MM-DD': 'full' | 'partial' }  (month-level calendar coloring)
  dateBookings: [],        // bookings for the currently selected date, across all facilities
  equipment: {},           // { asset_tag: quantity }
  equipmentCatalog: [],    // loaded from `assets` table
  calYear: new Date().getFullYear(),
  calMonth: new Date().getMonth(),
};

const MONTHS = ['January','February','March','April','May','June','July',
                'August','September','October','November','December'];

// "14:30" / "14:30:00" -> "2:30 PM"
function formatTime(t) {
  if (!t) return '';
  const [h, m] = t.split(':');
  const hour = parseInt(h, 10);
  const period = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${m} ${period}`;
}

// Do two time ranges (HH:MM strings) overlap?
function timeRangesOverlap(startA, endA, startB, endB) {
  return startA < endB && startB < endA;
}

// ─── Bootstrap ───────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  await loadUser();
  await loadFacilities();
  await loadAssets();
  renderCalendar();
  setupSummaryBar();
  setupLogout();
});

// ─── Auth / User ─────────────────────────────────────────────────────────────
async function loadUser() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { window.location.href = 'index.html'; return; }

  const { data: profile } = await supabase
    .from('users')
    .select('full_name, photo_url')
    .eq('id', user.id)
    .single();

  if (profile) {
    const nameEl    = document.getElementById('user_name');
    const initEl    = document.getElementById('user_initial');
    const avatarEl  = document.getElementById('user_avatar');

    if (nameEl) nameEl.textContent = profile.full_name || 'Resident';
    if (initEl) initEl.textContent = (profile.full_name || 'U')[0].toUpperCase();

    if (profile.photo_url && avatarEl) {
      avatarEl.src = profile.photo_url;
      avatarEl.classList.remove('hidden');
      initEl.classList.add('hidden');
    }
  }
}

function setupLogout() {
  document.getElementById('logout_btn')?.addEventListener('click', async () => {
    await supabase.auth.signOut();
    window.location.href = 'index.html';
  });
}

// ─── Facilities ───────────────────────────────────────────────────────────────
async function loadFacilities() {
  const { data, error } = await supabase
    .from('facilities')
    .select('facilities_id, facilities_name, facilities_capacity, facilities_description, facilities_img_path, facilities_status')
    .order('facilities_name');

  if (error) { console.error('facilities:', error); return; }
  state.facilities = data || [];

  renderFacilitiesShowcase();
  renderFacilityPicker();
  await loadBookedDates();
}

function statusBadge(status) {
  if (status === 'available')
    return `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-800">Available</span>`;
  if (status === 'partial')
    return `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">Partial</span>`;
  return `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-800">Fully Booked</span>`;
}

function facilityIcon(name = '') {
  const n = name.toLowerCase();
  if (n.includes('roof'))   return 'roofing';
  if (n.includes('gym'))    return 'sports_basketball';
  return 'meeting_room';
}

function renderFacilitiesShowcase() {
  const container = document.getElementById('facilities-showcase');
  if (!container) return;

  if (!state.facilities.length) {
    container.innerHTML = `<p class="text-on-surface-variant text-sm col-span-3 text-center py-8">No facilities found.</p>`;
    return;
  }

  container.innerHTML = state.facilities.map(f => `
    <div class="group bg-surface-container-lowest rounded-xl overflow-hidden flex flex-col border border-outline-variant/10 transition-all duration-300 hover:shadow-xl">
      <div class="h-44 overflow-hidden relative bg-surface-container">
        ${f.facilities_img_path
          ? `<img src="${f.facilities_img_path}" alt="${f.facilities_name}" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"/>`
          : `<div class="w-full h-full flex items-center justify-center text-on-surface-variant/30">
               <span class="material-symbols-outlined" style="font-size:48px">${facilityIcon(f.facilities_name)}</span>
             </div>`
        }
      </div>
      <div class="p-5 flex flex-col flex-grow">
        <div class="flex items-start justify-between mb-2 gap-2">
          <h3 class="text-lg font-bold text-primary leading-tight">${f.facilities_name}</h3>
          ${statusBadge(f.facilities_status)}
        </div>
        <div class="flex items-center text-on-surface-variant mb-3 text-xs">
          <span class="material-symbols-outlined text-sm mr-1">group</span>
          <span class="font-label font-bold">${f.facilities_capacity} max</span>
        </div>
        <p class="text-on-surface-variant text-xs flex-grow leading-relaxed">${f.facilities_description || ''}</p>
      </div>
    </div>
  `).join('');
}

// ─── Booked dates (for calendar coloring) ────────────────────────────────────
async function loadBookedDates() {
  const year  = state.calYear;
  const month = state.calMonth;
  const from  = `${year}-${String(month + 1).padStart(2, '0')}-01`;
  const to    = new Date(year, month + 1, 0).toISOString().split('T')[0];

  const { data } = await supabase
    .from('bookings')
    .select('date, facility_id, status')
    .gte('date', from)
    .lte('date', to)
    .neq('status', 'cancelled');

  state.bookedDates = {};
  if (!data) return;

  const totalFacilities = state.facilities.length || 1;
  const byDate = {};
  data.forEach(b => {
    byDate[b.date] = byDate[b.date] || new Set();
    byDate[b.date].add(b.facility_id);
  });
  Object.entries(byDate).forEach(([date, ids]) => {
    state.bookedDates[date] = ids.size >= totalFacilities ? 'full' : 'partial';
  });

  renderCalendar();
}

// ─── Calendar ────────────────────────────────────────────────────────────────
function renderCalendar() {
  const titleEl = document.getElementById('cal-month-title');
  const bodyEl  = document.getElementById('cal-body');
  if (!titleEl || !bodyEl) return;

  const year  = state.calYear;
  const month = state.calMonth;
  titleEl.textContent = `${MONTHS[month]} ${year}`;

  const today      = new Date();
  const firstDay   = new Date(year, month, 1).getDay();
  const daysInMonth= new Date(year, month + 1, 0).getDate();
  const prevDays   = new Date(year, month, 0).getDate();

  let cells = [];
  for (let i = 0; i < firstDay; i++)
    cells.push({ n: prevDays - firstDay + 1 + i, type: 'other' });

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const isToday = year === today.getFullYear() && month === today.getMonth() && d === today.getDate();
    const isPast  = new Date(year, month, d) < new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const isSelected = state.selectedDate === dateStr;
    const booked  = state.bookedDates[dateStr];

    let type = 'available';
    if (isPast)       type = 'past';
    else if (booked === 'full')    type = 'full';
    else if (booked === 'partial') type = 'partial';

    cells.push({ n: d, type, isToday, isSelected, dateStr });
  }

  const totalCells = Math.ceil(cells.length / 7) * 7;
  let nextD = 1;
  while (cells.length < totalCells) cells.push({ n: nextD++, type: 'other' });

  bodyEl.innerHTML = cells.map(c => {
    if (c.type === 'other') return `<div class="aspect-square flex items-center justify-center text-outline/30 text-sm">${c.n}</div>`;

    let cls = 'aspect-square flex flex-col items-center justify-center rounded-lg text-sm font-bold cursor-pointer transition-all ';
    let dot = '';

    if (c.isSelected)       cls += 'bg-primary text-on-primary ring-2 ring-primary';
    else if (c.isToday)     cls += 'ring-2 ring-primary text-primary bg-primary-fixed/20';
    else if (c.type === 'past')    cls += 'text-outline/40 cursor-default';
    else if (c.type === 'full')    cls += 'bg-error-container/40 text-error cursor-not-allowed opacity-60';
    else if (c.type === 'partial') cls += 'bg-secondary-container/50 text-on-secondary-container hover:ring-2 ring-primary/30';
    else                           cls += 'bg-surface-container-highest hover:ring-2 ring-primary/30';

    if (c.type === 'partial') dot = `<span class="w-1 h-1 rounded-full bg-primary/40 mt-0.5"></span>`;

    const clickable = !['past','full'].includes(c.type);
    const onclick   = clickable ? `onclick="window._selectDate('${c.dateStr}')"` : '';

    return `<div class="${cls}" ${onclick}>${c.n}${dot}</div>`;
  }).join('');
}

window._selectDate = async function(dateStr) {
  state.selectedDate = dateStr;
  renderCalendar();
  updateSummary();
  await loadDateBookings(dateStr);
  renderFacilityPicker();
};

// Pulls every (non-cancelled) booking for the chosen date, across all facilities,
// so we can show per-facility time-slot availability and check for conflicts on submit.
async function loadDateBookings(dateStr) {
  const { data, error } = await supabase
    .from('bookings')
    .select('facility_id, time_start, time_end, status')
    .eq('date', dateStr)
    .neq('status', 'cancelled');

  if (error) { console.error('date bookings:', error); state.dateBookings = []; return; }
  state.dateBookings = data || [];
}

document.getElementById('cal-prev')?.addEventListener('click', async () => {
  if (state.calMonth === 0) { state.calMonth = 11; state.calYear--; }
  else state.calMonth--;
  await loadBookedDates();
});

document.getElementById('cal-next')?.addEventListener('click', async () => {
  if (state.calMonth === 11) { state.calMonth = 0; state.calYear++; }
  else state.calMonth++;
  await loadBookedDates();
});

// ─── Facility Picker (Step 2) ─────────────────────────────────────────────────
// Availability is measured per facility, for the currently selected date, by
// looking at that date's bookings (state.dateBookings) and listing any time
// ranges already taken for that facility. This doesn't block picking the
// facility outright (different times on the same day can still work) — the
// actual conflict check happens against the chosen start/end time on submit.
function renderFacilityPicker() {
  const container = document.getElementById('facility-picker');
  if (!container) return;

  container.innerHTML = state.facilities.map(f => {
    const isDisabled = f.facilities_status === 'fully_booked';

    let availabilityNote;
    if (!state.selectedDate) {
      availabilityNote = `<p class="text-[10px] text-on-surface-variant/60 mt-0.5">Pick a date to see hourly availability</p>`;
    } else {
      const bookingsForFacility = state.dateBookings.filter(b => String(b.facility_id) === String(f.facilities_id));
      if (!bookingsForFacility.length) {
        availabilityNote = `<p class="text-[10px] text-green-700 mt-0.5">Open all day on this date</p>`;
      } else {
        const ranges = bookingsForFacility
          .map(b => `${formatTime(b.time_start)}–${formatTime(b.time_end)}`)
          .join(', ');
        availabilityNote = `<p class="text-[10px] text-amber-700 mt-0.5">Already booked: ${ranges}</p>`;
      }
    }

    return `
      <label class="flex items-center gap-3 px-3 py-3 rounded-lg border border-outline-variant/20 cursor-pointer transition-all
                    ${isDisabled ? 'opacity-40 cursor-not-allowed' : 'hover:bg-surface-container'}"
             data-facility-id="${f.facilities_id}">
        <input type="radio" name="facility" value="${f.facilities_id}" ${isDisabled ? 'disabled' : ''}
               class="accent-primary" onchange="window._selectFacility('${f.facilities_id}')"/>
        <div class="flex-1 min-w-0">
          <div class="flex items-center justify-between gap-2">
            <span class="text-sm font-medium text-on-surface">${f.facilities_name}</span>
            <span class="text-xs text-on-surface-variant shrink-0">${f.facilities_capacity} pax</span>
          </div>
          ${availabilityNote}
        </div>
        ${isDisabled ? `<span class="text-[10px] font-bold text-error uppercase shrink-0">Full</span>` : ''}
      </label>
    `;
  }).join('');

  // Re-apply selection highlight + checked state after the rebuild above
  if (state.selectedFacility) {
    const sel = container.querySelector(`[data-facility-id="${state.selectedFacility.facilities_id}"]`);
    if (sel) {
      sel.classList.add('bg-primary', 'text-on-primary', 'border-primary');
      const radio = sel.querySelector('input[type="radio"]');
      if (radio) radio.checked = true;
    }
  }
}

window._selectFacility = function(id) {
  state.selectedFacility = state.facilities.find(f => String(f.facilities_id) === String(id)) || null;
  document.querySelectorAll('[data-facility-id]').forEach(el => {
    const match = el.dataset.facilityId === String(id);
    el.classList.toggle('bg-primary', match);
    el.classList.toggle('text-on-primary', match);
    el.classList.toggle('border-primary', match);
  });
  updateSummary();
};

// ─── Equipment (loaded from `assets` table) ──────────────────────────────────
const ASSET_BUCKET = 'asset-pictures';

// The bucket is private, so we can't use asset_img_path as a direct <img src>.
// Instead we exchange each stored path for a short-lived signed URL.
async function getAssetSignedUrl(path, expiresIn = 3600) {
  if (!path) return null;
  const { data, error } = await supabase
    .storage
    .from(ASSET_BUCKET)
    .createSignedUrl(path, expiresIn);

  if (error) { console.error('signed url:', path, error); return null; }
  return data?.signedUrl || null;
}

async function loadAssets() {
  const { data, error } = await supabase
    .from('assets')
    .select('asset_tag, asset_name, asset_img_path, quantity, asset_description, available_stock')
    .order('asset_name');

  if (error) { console.error('assets:', error); return; }

  const assets = data || [];

  // Resolve signed URLs in parallel, attach as `signedImgUrl` on each row
  await Promise.all(assets.map(async (eq) => {
    eq.signedImgUrl = await getAssetSignedUrl(eq.asset_img_path);
  }));

  state.equipmentCatalog = assets;
  renderEquipment();
}

function assetIcon(name = '') {
  const n = name.toLowerCase();
  if (n.includes('projector'))                       return 'videocam';
  if (n.includes('speaker') || n.includes('sound') || n.includes('pa')) return 'volume_up';
  if (n.includes('mic'))                              return 'mic';
  if (n.includes('chair'))                            return 'chair_alt';
  if (n.includes('table'))                            return 'table_bar';
  if (n.includes('light'))                             return 'light_mode';
  if (n.includes('tent') || n.includes('canopy'))     return 'cottage';
  return 'inventory_2';
}

function renderEquipment() {
  const container = document.getElementById('equipment-list');
  if (!container) return;

  if (!state.equipmentCatalog.length) {
    container.innerHTML = `<p class="text-on-surface-variant text-xs text-center py-4">No equipment available right now.</p>`;
    return;
  }

  container.innerHTML = state.equipmentCatalog.map(eq => {
    const stock      = eq.available_stock ?? 0;
    const outOfStock = stock <= 0;
    const qty        = state.equipment[eq.asset_tag] || 0;

    return `
      <div class="flex items-center justify-between p-4 bg-surface-container-lowest rounded-lg transition-colors group ${outOfStock ? 'opacity-40' : 'hover:bg-surface-container'}">
        <div class="flex items-center gap-4">
          <div class="w-10 h-10 rounded bg-surface-container-low flex items-center justify-center text-primary overflow-hidden">
            ${eq.signedImgUrl
              ? `<img src="${eq.signedImgUrl}" alt="${eq.asset_name}" class="w-full h-full object-cover"/>`
              : `<span class="material-symbols-outlined text-xl">${assetIcon(eq.asset_name)}</span>`
            }
          </div>
          <div>
            <h4 class="font-bold text-sm text-primary">${eq.asset_name}</h4>
            <p class="text-[10px] text-on-surface-variant">${outOfStock ? 'Out of stock' : `${stock} available`}</p>
          </div>
        </div>

        ${outOfStock
          ? `<span class="text-[10px] font-bold text-error uppercase">Unavailable</span>`
          : `<div class="flex items-center gap-2">
               <button onclick="window._decrementEquipment('${eq.asset_tag}')"
                       class="w-7 h-7 flex items-center justify-center rounded-full border border-outline-variant/30 text-on-surface-variant hover:bg-surface-container disabled:opacity-30 disabled:pointer-events-none"
                       ${qty === 0 ? 'disabled' : ''}
                       aria-label="Remove one ${eq.asset_name}">
                 <span class="material-symbols-outlined text-base">remove</span>
               </button>
               <span class="w-6 text-center text-sm font-bold text-primary">${qty}</span>
               <button onclick="window._incrementEquipment('${eq.asset_tag}')"
                       class="w-7 h-7 flex items-center justify-center rounded-full border border-outline-variant/30 text-on-surface-variant hover:bg-surface-container disabled:opacity-30 disabled:pointer-events-none"
                       ${qty >= stock ? 'disabled' : ''}
                       aria-label="Add one ${eq.asset_name}">
                 <span class="material-symbols-outlined text-base">add</span>
               </button>
             </div>`
        }
      </div>
    `;
  }).join('');
}

window._incrementEquipment = function(id) {
  const asset = state.equipmentCatalog.find(a => a.asset_tag === id);
  if (!asset) return;
  const stock   = asset.available_stock ?? 0;
  const current = state.equipment[id] || 0;
  if (current >= stock) return;

  state.equipment[id] = current + 1;
  renderEquipment();
  updateSummary();
};

window._decrementEquipment = function(id) {
  const current = state.equipment[id] || 0;
  if (current <= 0) return;

  const next = current - 1;
  if (next === 0) delete state.equipment[id];
  else state.equipment[id] = next;

  renderEquipment();
  updateSummary();
};

// ─── Summary Bar + Confirmation Modal ────────────────────────────────────────
function setupSummaryBar() {
  document.getElementById('proceed-btn')?.addEventListener('click', openConfirmationModal);
  document.getElementById('modal-cancel-btn')?.addEventListener('click', closeConfirmationModal);
  document.getElementById('modal-confirm-btn')?.addEventListener('click', confirmBooking);
  document.getElementById('modal-overlay')?.addEventListener('click', (e) => {
    if (e.target.id === 'modal-overlay') closeConfirmationModal();
  });
}

function closeConfirmationModal() {
  document.getElementById('modal-overlay')?.classList.add('hidden');
}

function updateSummary() {
  const dateEl  = document.getElementById('summary-date');
  const facEl   = document.getElementById('summary-facility');
  const eqEl    = document.getElementById('summary-equipment');

  if (dateEl) dateEl.textContent = state.selectedDate
    ? new Date(state.selectedDate + 'T00:00:00').toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' })
    : 'Not selected';

  if (facEl) facEl.textContent = state.selectedFacility?.facilities_name || 'Not selected';

  if (eqEl) {
    const labels = Object.entries(state.equipment)
      .map(([id, qty]) => {
        const asset = state.equipmentCatalog.find(e => e.asset_tag === id);
        return asset ? `${asset.asset_name} ×${qty}` : null;
      })
      .filter(Boolean);
    eqEl.textContent = labels.length ? labels.join(', ') : 'None';
    eqEl.classList.toggle('opacity-60', !labels.length);
    eqEl.classList.toggle('italic', !labels.length);
  }
}

// ─── Booking: validate & open modal, then confirm & submit ──────────────────
function openConfirmationModal() {
  if (!state.selectedDate || !state.selectedFacility) {
    showToast('Please select a date and facility first.', 'error');
    return;
  }

  const timeStart = document.getElementById('time-start')?.value;
  const timeEnd   = document.getElementById('time-end')?.value;

  if (!timeStart || !timeEnd) {
    showToast('Please set a start and end time.', 'error');
    return;
  }
  if (timeEnd <= timeStart) {
    showToast('End time must be after start time.', 'error');
    return;
  }

  // Measure availability: does the chosen facility already have a booking
  // on this date that overlaps the chosen time range?
  const conflict = state.dateBookings.find(b =>
    String(b.facility_id) === String(state.selectedFacility.facilities_id) &&
    timeRangesOverlap(timeStart, timeEnd, b.time_start, b.time_end)
  );
  if (conflict) {
    showToast(`${state.selectedFacility.facilities_name} is already booked ${formatTime(conflict.time_start)}–${formatTime(conflict.time_end)} on this date.`, 'error');
    return;
  }

  // Populate modal with a readable summary of what's about to be submitted
  document.getElementById('modal-date').textContent = new Date(state.selectedDate + 'T00:00:00')
    .toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  document.getElementById('modal-facility').textContent = state.selectedFacility.facilities_name;
  document.getElementById('modal-time').textContent = `${formatTime(timeStart)} – ${formatTime(timeEnd)}`;

  const eqLabels = Object.entries(state.equipment)
    .map(([id, qty]) => {
      const asset = state.equipmentCatalog.find(e => e.asset_tag === id);
      return asset ? `${asset.asset_name} ×${qty}` : null;
    })
    .filter(Boolean);
  document.getElementById('modal-equipment').textContent = eqLabels.length ? eqLabels.join(', ') : 'None';

  document.getElementById('modal-overlay')?.classList.remove('hidden');
}

async function confirmBooking() {
  const btn = document.getElementById('modal-confirm-btn');
  const timeStart = document.getElementById('time-start')?.value;
  const timeEnd   = document.getElementById('time-end')?.value;

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { window.location.href = 'index.html'; return; }

  btn.textContent = 'Submitting...';
  btn.disabled = true;

  const equipmentPayload = Object.entries(state.equipment)
    .map(([asset_tag, quantity]) => ({ asset_tag, quantity }));

  const { error } = await supabase.from('bookings').insert({
    facility_id: state.selectedFacility.facilities_id,
    user_id:     user.id,
    date:        state.selectedDate,
    time_start:  timeStart,
    time_end:    timeEnd,
    equipment:   equipmentPayload,
    status:      'pending',
  });

  if (error) {
    console.error('booking insert:', error);
    showToast('Something went wrong. Please try again.', 'error');
    btn.textContent = 'Confirm & Submit';
    btn.disabled = false;
    return;
  }

  // Reload the whole page so every input/selection resets cleanly
  window.location.reload();
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function showToast(message, type = 'success') {
  const existing = document.getElementById('toast-msg');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.id = 'toast-msg';
  const bg = type === 'success' ? 'bg-primary' : 'bg-error';
  toast.className = `fixed bottom-6 left-1/2 -translate-x-1/2 z-[99] ${bg} text-white px-6 py-3 rounded-full text-sm font-semibold shadow-lg transition-all`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}