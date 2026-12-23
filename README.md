# Sankalp OS

[Live demo on Vercel](https://sankalp-os.vercel.app/)

Sankalp OS is a local, single-profile PWA. Its main navigation contains Today, Habits, Money and Food. The gear opens Settings. It has no remote data service. The app serves its own fonts, artwork and JavaScript.

## Updating an existing installation

Keep the same URL and browser profile. Close all Sankalp OS windows after the update has downloaded and reopen the app for the new service worker to take over. The app keeps your theme and existing records. Choose **gear → Appearance → AMOLED** for the new dark look. Existing profiles do not need to start fresh or reimport data.

## First use

1. Open [the local production preview](http://127.0.0.1:4173/) in a normal browser window. The initial sample profile is editable and defaults to AMOLED.
2. Before logging personal data, select **Settings → Start fresh with my data**. Enter your name and confirm with **START**. This replaces all sample records, including changes you made to them.
3. Set opening balances under **Money → Transactions → Accounts**. Tap a row to edit it. Keep only independent balances in the total. If UPI draws directly from your bank, log the purchase against that bank account.
4. Under **Food → Mess → Meal slots & rates**, set up default slots and rates before adding a package. Existing packages keep their own rates. Use **Edit package → Use current defaults** to apply new ones.
5. Open **Settings → Offline access** and wait for **Offline ready**. Install from the browser menu if available. The app can then reload and log data with no connection. Use the same browser profile, protocol, hostname and port to return to your records.

## Everyday use

- On **Today**, tap a habit, tiffin slot or supplement to check it off. Tap again to undo. Under **Habits**, tap a name to edit or a square to correct a day. Use **Food** to record exceptions like leave or a missed dose.
- For a repeat entry, tap **Log food** or **Add expense** and select a recent item. The displayed portion or amount is recorded immediately for today. Repeat expenses reuse the original category and account. Linked purchases and bill payments are excluded. For a new entry, type the food name or amount, check the defaults, and save.
- Expand **Daily log** rows to review or correct entries. Use **gear → Customize Today** to hide unused items. Find attendance history in **Food → Mess → Attendance calendar**, and weekly spending in **Money → Overview**.
- Reminders and low-stock alerts are shown inside the app. The bell lists due reminders, recurring payments and refills. Recurring expenses require confirmation each month. The scheduled day moves to the last day of shorter months when necessary.
- Money uses integer paise. Transfers and udhaar change account balances without contributing to income or spending. The balance includes all dates. The monthly summaries, transaction history and budgets use the month picker. Savings goal progress is manual.
- Mess payments and supplement purchases entered through Food appear in Money once. You can instead choose the matching category in Money and link a package or supplement. A separate expense does not update a package or stock. Edit the shared transaction in either view.
- A monthly package covers a calendar month. A 15-day package includes its start date. A prepaid package runs until the next package starts. Present, absent and chargeable leave consume meals. Extra chargeable meals use the slot rate. Unmarked slots use nothing.
- Eligible leave, provider cancellations and missed deliveries stay unused. Refunds apply to eligible unused meals, capped at the package price. The default credit uses the average package price, rounded once to a paise. An optional fixed rate overrides it. Carry-forward moves unused meals into the next package, subject to any limit. Earlier attendance corrections recalculate later balances.
- Nutrition fields are optional totals for the recorded portion. For supplements, use your existing routine. Stock is tracked in doses. Only a Taken record reduces stock. Correct history by changing the date.
- The optional Hindi interface covers navigation, dashboard labels and selected controls. Detailed forms and help are primarily English.

## Privacy and recovery

Records stay in this browser's IndexedDB. Clearing site data, losing the device or using a temporary profile can cause data loss. **Settings → Encrypted backup** exports a portable file. Store it safely outside browser storage. Use **Restore** with the backup passphrase and type **RESTORE** to replace the current profile, preserving the destination's app lock setting.

**Settings → App lock** enables local encryption with a passphrase. Reload or use the lock button when leaving. An unlocked tab can display your records. Close any other open tabs when changing the app lock. There is no server, password reset or cross-device sync. Keep your passphrases safe. Backup passphrases are independent of the app lock.

Web Crypto derives AES-256-GCM keys using PBKDF2-SHA-256 with 600,000 iterations and a random 16-byte salt. Each encrypted write has a new 12-byte IV. The app does not persist the passphrase or derived key. The service worker caches static application files only. Revision checks guard against competing writes from stale tabs.

## Run and verify

Use Node 24 or newer and npm. From the project directory, run the following commands in PowerShell.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

The production build is in `dist`. Serve it from the root of a localhost or HTTPS origin. Opening index.html as a file does not provide the service worker. For development use `npm.cmd run dev`. The production build generates the versioned offline manifest and service worker with `offline.mjs`.

With the preview running, open a second terminal for the tests.

```powershell
npm.cmd test
npm.cmd run test:browser
```

The browser suite uses installed Chrome through Playwright in an isolated temporary context. It disables network access after installation and exercises data entry, persistence, backup, app lock, restore and viewport widths. Set APP_URL or CHROME_CHANNEL to override the defaults. The tests do not access your browser profile.

See [desktop](desktop.png) and [mobile](mobile.png) previews.
