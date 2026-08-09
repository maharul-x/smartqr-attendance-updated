# 📷 SmartQR - QR Code Attendance System with Photo Verification & Google Sheets

A modern, lightweight, and complete **QR Code Based Attendance Management System** built with HTML5, CSS3 (Glassmorphism Dark Theme), JavaScript, **Google Apps Script**, and **Google Sheets** as a database backend.

Ready for **100% Free Deployment** on **GitHub Pages**!

---

## ✨ Features & Highlights

1. **📷 Live Camera QR Scanner & Snapshot Verification**:
   - Uses laptop/webcam or USB/mobile camera feed to scan QR codes in real-time.
   - Automatically takes a lightweight snapshot photo frame at the exact moment attendance is verified as visual proof.

2. **🔊 Instant Audio-Visual Feedback**:
   - High-contrast visual toast banner (Green for Success, Red for Unrecognized ID / Warning).
   - Built-in Web Audio API synthesizer for instant audio chimes (success tone, error bass tone, warning double-beep).
   - Displays Employee Name, ID, Department, Check-In/Check-Out status, and captured photo confirmation.

3. **📊 Google Sheets Backend Database (100% Free)**:
   - Uses Google Apps Script (`Code.gs`) as a REST Web API backend.
   - Stores employee roster and full attendance history (including timestamp, check-in/out type, and snapshot photos) directly inside your Google Sheet.

4. **🎴 Employee QR Badge Generator & Printer**:
   - Register new employees and instantly generate custom QR badges.
   - Download individual high-resolution QR badge images or print full roster badge cards with 1-click printer layout.

5. **📈 Attendance Logs & CSV Export**:
   - Live activity log feed with search filter by Employee Name, ID, or Department.
   - Date range and Check-In/Check-Out filter options.
   - Photo lightbox preview to inspect snapshot images.
   - 1-Click CSV report download.

6. **⚡ Built-in Demo Mode**:
   - Runs out-of-the-box in local demo mode using `localStorage` so you can test all scanning, camera, photo capture, and badge generation features immediately before connecting your Google Sheet URL!

---

## 🚀 Quick Setup & Deployment Guide

### Step 1: Set Up Google Sheet & Google Apps Script Backend
1. Open [Google Sheets](https://sheets.new) and create a new blank spreadsheet named **"SmartQR Attendance"**.
2. Go to **Extensions > Apps Script**.
3. Delete any default code inside `Code.gs` and copy-paste the contents of [`backend/Code.gs`](file:///e:/Attendence%20Manager%20Gemini/backend/Code.gs) into the editor.
4. Click **Deploy > New Deployment**.
5. Select deployment type: **Web app**.
6. Set the following configuration:
   - **Execute as**: `Me (your account)`
   - **Who has access**: `Anyone` *(Required so GitHub Pages can post scan data)*
7. Click **Deploy**, authorize permissions when prompted, and **copy the Web App URL** generated.

### Step 2: Deploy Free on GitHub Pages
1. Push this repository to your GitHub account:
   ```bash
   git init
   git add .
   git commit -m "Initial SmartQR Attendance System commit"
   git remote add origin https://github.com/YOUR_USERNAME/smartqr-attendance.git
   git push -u origin main
   ```
2. On GitHub, go to your repository **Settings > Pages**.
3. Under **Build and deployment > Source**, select **Deploy from a branch**.
4. Choose `main` branch and `/ (root)` directory, then click **Save**.
5. Your live site will be published at `https://YOUR_USERNAME.github.io/smartqr-attendance/`!

### Step 3: Connect Endpoint
1. Open your published website (or local `index.html`).
2. Go to the **Backend & Settings** tab.
3. Paste your copied Google Apps Script Web App URL into the endpoint URL field and click **Save & Connect Endpoint**.
4. Click **Test Connection** to verify!

---

## 📁 Project Structure

```
├── index.html              # Main Single-Page App (Scanner, Dashboard, Generator, Settings)
├── css/
│   └── styles.css          # Glassmorphism Dark UI Design System
├── js/
│   ├── app.js              # Main Navigation & Orchestrator
│   ├── api.js              # Google Apps Script Web App API & Mock Service
│   ├── scanner.js          # Html5Qrcode Scanner & Snapshot Frame Capture
│   ├── generator.js        # Employee QR Badge Generator & Print Layout
│   ├── dashboard.js        # Attendance Activity Logs & CSV Exporter
│   └── sound.js            # Web Audio API Sound Synthesizer
├── backend/
│   └── Code.gs             # Copy-Paste Google Apps Script Code
└── README.md               # Documentation & Setup Guide
```

---

## 🔒 Privacy & Performance
- Photo snapshots are compressed to lightweight JPEGs (~15-20 KB) using offscreen canvas encoding.
- Audio synthesis is created dynamically via Web Audio API—no external MP3 asset downloads required.
