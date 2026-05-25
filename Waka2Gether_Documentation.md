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
- **Authentication:** Clerk React SDK (`@clerk/clerk-react`)
- **Deployment:** Vercel

### Backend
- **Framework:** Node.js 22 with Express.js
- **Language:** TypeScript
- **Authentication Middleware:** Clerk Express SDK (`@clerk/express`)
- **Database:** Supabase (PostgreSQL)
- **Containerization:** Docker (Multi-stage build using `esbuild` for ESM bundling)
- **Deployment:** Railway.app

## 3. Project Architecture & Directory Structure
The repository is structured as a monorepo containing both the frontend and backend code:

```text
ride-together-cameroon/
├── public/                # Static assets
├── src/                   # Frontend React Source Code
│   ├── api/               # API service wrappers (Axios)
│   ├── components/        # Reusable React UI components (Layouts, Forms, TripCards)
│   ├── hooks/             # Custom React hooks (useAuth, useAxios, useBookingRealtime)
│   ├── lib/               # Utility libraries (Supabase client, Clerk client, Axios config)
│   ├── routes/            # TanStack file-based routing components
│   ├── store/             # Zustand global state stores
│   └── types/             # TypeScript interface definitions
├── server/                # Backend Node.js Source Code
│   ├── index.ts           # Express entry point
│   ├── Dockerfile         # Production Docker configuration
│   ├── middleware/        # Custom Express middlewares (requireAuth)
│   ├── routes/            # API Route handlers (trips, bookings)
│   └── services/          # Core business logic (MatchEngine, BookingService)
```

## 4. Key Workflows

### Authentication Flow
1. User authenticates via Clerk on the Vite frontend.
2. The frontend retrieves a session token from Clerk.
3. API requests sent via Axios automatically attach the Bearer token in the `Authorization` header.
4. The Express backend uses `clerkMiddleware()` and `requireAuth` to validate the token and inject the `userId` into the request object.

### Database Interaction
The backend communicates with Supabase using the `@supabase/supabase-js` client. Operations requiring elevated privileges bypass Row Level Security (RLS) using the `SUPABASE_SERVICE_ROLE_KEY`, while standard operations utilize the public anon key.

### Realtime Updates
The frontend leverages custom hooks (e.g., `useBookingRealtime.ts`) which subscribe to Supabase Realtime channels. This allows instant UI updates when a booking status changes or a new trip request is matched.

## 5. Deployment Guide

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

## 6. Security Considerations
- **Non-root Container:** The backend Docker container runs under a restricted `nodejs` user (`uid 1001`) to mitigate privilege escalation risks.
- **CORS Protection:** Express is configured with `cors()`. In production, this should be restricted exclusively to the Vercel frontend domain.
- **Secret Management:** `.env` files are explicitly excluded via `.dockerignore` to prevent secrets from leaking into container registries.
