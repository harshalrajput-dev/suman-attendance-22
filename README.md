# Suman High School - 22 (English Medium) — Smart Attendance System

A luxury dark-mode, mobile-first **Smart School Attendance Management System** for **Suman High School - 22 (English Medium), Surat** (SMC).

**Principal:** Shivkumar Siddappa Biradar  
**Academic Year:** 2026–27

## Features
- **Dashboard (All):** School branding, KPIs (4 classes / 123 boys / 120 girls / 243 students), live today's per-class status, one-click **Copy WhatsApp Report**, and one-click **Seed Data** for Firestore.
- **Class Attendance (9A, 9B, 10A, 10B):** Date picker, roll-number grid (green=present, red=absent toggle), quick search, save to Firestore, edit/update support.
- **History / Principal View:** Date-wise records from Firestore, per-class absent roll numbers, grand totals, A4-friendly **Print / Export Summary**.
- **Student Names:** Modal to add/update student name & gender per roll number (saved in Firestore).
- **Mobile/APK ready:** Responsive UI (320px+), safe-area support, no backend/port dependency.

## Class & Teacher Mapping
| Class | Class Teacher     | Boys | Girls | Total |
|------:|-------------------|-----:|------:|------:|
| 9A    | Jayshree Ma'am    | 32   | 33    | 65    |
| 9B    | Sejal Ma'am       | 33   | 35    | 68    |
| 10A   | Shailesh Sir    | 25   | 27    | 52    |
| 10B   | Praful Sir        | 33   | 25    | 58    |
| **Total** |                | **123** | **120** | **243** |

## Tech Stack
- **Frontend:** React + Vite + Tailwind CSS + Lucide Icons + React Router
- **Database:** Firebase Firestore (direct from client, no Express/MongoDB backend required)

## Firebase
Config is set in `client/src/firebase.js` (project: `suman-attendance-22`) and exports `db`.

### Firestore collections
- `students` docs (auto-id like `9A_1`): `{ className, rollNumber, name, gender }`
- `attendance` docs (id `${date}_${className}`): `{ date, className, teacherName, absentRollNumbers, presentCount, absentCount, markedAt }`

## Run (Local / Mobile testing)
```bash
cd client
npm install
npm run dev
```
Open the shown Vite URL (works on same-network mobile too via `--host`).

## Build (Web / WebIntoApp APK)
```bash
cd client
npm install
npm run build
```
Deploy the `client/dist` folder (or use it in WebIntoApp). No server/port 27017 required.

## First-time data setup
- Use the **Seed Data** button on the Dashboard once (or open a class page; missing class rolls auto-seed).
- This creates 243 roll-number student records in Firestore.

## Notes
- Ensure Firestore rules allow the required reads/writes for your use case.
- The legacy `server/` folder (old MongoDB/Express version) is no longer required for the app.

## Branding
- SMC logo: `client/public/smc-logo.png`
- Footer: `Created by Harshal Rajput | Full-Stack Development in Progress`

## Auth + Role Access (Updated)
- Login screen required (Firebase Auth Email/Password).
- 6 accounts supported with role-based access from `users/{uid}`:
  - `principal`: full access to 9A/9B/10A/10B, can mark/edit anytime.
  - `operator`: view all anytime; mark/edit all classes only in 12:15 PM IST window.
  - `teacher` (9A/9B/10A/10B): view daily display/history anytime; mark/edit only assigned class in 12:15 PM IST window.
- Time window rule: marking opens at 12:15 PM IST and stays open after 12:40 PM for the day. UI shows live IST status badge.
- Ordered report: `Copy / Share Ordered Report` (dashboard + `/report`) outputs 9A->9B->10A->10B with ascending roll numbers (`#3, #12...`).

See `FIREBASE_AUTH_SETUP.md` for account/role doc setup and `firestore.rules` for security rules.
