/* =====================================================================
   Grand Azure Hotel — Hotel Management System
   script.js  |  All interactive logic for the website
   ---------------------------------------------------------------------
   What this file does:
     1.  Room data (name, price, description, image)
     2.  Page navigation (Home / Rooms / Booking / Admin)
     3.  Render room cards on the Rooms page
     4.  Fill the "Room Type" dropdown in the booking form
     5.  Live booking summary + price calculation
     6.  Form validation and saving bookings to localStorage
     7.  Booking confirmation message
     8.  Admin dashboard: statistics, table, delete, search, clear all
     9.  Small toast notifications
   ===================================================================== */


/* ===================== 1. ROOM DATA =====================
   Each room has a name, nightly price, description, image and
   a few amenity "pills" shown on the room card.
   The image uses the built-in text-to-image helper endpoint.        */
const ROOMS = [
  {
    id: "standard",
    name: "Standard Room",
    price: 80,
    description: "A cosy room with a queen bed, perfect for solo travellers and short stays.",
    amenities: ["Queen Bed", "Free Wi-Fi", "City View"],
    image: roomImage("cozy hotel standard bedroom with queen bed, warm lighting, clean modern interior")
  },
  {
    id: "deluxe",
    name: "Deluxe Room",
    price: 120,
    description: "Spacious deluxe room with a king bed, work desk and a private balcony.",
    amenities: ["King Bed", "Balcony", "Mini Bar"],
    image: roomImage("spacious hotel deluxe room with king bed, balcony window, elegant modern decor")
  },
  {
    id: "executive",
    name: "Executive Suite",
    price: 220,
    description: "Elegant suite with a separate living area and premium amenities.",
    amenities: ["Living Area", "Bathtub", "Lounge Access"],
    image: roomImage("luxury hotel executive suite living room, sofa, elegant furniture, large windows")
  },
  {
    id: "family",
    name: "Family Room",
    price: 160,
    description: "Comfortable room with two double beds, ideal for families and groups.",
    amenities: ["2 Double Beds", "Extra Space", "Kids Friendly"],
    image: roomImage("family hotel room with two double beds, bright cozy interior, wooden furniture")
  },
  {
    id: "sea-view",
    name: "Sea View Room",
    price: 180,
    description: "Wake up to stunning ocean views from your private floor-to-ceiling windows.",
    amenities: ["Ocean View", "Balcony", "King Bed"],
    image: roomImage("hotel room with ocean sea view through large window, blue water, bright sunlight")
  },
  {
    id: "presidential",
    name: "Presidential Suite",
    price: 450,
    description: "Our finest suite with panoramic views, private dining and a personal butler.",
    amenities: ["2 Bedrooms", "Private Dining", "Butler"],
    image: roomImage("opulent presidential hotel suite, luxury penthouse interior, chandelier, panoramic city view")
  }
];

/* Helper that builds a text-to-image URL for a room picture.
   encodeURIComponent makes the prompt safe for use in a URL.        */
function roomImage(prompt) {
  return "/api/ide/v1/text_to_image?prompt=" +
    encodeURIComponent(prompt + ", professional hotel photography, high quality") +
    "&image_size=landscape_4_3";
}

/* Key used to store bookings inside the browser's localStorage */
const STORAGE_KEY = "grandAzureBookings";


/* ===================== 2. SMALL HELPERS ===================== */

/* Shortcut for document.getElementById */
const $ = (id) => document.getElementById(id);

/* Format a number as a dollar amount, e.g. 240 -> "$240" */
function formatMoney(amount) {
  return "$" + Number(amount).toLocaleString("en-US");
}

/* Format an ISO date (2026-11-27) into a friendly form (27 Nov 2026) */
function formatDate(isoDate) {
  if (!isoDate) return "—";
  const d = new Date(isoDate + "T00:00:00");
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/* Show a small pop-up message at the bottom-right of the screen.
   type can be "success", "error" or "" (default dark).              */
let toastTimer = null;
function showToast(message, type = "") {
  const toast = $("toast");
  toast.textContent = message;
  toast.className = "toast show " + type;
  // Hide the toast again after 3 seconds
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.className = "toast " + type;
  }, 3000);
}

