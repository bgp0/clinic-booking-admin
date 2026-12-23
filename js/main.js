"use strict";
/* CuraPoint Clinics — fictional demo. All data lives in localStorage on this device. */

var DOCTORS_KEY = "curapoint_doctors_v1";
var APPTS_KEY = "curapoint_appointments_v1";
var SESSION_KEY = "curapoint_admin_session";
var ADMIN_PIN = "1234"; // Demo-only, client-side. Never use a PIN like this for real security.
var SLOT_TIMES = ["10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"];

var DEFAULT_DOCTORS = [
  { id: "d1", name: "Dr. Layla Mansour", specialty: "Cardiology", fee: 700, rating: 4.9, reviews: 412, experience: 16, languages: ["Arabic", "English"], color: "#0e7c86", photo: "", bio: "Consultant cardiologist focused on preventive heart care, hypertension management and echocardiography for adults of all ages." },
  { id: "d2", name: "Dr. Omar El-Sherif", specialty: "Cardiology", fee: 550, rating: 4.7, reviews: 268, experience: 11, languages: ["Arabic", "English"], color: "#17557e", photo: "", bio: "Cardiologist with a special interest in chest-pain assessment, ECG interpretation and long-term follow-up after cardiac events." },
  { id: "d3", name: "Dr. Sara Nabil", specialty: "Pediatrics", fee: 450, rating: 4.9, reviews: 531, experience: 12, languages: ["Arabic", "English", "French"], color: "#c2507a", photo: "", bio: "Pediatrician covering newborn care, vaccinations, growth tracking and common childhood illnesses with a gentle, parent-first approach." },
  { id: "d4", name: "Dr. Karim Adel", specialty: "Pediatrics", fee: 380, rating: 4.6, reviews: 197, experience: 8, languages: ["Arabic"], color: "#7a5fc0", photo: "", bio: "Pediatric specialist for infants and school-age children, including nutrition guidance and developmental screening." },
  { id: "d5", name: "Dr. Nour El-Din Hassan", specialty: "Dermatology", fee: 500, rating: 4.8, reviews: 344, experience: 13, languages: ["Arabic", "English"], color: "#b97a1d", photo: "", bio: "Dermatologist treating acne, eczema, hair and nail disorders, with medical and cosmetic skin-care plans tailored to each patient." },
  { id: "d6", name: "Dr. Mariam Fathy", specialty: "Dermatology", fee: 420, rating: 4.7, reviews: 229, experience: 9, languages: ["Arabic", "English"], color: "#1d9d74", photo: "", bio: "Dermatology specialist focused on sensitive skin, pigmentation and evidence-based daily skin routines." },
  { id: "d7", name: "Dr. Tarek Aziz", specialty: "Orthopedics", fee: 650, rating: 4.8, reviews: 389, experience: 18, languages: ["Arabic", "English", "German"], color: "#3c5a78", photo: "", bio: "Orthopedic consultant for sports injuries, joint pain and fracture follow-up, emphasising physiotherapy before surgery where possible." },
  { id: "d8", name: "Dr. Heba Samir", specialty: "ENT", fee: 480, rating: 4.7, reviews: 256, experience: 10, languages: ["Arabic", "English"], color: "#8a4f9e", photo: "", bio: "Ear, nose and throat specialist covering sinus problems, hearing checks, tonsil issues and voice disorders for adults and children." },
  { id: "d9", name: "Dr. Youssef Ramy", specialty: "Internal Medicine", fee: 400, rating: 4.8, reviews: 476, experience: 14, languages: ["Arabic", "English"], color: "#0a5f68", photo: "", bio: "Internal medicine consultant managing diabetes, thyroid and digestive conditions, plus full annual health check-ups." },
  { id: "d10", name: "Dr. Dina Khalil", specialty: "Internal Medicine", fee: 350, rating: 4.6, reviews: 183, experience: 7, languages: ["Arabic"], color: "#a34a3c", photo: "", bio: "Internal medicine specialist with a focus on lifestyle medicine, weight management and chronic-disease prevention." }
];

