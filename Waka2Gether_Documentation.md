# Waka2Gether Documentation

## 1. Overview
**Waka2Gether** is a modern, full-stack ride-sharing platform designed for the Cameroonian market. It connects drivers with available seats to passengers seeking rides, facilitating shared travel, reducing costs, and building a community-driven transportation network.

## 2. Technology Stack
The platform is divided into two main architectural components: a highly interactive frontend and a robust, containerized backend.

### Frontend
- **Framework:** React 19 / Vite
- **Routing:** TanStack Router (`@tanstack/react-router`)
- **State Management:** Zustand (global state) & React Query (server state & caching)
- **Styling:** Tailwind CSS with Radix UI headless components
- **Mapping:** Mapbox GL JS (`mapbox-gl`) with Geocoding & Directions APIs
- **Authentication:** Clerk React SDK (`@clerk/clerk-react`)
- **Deployment:** Vercel

### Backend
- **Framework:** Node.js 22 with Express.js
- **Language:** TypeScript
- **Authentication Middleware:** Clerk Express SDK (`@clerk/express`)
- **Database:** Supabase (PostgreSQL)
- **File Storage:** Supabase Storage (avatar uploads in `avatars` bucket)
- **Containerization:** Docker (Multi-stage build using `esbuild` for ESM bundling)
- **Deployment:** Railway.app

## 3. Project Architecture & Directory Structure
The repository is structured as a monorepo containing both the frontend and backend code:

```text
ride-together-cameroon/
├── public/                # Static assets
├── src/                   # Frontend React Source Code
│   ├── api/               # API service wrappers (Axios)
│   ├── components/        # Reusable React UI components
│   │   ├── layout/        # AppShell, TopBar, BottomNav
│   │   ├── map/           # MapView (lazy-loaded) & MapViewInner (Mapbox GL)
│   │   ├── trip/          # TripCard, TripStatusBadge
│   │   └── ui/            # Radix-based primitives (Button, Input, Dialog, etc.)
│   ├── hooks/             # Custom React hooks (useAuth, useAxios, useBookingRealtime)
│   ├── lib/               # Utility libraries (Supabase client, Clerk client, Axios config)
│   ├── routes/            # TanStack file-based routing components
│   │   ├── _auth/         # Auth-guarded routes (onboarding)
│   │   └── _app/          # Main app routes (home, search, results, rides, bookings, driver/*)
│   ├── store/             # Zustand global state stores (authStore, notificationStore)
│   └── types/             # TypeScript interface definitions
├── server/                # Backend Node.js Source Code
│   ├── index.ts           # Express entry point
│   ├── Dockerfile         # Production Docker configuration
│   ├── middleware/         # Custom Express middlewares (requireAuth)
│   ├── routes/            # API Route handlers (trips, bookings)
│   └── services/          # Core business logic (MatchEngine, BookingService)
```

## 4. Key Features

### Interactive Maps (Mapbox GL)
The application uses **Mapbox GL JS** for all map functionality, replacing Google Maps:
- **Dynamic Geocoding:** Origin and destination place names (e.g., "Douala", "Yaounde") are geocoded to coordinates on-the-fly using the Mapbox Geocoding API, scoped to Cameroon (`country=cm`).
- **Route Visualization:** When both origin and destination are available, the Mapbox Directions API fetches a driving route which is rendered as a styled GeoJSON line layer.
- **Live Preview:** On the Search and Post Trip pages, the map updates in real-time as users type origin and destination fields.
- **Lazy Loading:** The Mapbox library (~1.8MB) is loaded asynchronously via `React.lazy()` to avoid blocking the initial page load — critical for users on slower networks in Cameroon.
- **Dark Theme:** Uses the `mapbox://styles/mapbox/dark-v11` style for a premium aesthetic.