/* Load bookings array from localStorage (returns [] if nothing stored) */
function loadBookings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error("Could not read bookings:", err);
    return [];
  }
}

/* Save the given bookings array back to localStorage */
function saveBookings(bookings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
}


/* ===================== 3. PAGE NAVIGATION =====================
   Every element with a data-nav attribute switches pages.
   Pages are <section class="page"> elements with matching ids.      */
function showPage(pageId) {
  // Hide all pages, then show the requested one
  document.querySelectorAll(".page").forEach((p) => p.classList.remove("active"));
  const target = $(pageId);
  if (target) target.classList.add("active");

  // Update the active highlight in the navbar
  document.querySelectorAll(".nav-link").forEach((link) => {
    link.classList.toggle("active", link.dataset.nav === pageId);
  });

  // Close the mobile menu if it is open
  $("mainNav").classList.remove("open");

  // Refresh the admin table whenever we open the dashboard
  if (pageId === "admin") renderAdmin();

  // Scroll back to the top for a clean page change
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* Attach click handlers to anything with a data-nav attribute.
   This single handler also covers buttons (e.g. "Book Now" on the hero). */
document.addEventListener("click", (e) => {
  const trigger = e.target.closest("[data-nav]");
  if (trigger) {
    e.preventDefault();
    showPage(trigger.dataset.nav);
  }
});

/* Mobile hamburger menu toggle */
$("menuToggle").addEventListener("click", () => {
  $("mainNav").classList.toggle("open");
});


/* ===================== 4. RENDER ROOM CARDS ===================== */
function renderRooms() {
  const grid = $("roomsGrid");
  grid.innerHTML = ""; // clear before (re)drawing

  ROOMS.forEach((room) => {
    const card = document.createElement("article");
    card.className = "room-card";
    card.innerHTML = `
      <div class="room-image">
        <img src="${room.image}" alt="${room.name}" loading="lazy" />
        <div class="room-price">${formatMoney(room.price)}<span>/night</span></div>
      </div>
      <div class="room-body">
        <h3>${room.name}</h3>
        <p>${room.description}</p>
        <div class="room-pills">
          ${room.amenities.map((a) => `<span class="pill">${a}</span>`).join("")}
        </div>
        <button class="btn btn-primary" data-book="${room.id}">Book This Room</button>
      </div>
    `;
    grid.appendChild(card);
  });

  // "Book This Room" buttons: pre-select the room, then open the booking page
  grid.querySelectorAll("[data-book]").forEach((btn) => {
    btn.addEventListener("click", () => {
      $("roomType").value = btn.dataset.book;
      updateSummary();
      showPage("booking");
    });
  });
}


/* ===================== 5. FILL THE ROOM TYPE DROPDOWN ===================== */
function fillRoomSelect() {
  const select = $("roomType");
  ROOMS.forEach((room) => {
    const option = document.createElement("option");
    option.value = room.id;
    option.textContent = `${room.name} — ${formatMoney(room.price)}/night`;
    select.appendChild(option);
  });
}

/* Find a room object by its id */
function getRoomById(id) {
  return ROOMS.find((r) => r.id === id);
}


/* ===================== 6. LIVE SUMMARY & PRICE CALCULATION ===================== */

/* Work out how many nights between two date strings.
   Returns 0 if the dates are missing or the range is invalid.        */
function calculateNights(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  const diffMs = end - start;
  const nights = Math.round(diffMs / (1000 * 60 * 60 * 24));
  return nights > 0 ? nights : 0;
}

/* Update the sidebar summary and the estimated total in the form */
function updateSummary() {
  const room = getRoomById($("roomType").value);
  const nights = calculateNights($("checkIn").value, $("checkOut").value);
  const pricePerNight = room ? room.price : 0;
  const total = pricePerNight * nights;

  // Sidebar values
  $("sumRoom").textContent = room ? room.name : "—";
  $("sumPrice").textContent = formatMoney(pricePerNight);
  $("sumNights").textContent = nights;
  $("sumTotal").textContent = formatMoney(total);

  // Big total inside the form
  $("priceTotal").textContent = formatMoney(total);
}

// Recalculate whenever the user changes any relevant field
["roomType", "checkIn", "checkOut"].forEach((id) => {
  $(id).addEventListener("change", updateSummary);
});


/* ===================== 7. FORM VALIDATION & SUBMISSION ===================== */

/* Clear all error messages and invalid highlights */
function clearErrors() {
  document.querySelectorAll(".error-msg").forEach((el) => (el.textContent = ""));
  document.querySelectorAll(".form-group input, .form-group select")
    .forEach((el) => el.classList.remove("invalid"));
}

/* Show an error under a specific field */
function setError(fieldId, errorId, message) {
  $(fieldId).classList.add("invalid");
  $(errorId).textContent = message;
}

/* Validate the whole form. Returns the booking data if valid, else null. */
function validateForm() {
  clearErrors();
  let valid = true;

  const name = $("customerName").value.trim();
  const email = $("customerEmail").value.trim();
  const phone = $("customerPhone").value.trim();
  const roomId = $("roomType").value;
  const checkIn = $("checkIn").value;
  const checkOut = $("checkOut").value;
  const guests = parseInt($("guests").value, 10);
  const requests = $("specialRequests").value.trim();

  // --- Name ---
  if (name.length < 2) {
    setError("customerName", "err-name", "Please enter your full name.");
    valid = false;
  }

  // --- Email (simple pattern check) ---
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(email)) {
    setError("customerEmail", "err-email", "Please enter a valid email address.");
    valid = false;
  }

  // --- Phone (optional, but validate if provided) ---
  if (phone && phone.replace(/\D/g, "").length < 7) {
    setError("customerPhone", "err-phone", "Please enter a valid phone number.");
    valid = false;
  }

  // --- Room ---
  if (!roomId) {
    setError("roomType", "err-room", "Please select a room type.");
    valid = false;
  }

  // --- Dates ---
  if (!checkIn) {
    setError("checkIn", "err-checkin", "Please choose a check-in date.");
    valid = false;
  }
  if (!checkOut) {
    setError("checkOut", "err-checkout", "Please choose a check-out date.");
    valid = false;
  }
  // Check-out must be after check-in
  if (checkIn && checkOut && calculateNights(checkIn, checkOut) < 1) {
    setError("checkOut", "err-checkout", "Check-out must be after check-in.");
    valid = false;
  }

  // --- Guests ---
  if (!guests || guests < 1 || guests > 10) {
    setError("guests", "err-guests", "Guests must be between 1 and 10.");
    valid = false;
  }

  if (!valid) return null;

  // Build the booking object we will store
  const room = getRoomById(roomId);
  const nights = calculateNights(checkIn, checkOut);

  return {
    id: "BK" + Date.now(),          // simple unique id
    name,
    email,
    phone: phone || "—",
    roomId,
    roomName: room.name,
    pricePerNight: room.price,
    checkIn,
    checkOut,
    nights,
    guests,
    requests: requests || "None",
    total: room.price * nights,
    createdAt: new Date().toISOString()
  };
}

