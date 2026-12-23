# CuraPoint Clinics — Doctor Directory, Appointment Booking & Admin Panel

A responsive multi-doctor clinic web app with a searchable doctor directory, appointment booking with live time-slot availability, and a full admin panel for managing doctors, photos and appointments. Built with HTML, CSS and vanilla JavaScript — zero external dependencies.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![GitHub Pages](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-0e7c86?style=flat)
[![Live Demo](https://img.shields.io/badge/▶_Open_Live_Demo-bgp0.github.io-0b3b4d?style=flat)](https://bgp0.github.io/clinic-booking-admin/)

![CuraPoint Clinics screenshot](screenshot.png)

## Overview

Small and mid-sized clinics often take bookings by phone, which means double-booked slots, lost patient details and no easy way to update doctor information. **CuraPoint Clinics** is a self-contained front-end application that models the complete flow in a single page:

- **Patients** browse a directory of 10 fictional specialist doctors across 6 specialties, compare fees and ratings, pick a genuinely open time slot and book in under a minute.
- **Clinic staff** sign in to an admin panel to add, edit or remove doctors (including uploading their photos), confirm/complete/cancel appointments, and see daily booking and revenue figures at a glance.

Everything runs client-side. Doctors and appointments persist in the browser's `localStorage`, so admin changes appear in the customer directory instantly and survive page reloads. All people, fees (in EGP) and appointments are fictional demo data.

## Features

### Customer side

- Doctor directory with 10 seeded doctors across Cardiology, Pediatrics, Dermatology, Orthopedics, ENT and Internal Medicine
- Live search by doctor name, specialty or spoken language
- Specialty filter and sorting by rating, fee (low→high / high→low) or years of experience
- Doctor profile modal with bio, fee, experience, languages and clinic hours
- Booking flow: pick a doctor → choose a date (today or later) → choose from generated hourly slots (10:00 AM – 7:00 PM)
- Smart slot availability: past times, deterministically pre-booked clinic slots and slots already booked through the app are all disabled
- Patient form with validation (full name, mobile number, optional reason for visit)
- Instant confirmation screen with a booking reference (e.g. `CP-XXXXXX`)
- "My appointments" list with live status (pending / confirmed / completed / cancelled) and one-click cancellation that frees the slot again
- Toast notifications for every action

### Admin side

- PIN login (demo PIN **`1234`**, shown as a hint on the login card; session kept in `sessionStorage`)
- Dashboard stats: doctors on directory, appointments today, total appointments, pending confirmations, and a revenue estimate summed from non-cancelled appointment fees
- Manage doctors: **add**, **edit** and **delete** (with confirmation) — name, specialty, fee in EGP, experience, languages and bio
- Doctor photos: upload an image from the device (read with `FileReader`, stored as a data URL), paste an image URL instead, live preview, or remove the photo to fall back to a coloured initials avatar
- Manage appointments: full list filterable by status, with **confirm / complete / cancel** actions that reflect immediately in the customer's "My appointments"
- Reset-to-default-data button that restores the seeded doctors and clears all appointments
- Every change persists in `localStorage` and re-renders the customer directory instantly

### General

- Fully responsive (phone, tablet, desktop) with no horizontal scrolling
- Zero external dependencies — no CDNs, web fonts or hotlinked images; avatars and icons are inline SVG/CSS
- All user-entered text is HTML-escaped before rendering
- Accessible labels, `aria-live` result counts and toasts, focus-visible states, Esc/backdrop modal closing, skip link, and `prefers-reduced-motion` support
- Clear fictional-demo disclaimer: no real medical advice is offered

## Live Demo

**https://bgp0.github.io/clinic-booking-admin/**

- Customer flow: search/filter the directory, open a profile, and book a visit.
- Admin flow: click **Admin** in the top bar and enter the demo PIN **`1234`**.

## Tech Stack & How It Was Built

| Layer | Technology |
| --- | --- |
| Markup | Semantic HTML5 (`index.html`) |
| Styling | Hand-written CSS3 with custom properties, Grid/Flexbox (`css/style.css`) |
| Logic | Vanilla JavaScript, no frameworks or libraries (`js/main.js`) |
| Persistence | `localStorage` (doctors + appointments), `sessionStorage` (admin session) |
| Hosting | GitHub Pages (static, main branch root) |

### Architecture

The app is a single page with three switchable views (customer, admin login, admin dashboard) plus four modal dialogs (doctor profile, booking, doctor form, confirmation). A small render layer keeps everything in sync: every mutation saves to `localStorage` and calls `renderAll()`, which re-renders the directory, the patient's appointments and — if open — the admin dashboard from the same in-memory state. Event delegation on `document` handles all dynamic buttons (book, profile, edit, delete, appointment actions), so re-rendered lists never need rebinding.

### Slot generation & conflict logic

Clinic hours are modelled as ten hourly slots (10:00–19:00). `slotState(doctorId, date, time)` decides availability in three layers:

1. **Past** — on today's date, slots at or before the current hour are disabled.
2. **Booked in-app** — any stored appointment for that doctor/date/time whose status is not `cancelled` blocks the slot; cancelling (by patient or admin) frees it again.
3. **Pre-booked by the clinic** — a stable string hash of `doctorId|date|time` marks roughly one in four slots as already taken, so the schedule looks realistic and every visitor sees the same pattern for a given day without needing a server.

The chosen slot is re-validated at submit time, so a slot taken in the meantime produces a clear error and a refreshed slot grid instead of a double booking.

### localStorage schema

| Key | Contents |
| --- | --- |
| `curapoint_doctors_v1` | Array of doctors: `id`, `name`, `specialty`, `fee` (EGP), `rating`, `reviews`, `experience`, `languages[]`, `bio`, `color`, `photo` (data URL / image URL / `""`) |
| `curapoint_appointments_v1` | Array of appointments: `id`, `ref`, `doctorId`, `doctorName`, `specialty`, `fee`, `date` (ISO), `time`, `patient`, `phone`, `reason`, `status` (`pending`/`confirmed`/`completed`/`cancelled`), `createdAt` |
| `curapoint_admin_session` (sessionStorage) | `"1"` while the admin is signed in for the tab session |

Appointments snapshot the doctor's name, specialty and fee at booking time, so editing or deleting a doctor never corrupts existing booking history.

### Key functions

- `visibleDoctors()` — search + specialty filter + sorting pipeline for the directory
- `slotState()` / `renderSlots()` — availability rules and the slot picker UI
- `openBooking()` / booking submit handler — validation, reference generation, confirmation screen
- `renderDoctors()`, `renderMine()`, `renderAdmin()` — the three render targets driven by `renderAll()`
- `openDoctorForm()` + `FileReader` handler — admin add/edit with device photo upload and preview
- `askConfirm()` — reusable confirmation dialog for deletes, cancellations and reset
- `esc()` — HTML-escaping applied to every user-supplied string before it reaches the DOM

### Responsive & accessibility

CSS Grid collapses the doctor cards and stat cards to a single column on phones; the admin table scrolls horizontally inside its card on narrow screens. Modals are labelled dialogs that close on Esc or backdrop click and return focus to the triggering button. Status is never conveyed by colour alone (each badge carries text), and animations are disabled under `prefers-reduced-motion`.

### Security note

The admin PIN is a **demo-only, client-side check** — anyone can read it in the source. It exists to demonstrate the admin workflow, not to protect real data. A production clinic system would need a real backend with authenticated staff accounts, server-side slot locking and encrypted patient records.

## Project Structure

```
clinic-booking-admin/
├── index.html        # Page structure: customer view, admin login, dashboard, modals
├── css/
│   └── style.css     # All styling (custom properties, responsive, reduced-motion)
├── js/
│   └── main.js       # State, slot logic, booking flow, admin CRUD, rendering
├── screenshot.png    # 1400×900 preview used in this README
└── README.md
```

## Getting Started

No build step and no dependencies — it is plain HTML/CSS/JS.

```bash
git clone https://github.com/bgp0/clinic-booking-admin.git
cd clinic-booking-admin
# then either open index.html directly, or serve it:
python3 -m http.server 8000
# visit http://localhost:8000
```

## Usage Guide

### As a patient

1. Use the search box, specialty filter or sort menu to find a doctor.
2. Click **Profile** for details, or **Book visit** to start booking.
3. Choose a date and one of the open (white) time slots; greyed slots are taken.
4. Enter the patient name and mobile number, add an optional reason, and confirm.
5. Note your booking reference. Your visit appears under **My appointments**, where you can cancel it — the slot becomes available again immediately.

### As clinic admin

1. Click **Admin** in the top bar and enter the demo PIN **`1234`**.
2. Review the dashboard stats, then use the **Doctors** tab to add a doctor, edit details/fees, upload or change a photo, or delete a doctor.
3. Use the **Appointments** tab to filter by status and confirm, complete or cancel bookings — patients see the new status right away.
4. **Reset to default data** (bottom of the dashboard) restores the original seeded doctors and clears all appointments on this device.

## Roadmap

- Multi-branch support with per-branch doctor schedules
- Working-days/hours configuration per doctor instead of fixed clinic hours
- SMS/email reminders and patient accounts
- Online payment of consultation fees
- A real backend (REST API + database) with authenticated staff roles and server-side double-booking protection
- Arabic RTL interface toggle

## License & Disclaimer

Released under the [MIT License](https://opensource.org/licenses/MIT).

**Disclaimer:** CuraPoint Clinics is a fictional demo. All doctors, patients, fees and appointments are invented sample data stored only in your browser. This project does not provide medical advice, diagnosis or treatment; for real health concerns, consult a qualified medical professional.