### Profile Photo Upload
During onboarding, users can upload a profile picture:
- Photos are stored in the **Supabase Storage** `avatars` bucket at path `{userId}/avatar.{ext}`.
- File size is validated client-side (max 5MB).
- Falls back to the Clerk profile image (e.g., from Google sign-in) if no photo is uploaded.
- The resulting public URL is saved to `profiles.avatar_url`.

### Role-Based Navigation
The bottom navigation bar adapts based on the user's role:
| Role | Tabs Shown |
|------|-----------|
| **Rider** | Home, Search, Bookings, Profile (4 tabs) |
| **Driver** | Home, Search, Inbox, Trips, Profile (5 tabs) + floating Post button |
| **Both** | Home, Search, Bookings, Inbox, Trips, Profile (6 tabs) + floating Post button |

### Instant Loading Experience
A branded CSS-only loading screen is embedded directly in `index.html`:
- Renders immediately before any JavaScript downloads.
- Displays the Waka2Gether logo with an animated spinner.
- Seamlessly replaced by React once the app hydrates.
- Critical for perceived performance on slower African networks.

## 5. Key Workflows

### Authentication Flow
1. User authenticates via Clerk on the Vite frontend.
2. The frontend retrieves a session token from Clerk.
3. API requests sent via Axios automatically attach the Bearer token in the `Authorization` header.
4. The Express backend uses `clerkMiddleware()` and `requireAuth` to validate the token and inject the `userId` into the request object.

### Onboarding Flow
1. New user signs up via Clerk (email or social login).
2. Redirected to `/onboarding` to complete their profile.
3. User can optionally upload a profile photo (stored in Supabase Storage).
4. User enters their name and selects their role (Rider, Driver, or Both).
5. Profile is saved to the `profiles` table in Supabase.
6. Navigation adapts to their selected role.

### Database Interaction
The backend communicates with Supabase using the `@supabase/supabase-js` client. Operations requiring elevated privileges bypass Row Level Security (RLS) using the `SUPABASE_SERVICE_ROLE_KEY`, while standard operations utilize the public anon key.

### Realtime Updates
The frontend leverages custom hooks (e.g., `useBookingRealtime.ts`) which subscribe to Supabase Realtime channels. This allows instant UI updates when a booking status changes or a new trip request is matched.

## 6. Deployment Guide

### Backend (Railway)
1. **Dockerized Environment:** The backend uses a multi-stage Dockerfile located in `/server/Dockerfile`.
2. **Build Process:** `esbuild` bundles the Express app into a single `.js` file, ensuring fast startup and eliminating TypeScript module resolution issues.
3. **Environment Variables:** Must be injected via the Railway Dashboard:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `CLERK_SECRET_KEY`

### Frontend (Vercel)
1. Hosted on Vercel with automatic deployments triggered by GitHub pushes.
2. Connects to the backend via the `VITE_API_URL` environment variable, which points to the Railway public domain.
3. **Environment Variables** required in Vercel Dashboard:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
   - `VITE_CLERK_PUBLISHABLE_KEY`
   - `VITE_API_URL`
   - `VITE_MAPBOX_ACCESS_TOKEN`

### Supabase Setup
1. **Storage Bucket:** Create a public bucket named `avatars` in Supabase Storage for profile photo uploads.
2. **Database Tables:** Ensure `profiles` and `trips` tables exist with appropriate RLS policies.
3. **JWT Template:** A Clerk JWT Template named `supabase` must be configured, signed with the Supabase JWT secret.

## 7. Security Considerations
- **Non-root Container:** The backend Docker container runs under a restricted `nodejs` user (`uid 1001`) to mitigate privilege escalation risks.
- **CORS Protection:** Express is configured with `cors()`. In production, this should be restricted exclusively to the Vercel frontend domain.
- **Secret Management:** `.env` files are explicitly excluded via `.dockerignore` to prevent secrets from leaking into container registries.
- **Client-side Validation:** File uploads are validated for size (5MB limit) before being sent to Supabase Storage.
- **Token Scoping:** Supabase clients are instantiated per-request with Clerk-issued JWTs, ensuring operations are scoped to the authenticated user.