/* Handle the form submit */
$("bookingForm").addEventListener("submit", (e) => {
  e.preventDefault(); // stop the page from reloading

  const booking = validateForm();
  if (!booking) {
    showToast("Please fix the highlighted fields.", "error");
    return;
  }

  // Save to localStorage
  const bookings = loadBookings();
  bookings.push(booking);
  saveBookings(bookings);

  // Show the confirmation message
  showConfirmation(booking);
  showToast("Booking confirmed!", "success");

  // Reset the form for a future booking
  $("bookingForm").reset();
  updateSummary();
});


/* ===================== 8. BOOKING CONFIRMATION ===================== */
function showConfirmation(booking) {
  $("confirmName").textContent = booking.name;

  // Build a small grid of details
  const details = [
    ["Booking ID", booking.id],
    ["Room", booking.roomName],
    ["Check-in", formatDate(booking.checkIn)],
    ["Check-out", formatDate(booking.checkOut)],
    ["Nights", booking.nights],
    ["Guests", booking.guests],
    ["Email", booking.email],
    ["Total", formatMoney(booking.total)]
  ];

  $("confirmDetails").innerHTML = details
    .map(([label, value]) => `
      <div class="detail">
        <span>${label}</span>
        <strong>${value}</strong>
      </div>
    `)
    .join("");

  // Reveal the confirmation card and scroll to it
  const wrap = document.querySelector(".confirmation-wrap");
  wrap.classList.add("show");
  wrap.scrollIntoView({ behavior: "smooth", block: "center" });
}

