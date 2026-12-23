# Sankalp OS

## Project description

Sankalp OS is a mobile-first offline life manager for an Indian college student. It turns the most common daily actions into a small Today screen where a user can complete habits, mark morning and night tiffins, record supplements, log food, and add an expense in a couple of taps. Habits, Money, and Food keep the detailed tools available when they are needed.

## Inspiration

Daily planning tools often become another source of work. Sankalp OS was designed around a two-minute daily check-in. It combines the routines that are actually used together, including Indian meal attendance, INR spending, food notes, and existing supplement routines. The interface is intentionally quiet and AMOLED-friendly so it feels comfortable to use repeatedly.

## What it does

- Today dashboard with one-tap habits, tiffins, supplements, repeat food and repeat expense shortcuts
- Habit schedules, streaks, 365-day activity, study and sleep logging, and a personal Brahmacharya reflection area
- INR accounts, expenses, income, transfers, budgets, goals, recurring bills, and udhaar
- Mess packages, meal attendance, leave, cancellations, missed delivery credits, carry-forward and refund rules
- Food diary, optional user-entered nutrition values, water tracking, and supplement stock
- IndexedDB persistence, offline service-worker cache, optional AES-GCM encryption, and encrypted backups
- English and optional Hindi labels, responsive layouts, and an AMOLED default for new profiles

## How it was built

The app uses React, TypeScript, Vite, Tailwind CSS, Framer Motion, Dexie.js, IndexedDB, Recharts, and Lucide React. Money values are stored as integer paise. Mess payments and supplement purchases are shared records, so they do not get double-counted. The service worker is generated from the local production output, so the installed app can reload without a network connection.

## Challenges solved

The most important challenge was simplifying the daily experience while keeping the advanced rules correct. Progressive disclosure keeps custom package policies, historical reports, and detailed edits behind secondary screens. The storage layer keeps the existing sankalp-1 backup format, so profiles and encrypted backups made before the refactor remain readable. Calculation tests cover calendar month lengths, transfers, refunds, carry-forward, recurring due dates, habit streaks, and supplement stock.

## Links

- Live demo: https://akshay-singh-bhadouria.github.io/sankalp-os/
- Public repository: https://github.com/akshay-singh-bhadouria/sankalp-os

## Run locally

    npm.cmd ci
    npm.cmd run build
    npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort

The project is released under the MIT License.
