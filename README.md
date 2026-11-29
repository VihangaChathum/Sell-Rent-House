# NegomboRentals · Rent House — Sri Lanka Property Marketplace

A full-stack property marketplace for renting and selling houses, villas, and apartments across Negombo and Sri Lanka, built with **Express + sql.js (SQLite)** and **React + Vite + Tailwind CSS + shadcn/ui + Lucide Icons**.

## Features
- **Marketplace Homepage & Search:** Rent / Buy tabs, location & keyword search, property type, min/max price filters, featured listings, category tabs, popular Sri Lankan locations, and latest properties.
- **Multi-Language & Multi-Currency:** Switch between **English (`EN`)**, **සිංහල (`SI`)**, and **தமிழ் (`TA`)**, and display prices in **USD (`$`)**, **LKR (`Rs.`)**, or **EUR (`€`)**.
- **Property Owner Dashboard & 5-Step Wizard:** Register/login as an owner, publish listings through a 5-step guided form (Basic Info, Details, Location, Pricing, Multi-Image Upload), edit/delete listings, track views, mark as Rented/Sold, and manage visit bookings & inquiries.
- **Admin Control Center:** Moderate property listings, toggle Featured status, manage users, bookings, and customer messages.

## Running the Project
```bash
npm start
```
Open **http://localhost:3000** in your browser.

To rebuild the frontend after editing `client/src/`:
```bash
npm install --prefix client
npm run build
```

## Demo Accounts
- **Admin:** `admin@negomborentals.lk` / `admin123`
- **Owner:** `indrajithhomelk@gmail.com` / `owner123`
- **Buyer:** `buyer@negomborentals.lk` / `buyer123`