/* "Make Another Booking" button on the confirmation card */
$("newBookingBtn").addEventListener("click", () => {
  document.querySelector(".confirmation-wrap").classList.remove("show");
  window.scrollTo({ top: 0, behavior: "smooth" });
});

/* "Clear Form" button */
$("resetFormBtn").addEventListener("click", () => {
  $("bookingForm").reset();
  clearErrors();
  updateSummary();
});


/* ===================== 9. ADMIN DASHBOARD ===================== */

/* Re-draw the stats, table and totals. Uses the current search text. */
function renderAdmin() {
  const bookings = loadBookings();
  const searchText = $("adminSearch").value.trim().toLowerCase();

  // --- Statistics (always based on ALL bookings) ---
  const totalRevenue = bookings.reduce((sum, b) => sum + b.total, 0);
  const totalGuests = bookings.reduce((sum, b) => sum + b.guests, 0);
  $("statTotal").textContent = bookings.length;
  $("statRevenue").textContent = formatMoney(totalRevenue);
  $("statGuests").textContent = totalGuests;

  // --- Filter bookings by the search box ---
  const filtered = bookings.filter((b) => {
    if (!searchText) return true;
    return (
      b.name.toLowerCase().includes(searchText) ||
      b.email.toLowerCase().includes(searchText) ||
      b.roomName.toLowerCase().includes(searchText)
    );
  });

  // --- Build the table body ---
  const tbody = $("bookingsTableBody");
  tbody.innerHTML = "";

  filtered.forEach((b) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${b.id}</td>
      <td>${b.name}</td>
      <td>${b.email}<br /><small>${b.phone}</small></td>
      <td><span class="room-tag">${b.roomName}</span></td>
      <td>${formatDate(b.checkIn)}</td>
      <td>${formatDate(b.checkOut)}</td>
      <td>${b.guests}</td>
      <td>${formatMoney(b.total)}</td>
      <td><button class="btn-delete" data-delete="${b.id}">Delete</button></td>
    `;
    tbody.appendChild(row);
  });

  // Show or hide the "no bookings" message
  $("emptyState").style.display = filtered.length === 0 ? "block" : "none";

  // Hook up the delete buttons for this render
  tbody.querySelectorAll("[data-delete]").forEach((btn) => {
    btn.addEventListener("click", () => deleteBooking(btn.dataset.delete));
  });
}

/* Delete a single booking by its id (with a confirmation prompt) */
function deleteBooking(id) {
  if (!confirm("Are you sure you want to delete this booking?")) return;

  const bookings = loadBookings().filter((b) => b.id !== id);
  saveBookings(bookings);
  renderAdmin();
  showToast("Booking deleted.", "success");
}

/* Clear every booking (with a confirmation prompt) */
$("clearAllBtn").addEventListener("click", () => {
  if (loadBookings().length === 0) {
    showToast("There are no bookings to clear.", "error");
    return;
  }
  if (!confirm("This will delete ALL bookings. Continue?")) return;

  saveBookings([]);
  renderAdmin();
  showToast("All bookings cleared.", "success");
});

/* Live search: re-render the table as the admin types */
$("adminSearch").addEventListener("input", renderAdmin);


/* ===================== 10. INITIALISE THE SITE =====================
   Runs once when the page loads.                                     */
function init() {
  renderRooms();      // draw room cards
  fillRoomSelect();   // fill the room dropdown
  updateSummary();    // set the initial totals to $0

  // Pre-fill today's date into the check-in field for convenience
  const today = new Date().toISOString().split("T")[0];
  $("checkIn").min = today;
  $("checkOut").min = today;
}

// Wait for the HTML to be ready, then set everything up
document.addEventListener("DOMContentLoaded", init);
