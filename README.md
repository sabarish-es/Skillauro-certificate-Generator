# SKA Certificate Studio

A complete certificate generator, Google Sheet sync manager, custom template uploader, and public QR verification portal built for **Sheet1** (`Name`, `Course`, `Certificate ID`, `Start Date`, `End Date`, `Performance Rating`, `Grade`, `Certificate Type`).

## Features

- **Protected Admin Sign-In** (default: `admin@ska.edu` / `Admin@123` — change in **Integrations & Settings**).
- **Exact Google Sheet Format** (`Sheet1` tab, all 8 columns) with search, type filter, sync status, CSV export, and batch PDF / PNG ZIP generation.
- **Entry Form with Certificate ID Lookup**: Type a Certificate ID (`SKA-CC-0001` / `SKA-IN-0001`) manually, use quick prefixes / **Next** suggestion, or click **Fetch** to pull details directly from your Google Sheet.
- **All 3 Google Sheet Sync Modes**:
  1. **Save in app & sync later** (built-in local queue + CSV export).
  2. **Apps Script Webhook** (one-click copyable `Code.gs` included in **Settings**).
  3. **Connect Google Account (OAuth2 Sheets API v4)** (enter your OAuth Client ID in **Settings**).
- **Custom Certificate Template Studio**: Upload your own **PNG, JPG, WebP, SVG, or PDF** templates and visually drag-and-drop every field and the **QR code** directly on the template.
- **All Export Formats**: High-resolution **PDF download**, **PNG download**, **Print**, plus **Batch PDF** & **Batch PNG ZIP**.
- **Public QR Verification Page** (`/#/verify?id=SKA-CC-0001`): Accessible **without login** so anyone scanning the QR code (or uploading a QR image / using the camera scanner) can verify the student certificate live against your Google Sheet and registry.

## Run Locally

```bash
npm install
npm run build
npm start
```

Open `http://localhost:3000`.
