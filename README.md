# Shree Interior Civil Contractor — Quotation Maker (PWA)

A clean, mobile-first Progressive Web App (PWA) built for **Shree Interior Civil Contractor** (`+91 89766 76184` · `shree.interior.pvt@gmail.com`) to create itemized civil/interior quotations, export branded PDFs, and share them directly to clients via WhatsApp.

- **Live App:** https://shree-interiors-quote.vercel.app
- **GitHub Repository:** https://github.com/tyranthOM/civil-contractor-quotation

---

## Key Features

### 1. Startup Dashboard (`#homeScreen`)
- **All Previous Quotations:** Lists saved quotations from `localStorage` (`quote_history`) with client/site name, quote number, date, phone/site info, item count, and calculated Grand Total.
- **Make New Quotation:** One-tap button at the top opens a blank quotation with a fresh `QT-XXXX` reference number and today's date.
- **Instant Search:** Filter saved quotations by client name, phone number, site location, or quote number.
- **Quick Card Actions:** Open/Edit any quotation, download its PDF, share directly to WhatsApp, or delete it.
- **Unsaved Draft Recovery:** Automatically prompts to resume or discard an unsaved draft if the app was closed mid-entry.

### 2. Clean Quotation Editor (`#editorScreen`)
- **Client Details:** Customer/Site Name, 10-digit WhatsApp Number (`+91`), and Site Address.
- **Dynamic Items Grid:** Add/remove rows with Work Description, Unit (`sq.ft`, `Lump-sum`, `Nos`, `Points`, `R.Ft`, `Brass`, `Bags`, `Days`), Qty, Rate (`₹`), and auto-calculated Amount. Inputs start blank with no pre-filled `0` or `1` defaults.
- **Percentage Discount:** Optional `%` discount calculated on Subtotal; automatically omitted from the PDF if `0%` or empty.
- **Terms & Conditions:** Defaults to 30-day validity and a 50-30-20 (Negotiable) payment schedule.
- **Editable Contractor Profile:** Update firm name, phone, email, address, and optional GSTIN.

### 3. Branded PDF & WhatsApp Sharing
- **PDF Generation (`jsPDF` + `jspdf-autotable`):** Generates a quotation PDF featuring the Shree logo, deep maroon header (`#870e19`), contact details, itemized table, totals, and Terms & Conditions.
- **Send to WhatsApp:**
  - **Mobile (Android / iOS):** Uses the native Web Share API (`navigator.share({ files: [pdfFile] })`) to attach and share the `.pdf` file directly into WhatsApp.
  - **Desktop Fallback:** Downloads the PDF and opens WhatsApp (`api.whatsapp.com/send`) directly to the client's number so the PDF can be attached.

### 4. Installable Mobile App (Add to Home Screen)
- Configured via `manifest.json` with `display: "standalone"` and custom launcher icons (`icon-192.png`, `icon-512.png`) generated from `logo.jpg`.

---

## How PWA Auto-Update Works

To ensure both browser tabs and installed phone home-screen shortcuts receive updates automatically without reinstalling:

1. **Network-First Service Worker (`sw.js`):**
   - Intercepts `GET` requests, fetches the newest files from the server first, updates the `civil-quote-v12` cache on `200 OK`, and falls back to the cache only when offline.
   - Calls `self.skipWaiting()` during `install`, deletes older cache versions during `activate`, and claims open clients via `self.clients.claim()`.
2. **Update Check & Auto-Reload (`app.js`):**
   - Registers `./sw.js` with `{ updateViaCache: 'none' }` and calls `reg.update()` on `load` so the phone does not check a cached `sw.js`.
   - Listens for `navigator.serviceWorker`'s `controllerchange` event and reloads once (`window.location.reload()`) when a new worker takes control.
3. **Versioned Assets (`index.html`):**
   - Loads `style.css?v=12` and `app.js?v=12` to bust browser asset caches across releases.
4. **No-Cache Server Headers (`vercel.json`):**
   - Configures `Cache-Control: no-cache, no-store, must-revalidate` on `/`, `/index.html`, `/sw.js`, and `/manifest.json`.

---

## Project Structure

```text
├── index.html      # App shell (Startup screen, Editor screen, Profile modal)
├── style.css       # Mobile-first responsive styling
├── app.js          # Quote state, localStorage persistence, PDF & WhatsApp sharing
├── sw.js           # Network-first service worker for offline support & auto-updates
├── manifest.json   # PWA manifest for Add to Home Screen
├── vercel.json     # Cache-Control headers for Vercel
├── logo.jpg        # Shree Interior Civil Contractor brand logo
├── icon-192.png    # PWA home-screen icon (192x192)
└── icon-512.png    # PWA splash/launcher icon (512x512)
```

---

## Running & Deploying

This is a zero-build static web application:

- **Local preview:** Serve the folder with any static HTTP server (e.g., `npx serve .` or `python -m http.server`) — HTTPS or `localhost` is required for Service Worker registration.
- **Deploy to Vercel:**
  ```bash
  vercel deploy --prod --yes
  ```