/* ---------- storage ---------- */
function load(key, fallback) {
  try {
    var raw = localStorage.getItem(key);
    if (!raw) return JSON.parse(JSON.stringify(fallback));
    var parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : JSON.parse(JSON.stringify(fallback));
  } catch (e) { return JSON.parse(JSON.stringify(fallback)); }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch (e) { toast("Storage is full — a large photo may not have saved.", true); return false; }
}

var doctors = load(DOCTORS_KEY, DEFAULT_DOCTORS);
var appointments = load(APPTS_KEY, []);

/* ---------- helpers ---------- */
function $(id) { return document.getElementById(id); }
function esc(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function money(n) { return "EGP " + Number(n || 0).toLocaleString("en-EG"); }
function initials(name) {
  var parts = String(name || "?").replace(/^Dr\.?\s+/i, "").trim().split(/\s+/);
  return ((parts[0] || "?")[0] + (parts[1] ? parts[1][0] : "")).toUpperCase();
}
function todayISO() {
  var d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function prettyDate(iso) {
  var d = new Date(iso + "T00:00:00");
  if (isNaN(d)) return iso;
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}
function prettyTime(t) {
  var h = parseInt(t, 10);
  var suffix = h >= 12 ? "PM" : "AM";
  var hour = h % 12 === 0 ? 12 : h % 12;
  return hour + ":00 " + suffix;
}
function findDoctor(id) { return doctors.find(function (d) { return d.id === id; }); }
function uid(prefix) { return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

function avatarHTML(doctor, cls) {
  if (doctor.photo) return '<span class="avatar ' + (cls || "") + '"><img src="' + esc(doctor.photo) + '" alt="Photo of ' + esc(doctor.name) + '"></span>';
  return '<span class="avatar ' + (cls || "") + '" style="background:linear-gradient(135deg,' + esc(doctor.color || "#0e7c86") + ',#0b3b4d)" aria-hidden="true">' + esc(initials(doctor.name)) + "</span>";
}

function toast(message, isError) {
  var el = document.createElement("div");
  el.className = "toast" + (isError ? " is-error" : "");
  el.textContent = message;
  $("toastStack").appendChild(el);
  setTimeout(function () { el.remove(); }, 4200);
}

/* ---------- slot logic ----------
   A slot is unavailable when:
   1. it is in the past (today only), or
   2. it is deterministically "pre-booked" by the clinic (stable hash of
      doctor + date + time, so every visitor sees the same pattern), or
   3. a real appointment made in this app occupies it (status not cancelled). */
function hashCode(str) {
  var h = 0;
  for (var i = 0; i < str.length; i++) { h = ((h << 5) - h + str.charCodeAt(i)) | 0; }
  return Math.abs(h);
}
function slotState(doctorId, dateISO, time) {
  if (dateISO === todayISO()) {
    var now = new Date();
    if (parseInt(time, 10) <= now.getHours()) return "past";
  }
  var taken = appointments.some(function (a) {
    return a.doctorId === doctorId && a.date === dateISO && a.time === time && a.status !== "cancelled";
  });
  if (taken) return "booked";
  if (hashCode(doctorId + "|" + dateISO + "|" + time) % 4 === 0) return "booked";
  return "free";
}

/* ---------- view switching ---------- */
function showView(name) {
  $("viewCustomer").hidden = name !== "customer";
  $("viewAdminLogin").hidden = name !== "login";
  $("viewAdmin").hidden = name !== "admin";
  $("navCustomer").classList.toggle("is-active", name === "customer");
  $("navAdmin").classList.toggle("is-active", name === "login" || name === "admin");
  if (name !== "customer") $("navMine").classList.remove("is-active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function isAdmin() { return sessionStorage.getItem(SESSION_KEY) === "1"; }

$("navCustomer").addEventListener("click", function () { showView("customer"); });
$("brandHome").addEventListener("click", function (e) { e.preventDefault(); showView("customer"); });
$("navMine").addEventListener("click", function () {
  showView("customer");
  setTimeout(function () { $("mineHead").scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
});
$("navAdmin").addEventListener("click", function () {
  showView(isAdmin() ? "admin" : "login");
  if (isAdmin()) renderAdmin(); else setTimeout(function () { $("pinInput").focus(); }, 60);
});
document.querySelectorAll("[data-back-customer]").forEach(function (btn) {
  btn.addEventListener("click", function () { showView("customer"); });
});

/* ---------- customer: directory ---------- */
function visibleDoctors() {
  var q = $("searchInput").value.trim().toLowerCase();
  var spec = $("specialtyFilter").value;
  var sort = $("sortSelect").value;
  var list = doctors.filter(function (d) {
    if (spec !== "all" && d.specialty !== spec) return false;
    if (!q) return true;
    var hay = (d.name + " " + d.specialty + " " + (d.languages || []).join(" ")).toLowerCase();
    return hay.indexOf(q) !== -1;
  });
  list.sort(function (a, b) {
    if (sort === "fee-asc") return a.fee - b.fee;
    if (sort === "fee-desc") return b.fee - a.fee;
    if (sort === "experience") return b.experience - a.experience;
    return (b.rating || 0) - (a.rating || 0);
  });
  return list;
}

function renderDoctors() {
  var list = visibleDoctors();
  $("doctorGrid").innerHTML = list.map(function (d) {
    return '<article class="doctor-card">' +
      '<div class="doctor-top">' + avatarHTML(d) +
        '<div><h3 class="doctor-name">' + esc(d.name) + '</h3>' +
        '<span class="specialty-tag">' + esc(d.specialty) + '</span>' +
        '<div class="rating" aria-label="Rated ' + esc(d.rating) + ' out of 5">★ ' + esc(d.rating) +
        ' <small>(' + esc(d.reviews) + ' reviews)</small></div></div></div>' +
      '<div class="doctor-meta"><span>🩺 ' + esc(d.experience) + ' yrs experience</span><span>🌐 ' + esc((d.languages || []).join(", ")) + "</span></div>" +
      '<p class="doctor-bio">' + esc(d.bio) + "</p>" +
      '<div class="doctor-foot"><div class="fee"><strong>' + money(d.fee) + "</strong> <span>/ visit</span></div>" +
      '<div class="doctor-actions"><button type="button" class="btn btn-ghost btn-small" data-detail="' + esc(d.id) + '">Profile</button>' +
      '<button type="button" class="btn btn-primary btn-small" data-book="' + esc(d.id) + '">Book visit</button></div></div>' +
      "</article>";
  }).join("");
  $("doctorEmpty").hidden = list.length > 0;
  $("resultCount").textContent = list.length + (list.length === 1 ? " doctor" : " doctors") + " available";
  $("statDoctors").textContent = doctors.length;
  $("statBooked").textContent = appointments.filter(function (a) { return a.status !== "cancelled"; }).length;
}
["searchInput", "specialtyFilter", "sortSelect"].forEach(function (id) {
  $(id).addEventListener("input", renderDoctors);
  $(id).addEventListener("change", renderDoctors);
});
$("clearFilters").addEventListener("click", function () {
  $("searchInput").value = ""; $("specialtyFilter").value = "all"; renderDoctors();
});

/* ---------- modals (shared open/close, Esc, backdrop) ---------- */
var lastFocused = null;
function openModal(id) {
  lastFocused = document.activeElement;
  $(id).hidden = false;
  var first = $(id).querySelector("input, select, textarea, button:not(.modal-close)");
  if (first) setTimeout(function () { first.focus(); }, 40);
}
function closeModal(el) {
  el.hidden = true;
  if (lastFocused && lastFocused.focus) lastFocused.focus();
}
document.querySelectorAll(".modal-backdrop").forEach(function (backdrop) {
  backdrop.addEventListener("click", function (e) {
    if (e.target === backdrop || e.target.closest("[data-close]")) closeModal(backdrop);
  });
});
document.addEventListener("keydown", function (e) {
  if (e.key !== "Escape") return;
  document.querySelectorAll(".modal-backdrop:not([hidden])").forEach(closeModal);
});

/* ---------- doctor detail ---------- */
function openDetail(id) {
  var d = findDoctor(id);
  if (!d) return;
  $("detailContent").innerHTML =
    '<div class="detail-head">' + avatarHTML(d) +
      '<div><h2 id="detailTitle">' + esc(d.name) + '</h2><span class="specialty-tag">' + esc(d.specialty) + "</span>" +
      '<div class="rating">★ ' + esc(d.rating) + " <small>(" + esc(d.reviews) + " patient reviews)</small></div></div></div>" +
    "<p>" + esc(d.bio) + "</p>" +
    '<div class="detail-facts">' +
      "<div><strong>" + money(d.fee) + "</strong><span>Consultation fee</span></div>" +
      "<div><strong>" + esc(d.experience) + " years</strong><span>Experience</span></div>" +
      "<div><strong>" + esc((d.languages || []).join(", ")) + "</strong><span>Languages</span></div>" +
      "<div><strong>10 AM – 8 PM</strong><span>Daily hours</span></div>" +
    "</div>" +
    '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-close>Close</button>' +
    '<button type="button" class="btn btn-primary" data-book="' + esc(d.id) + '">Book a visit</button></div>';
  openModal("detailModal");
}

/* ---------- booking ---------- */
var bookingDoctorId = null;
var selectedSlot = null;

function openBooking(id) {
  var d = findDoctor(id);
  if (!d) return;
  bookingDoctorId = id;
  selectedSlot = null;
  closeModal($("detailModal"));
  $("bookingDoctor").innerHTML = '<div class="booking-doctor">' + avatarHTML(d, "avatar-sm") +
    "<div><strong>" + esc(d.name) + "</strong><br><span class=\"hint\">" + esc(d.specialty) + " · " + money(d.fee) + " per visit</span></div></div>";
  var dateInput = $("bkDate");
  dateInput.min = todayISO();
  if (!dateInput.value || dateInput.value < todayISO()) dateInput.value = todayISO();
  $("bookingForm").hidden = false;
  $("bookingSuccess").hidden = true;
  $("bookingError").hidden = true;
  renderSlots();
  openModal("bookingModal");
}

function renderSlots() {
  var date = $("bkDate").value;
  selectedSlot = null;
  if (!date) { $("slotGrid").innerHTML = ""; $("slotHint").textContent = "Pick a date first."; return; }
  var free = 0;
  $("slotGrid").innerHTML = SLOT_TIMES.map(function (t) {
    var state = slotState(bookingDoctorId, date, t);
    if (state === "free") free++;
    var label = prettyTime(t) + (state === "booked" ? " (booked)" : state === "past" ? " (past)" : "");
    return '<button type="button" class="slot" data-slot="' + t + '" ' + (state !== "free" ? "disabled" : "") +
      ' aria-label="' + esc(label) + '">' + prettyTime(t) + "</button>";
  }).join("");
  $("slotHint").textContent = free === 0
    ? "No open slots on this date — please try another day."
    : free + " open slot" + (free === 1 ? "" : "s") + " on " + prettyDate(date) + ". Greyed times are already booked.";
}
$("bkDate").addEventListener("change", renderSlots);
$("slotGrid").addEventListener("click", function (e) {
  var btn = e.target.closest("[data-slot]");
  if (!btn || btn.disabled) return;
  selectedSlot = btn.getAttribute("data-slot");
  document.querySelectorAll("#slotGrid .slot").forEach(function (s) {
    s.classList.toggle("is-selected", s === btn);
    s.setAttribute("aria-pressed", s === btn ? "true" : "false");
  });
});

$("bookingForm").addEventListener("submit", function (e) {
  e.preventDefault();
  var d = findDoctor(bookingDoctorId);
  var date = $("bkDate").value;
  var name = $("bkName").value.trim();
  var phone = $("bkPhone").value.trim();
  var reason = $("bkReason").value.trim();
  var error = "";
  if (!d) error = "This doctor is no longer available.";
  else if (!date || date < todayISO()) error = "Please choose a visit date from today onwards.";
  else if (!selectedSlot) error = "Please choose an available time slot.";
  else if (slotState(d.id, date, selectedSlot) !== "free") error = "That slot was just taken — please pick another time.";
  else if (name.length < 3) error = "Please enter the patient's full name.";
  else if (!/^[+\d][\d\s-]{7,}$/.test(phone)) error = "Please enter a valid mobile number.";
  if (error) {
    var box = $("bookingError");
    box.textContent = error; box.hidden = false;
    if (error.indexOf("just taken") !== -1) renderSlots();
    return;
  }
  var appt = {
    id: uid("a"), ref: "CP-" + Math.random().toString(36).slice(2, 8).toUpperCase(),
    doctorId: d.id, doctorName: d.name, specialty: d.specialty, fee: d.fee,
    date: date, time: selectedSlot, patient: name, phone: phone, reason: reason,
    status: "pending", createdAt: new Date().toISOString()
  };
  appointments.push(appt);
  save(APPTS_KEY, appointments);
  $("bookingForm").hidden = true;
  var success = $("bookingSuccess");
  success.hidden = false;
  success.innerHTML =
    '<div class="success-box"><div class="success-check" aria-hidden="true">' +
    '<svg viewBox="0 0 40 40" width="36" height="36"><path d="M9 21l8 8L31 12" fill="none" stroke="#1d9d74" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>' +
    "<h3>Appointment requested</h3><p>The clinic will confirm shortly. Show this reference at reception.</p>" +
    '<div class="success-ref"><p><strong>Reference:</strong> ' + esc(appt.ref) + "</p>" +
    "<p><strong>Doctor:</strong> " + esc(appt.doctorName) + " (" + esc(appt.specialty) + ")</p>" +
    "<p><strong>When:</strong> " + esc(prettyDate(appt.date)) + " at " + esc(prettyTime(appt.time)) + "</p>" +
    "<p><strong>Patient:</strong> " + esc(appt.patient) + " · " + esc(appt.phone) + "</p>" +
    "<p><strong>Fee:</strong> " + money(appt.fee) + " (pay at the clinic)</p></div>" +
    '<button type="button" class="btn btn-primary" data-close>Done</button></div>';
  renderAll();
  toast("Appointment booked with " + d.name + " — ref " + appt.ref);
});

/* ---------- my appointments ---------- */
function apptCardHTML(a, admin) {
  var actions = "";
  if (admin) {
    if (a.status === "pending") actions += '<button type="button" class="btn btn-primary btn-small" data-appt-action="confirmed" data-appt="' + esc(a.id) + '">Confirm</button>';
    if (a.status === "pending" || a.status === "confirmed") {
      actions += '<button type="button" class="btn btn-ghost btn-small" data-appt-action="completed" data-appt="' + esc(a.id) + '">Complete</button>';
      actions += '<button type="button" class="btn btn-ghost btn-small" data-appt-action="cancelled" data-appt="' + esc(a.id) + '">Cancel</button>';
    }
  } else if (a.status === "pending" || a.status === "confirmed") {
    actions = '<button type="button" class="btn btn-ghost btn-small" data-cancel-mine="' + esc(a.id) + '">Cancel appointment</button>';
  }
  return '<article class="appt-card is-' + esc(a.status) + '">' +
    '<div class="appt-when"><strong>' + esc(prettyTime(a.time)) + "</strong><span>" + esc(prettyDate(a.date)) + "</span></div>" +
    '<div class="appt-main"><h3>' + esc(a.doctorName) + ' <span class="status status-' + esc(a.status) + '">' + esc(a.status) + "</span></h3>" +
    "<p>" + esc(a.specialty) + " · Patient: " + esc(a.patient) + " · " + esc(a.phone) + " · " + money(a.fee) + "</p>" +
    (a.reason ? "<p>Reason: " + esc(a.reason) + "</p>" : "") +
    '<p class="ref">Ref ' + esc(a.ref) + "</p></div>" +
    (actions ? '<div class="appt-actions">' + actions + "</div>" : "") +
    "</article>";
}
function sortedAppointments(list) {
  return list.slice().sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); });
}
function renderMine() {
  var list = sortedAppointments(appointments);
  $("myAppointments").innerHTML = '<div class="appt-list">' + list.map(function (a) { return apptCardHTML(a, false); }).join("") + "</div>";
  $("mineEmpty").hidden = list.length > 0;
  $("mineCount").textContent = appointments.filter(function (a) { return a.status === "pending" || a.status === "confirmed"; }).length;
}

/* ---------- confirm dialog ---------- */
var confirmCallback = null;
function askConfirm(title, text, okLabel, callback) {
  $("confirmTitle").textContent = title;
  $("confirmText").textContent = text;
  $("confirmOk").textContent = okLabel;
  confirmCallback = callback;
  openModal("confirmModal");
}
$("confirmCancel").addEventListener("click", function () { closeModal($("confirmModal")); confirmCallback = null; });
$("confirmOk").addEventListener("click", function () {
  closeModal($("confirmModal"));
  if (confirmCallback) confirmCallback();
  confirmCallback = null;
});

/* ---------- admin: login ---------- */
$("loginForm").addEventListener("submit", function (e) {
  e.preventDefault();
  if ($("pinInput").value.trim() === ADMIN_PIN) {
    sessionStorage.setItem(SESSION_KEY, "1");
    $("pinInput").value = "";
    $("loginError").hidden = true;
    showView("admin");
    renderAdmin();
    toast("Welcome to the admin panel.");
  } else {
    $("loginError").hidden = false;
  }
});
$("logoutBtn").addEventListener("click", function () {
  sessionStorage.removeItem(SESSION_KEY);
  showView("customer");
  toast("Logged out of admin.");
});

/* ---------- admin: dashboard ---------- */
function renderAdmin() {
  var today = todayISO();
  var active = appointments.filter(function (a) { return a.status !== "cancelled"; });
  var revenue = active.reduce(function (sum, a) { return sum + Number(a.fee || 0); }, 0);
  var stats = [
    { value: doctors.length, label: "Doctors on directory" },
    { value: appointments.filter(function (a) { return a.date === today && a.status !== "cancelled"; }).length, label: "Appointments today" },
    { value: appointments.length, label: "Total appointments" },
    { value: appointments.filter(function (a) { return a.status === "pending"; }).length, label: "Pending confirmation" },
    { value: money(revenue), label: "Revenue estimate (non-cancelled fees)", accent: true }
  ];
  $("adminStats").innerHTML = stats.map(function (s) {
    return '<div class="stat-card' + (s.accent ? " accent" : "") + '"><strong>' + esc(s.value) + "</strong><span>" + esc(s.label) + "</span></div>";
  }).join("");
  $("adminApptCount").textContent = appointments.filter(function (a) { return a.status === "pending"; }).length;

  $("adminDoctorBody").innerHTML = doctors.map(function (d) {
    return "<tr><td><div class=\"cell-doctor\">" + avatarHTML(d, "avatar-sm") +
      "<div><strong>" + esc(d.name) + "</strong><small>" + esc((d.languages || []).join(", ")) + "</small></div></div></td>" +
      "<td>" + esc(d.specialty) + "</td><td>" + money(d.fee) + "</td><td>" + esc(d.experience) + " yrs</td>" +
      "<td>★ " + esc(d.rating) + "</td>" +
      '<td><div class="row-actions"><button type="button" class="btn btn-ghost btn-small" data-edit-doctor="' + esc(d.id) + '">Edit</button>' +
      '<button type="button" class="btn btn-ghost btn-small" data-delete-doctor="' + esc(d.id) + '">Delete</button></div></td></tr>';
  }).join("");

  var filter = $("apptStatusFilter").value;
  var list = sortedAppointments(appointments).filter(function (a) { return filter === "all" || a.status === filter; });
  $("adminAppointments").innerHTML = '<div class="appt-list">' + list.map(function (a) { return apptCardHTML(a, true); }).join("") + "</div>";
  $("adminApptEmpty").hidden = list.length > 0;
}
$("apptStatusFilter").addEventListener("change", renderAdmin);

$("tabDoctors").addEventListener("click", function () { setAdminTab(true); });
$("tabAppointments").addEventListener("click", function () { setAdminTab(false); });
function setAdminTab(doctorsTab) {
  $("adminDoctorsPanel").hidden = !doctorsTab;
  $("adminAppointmentsPanel").hidden = doctorsTab;
  $("tabDoctors").classList.toggle("is-active", doctorsTab);
  $("tabAppointments").classList.toggle("is-active", !doctorsTab);
  $("tabDoctors").setAttribute("aria-selected", doctorsTab ? "true" : "false");
  $("tabAppointments").setAttribute("aria-selected", doctorsTab ? "false" : "true");
}

/* ---------- admin: doctor add/edit + photo ---------- */
var editingDoctorId = null;
var pendingPhoto = "";

function renderPhotoPreview() {
  var name = $("dfName").value.trim() || "New Doctor";
  $("photoPreview").innerHTML = pendingPhoto
    ? '<img src="' + esc(pendingPhoto) + '" alt="Doctor photo preview">'
    : esc(initials(name));
}
function openDoctorForm(id) {
  editingDoctorId = id || null;
  var d = id ? findDoctor(id) : null;
  $("doctorFormTitle").textContent = d ? "Edit doctor" : "Add doctor";
  $("dfName").value = d ? d.name : "";
  $("dfSpecialty").value = d ? d.specialty : "Cardiology";
  $("dfFee").value = d ? d.fee : "";
  $("dfExperience").value = d ? d.experience : "";
  $("dfLanguages").value = d ? (d.languages || []).join(", ") : "Arabic, English";
  $("dfBio").value = d ? d.bio : "";
  $("dfPhotoUrl").value = d && /^https?:/i.test(d.photo || "") ? d.photo : "";
  $("dfPhotoFile").value = "";
  pendingPhoto = d ? (d.photo || "") : "";
  $("doctorFormError").hidden = true;
  renderPhotoPreview();
  openModal("doctorFormModal");
}
$("addDoctorBtn").addEventListener("click", function () { openDoctorForm(null); });
$("dfName").addEventListener("input", renderPhotoPreview);
$("dfPhotoFile").addEventListener("change", function (e) {
  var file = e.target.files && e.target.files[0];
  if (!file) return;
  if (!/^image\//.test(file.type)) { toast("Please choose an image file.", true); return; }
  var reader = new FileReader();
  reader.onload = function () {
    pendingPhoto = String(reader.result || "");
    $("dfPhotoUrl").value = "";
    renderPhotoPreview();
    toast("Photo ready — save the doctor to publish it.");
  };
  reader.onerror = function () { toast("Could not read that image.", true); };
  reader.readAsDataURL(file);
});
$("dfPhotoUrl").addEventListener("input", function () {
  var url = $("dfPhotoUrl").value.trim();
  if (url) { pendingPhoto = url; renderPhotoPreview(); }
});
$("removePhotoBtn").addEventListener("click", function () {
  pendingPhoto = "";
  $("dfPhotoUrl").value = "";
  $("dfPhotoFile").value = "";
  renderPhotoPreview();
});

$("doctorForm").addEventListener("submit", function (e) {
  e.preventDefault();
  var name = $("dfName").value.trim();
  var fee = Number($("dfFee").value);
  var experience = Number($("dfExperience").value);
  var error = "";
  if (name.length < 3) error = "Please enter the doctor's full name.";
  else if (!isFinite(fee) || fee < 0 || $("dfFee").value === "") error = "Please enter a valid consultation fee in EGP.";
  else if (!isFinite(experience) || experience < 0 || experience > 60 || $("dfExperience").value === "") error = "Please enter years of experience (0–60).";
  if (error) { var box = $("doctorFormError"); box.textContent = error; box.hidden = false; return; }

  var data = {
    name: name,
    specialty: $("dfSpecialty").value,
    fee: Math.round(fee),
    experience: Math.round(experience),
    languages: $("dfLanguages").value.split(",").map(function (s) { return s.trim(); }).filter(Boolean),
    bio: $("dfBio").value.trim() || "Specialist at CuraPoint Clinics.",
    photo: pendingPhoto
  };
  if (editingDoctorId) {
    var existing = findDoctor(editingDoctorId);
    if (existing) Object.assign(existing, data);
    toast(name + " updated — live in the directory now.");
  } else {
    var palette = ["#0e7c86", "#17557e", "#c2507a", "#7a5fc0", "#1d9d74", "#b97a1d"];
    doctors.push(Object.assign({
      id: uid("d"), rating: 5.0, reviews: 0,
      color: palette[doctors.length % palette.length]
    }, data));
    toast(name + " added to the directory.");
  }
  save(DOCTORS_KEY, doctors);
  closeModal($("doctorFormModal"));
  renderAll();
});

/* ---------- global click actions ---------- */
document.addEventListener("click", function (e) {
  var book = e.target.closest("[data-book]");
  if (book) { openBooking(book.getAttribute("data-book")); return; }
  var detail = e.target.closest("[data-detail]");
  if (detail) { openDetail(detail.getAttribute("data-detail")); return; }
  var edit = e.target.closest("[data-edit-doctor]");
  if (edit) { openDoctorForm(edit.getAttribute("data-edit-doctor")); return; }
  var del = e.target.closest("[data-delete-doctor]");
  if (del) {
    var doctor = findDoctor(del.getAttribute("data-delete-doctor"));
    if (!doctor) return;
    askConfirm("Delete this doctor?",
      doctor.name + " will be removed from the directory immediately. Existing appointments keep their booking details.",
      "Yes, delete", function () {
        doctors = doctors.filter(function (d) { return d.id !== doctor.id; });
        save(DOCTORS_KEY, doctors);
        renderAll();
        toast(doctor.name + " deleted.");
      });
    return;
  }
  var cancelMine = e.target.closest("[data-cancel-mine]");
  if (cancelMine) {
    var mine = appointments.find(function (a) { return a.id === cancelMine.getAttribute("data-cancel-mine"); });
    if (!mine) return;
    askConfirm("Cancel this appointment?",
      "Your visit with " + mine.doctorName + " on " + prettyDate(mine.date) + " at " + prettyTime(mine.time) + " will be cancelled and the slot freed.",
      "Yes, cancel it", function () {
        mine.status = "cancelled";
        save(APPTS_KEY, appointments);
        renderAll();
        toast("Appointment cancelled — the slot is open again.");
      });
    return;
  }
  var action = e.target.closest("[data-appt-action]");
  if (action) {
    var appt = appointments.find(function (a) { return a.id === action.getAttribute("data-appt"); });
    if (!appt) return;
    appt.status = action.getAttribute("data-appt-action");
    save(APPTS_KEY, appointments);
    renderAll();
    toast("Appointment " + appt.ref + " marked " + appt.status + ".");
  }
});

$("resetBtn").addEventListener("click", function () {
  askConfirm("Reset all demo data?",
    "This restores the default doctors and permanently clears every appointment and photo stored on this device.",
    "Yes, reset everything", function () {
      doctors = JSON.parse(JSON.stringify(DEFAULT_DOCTORS));
      appointments = [];
      save(DOCTORS_KEY, doctors);
      save(APPTS_KEY, appointments);
      renderAll();
      toast("Demo data reset to defaults.");
    });
});

/* ---------- init ---------- */
function renderAll() {
  renderDoctors();
  renderMine();
  if (!$("viewAdmin").hidden) renderAdmin();
}
renderAll();
