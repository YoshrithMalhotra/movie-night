# Movie Night

Swipe through movies with friends until the room matches on something to watch.
Create a room, share the code, swipe together in real time, and see which
movie is a match plus where it's streaming.

## Architecture

```
┌─────────────┐        REST + WebSocket        ┌──────────────┐        ┌──────────────┐
│   React      │ ─────────────────────────────► │   Go backend  │ ─────► │   TMDB API   │
│  (frontend)  │ ◄───────────────────────────── │  (rooms, ws)  │        │ (movies, wp) │
└─────────────┘                                 └──────┬───────┘        └──────────────┘
       │                                                │
       │ anonymous auth only                            │ Admin SDK (persistence)
       ▼                                                ▼
┌─────────────┐                                 ┌──────────────┐
│  Firebase    │                                 │   Firestore   │
│    Auth      │                                 │ rooms/votes   │
└─────────────┘                                 └──────────────┘
```

- **React frontend** — room creation/join UI, the swipe deck, live member/vote
  status, and the match reveal. Talks to the Go backend over REST for actions
  and a WebSocket for live updates (new members, swipes, matches).
- **Go backend** — the only thing that holds the TMDB API key. Proxies TMDB
  discover/search/watch-provider calls, owns room state, computes majority
  matches, and broadcasts updates to everyone in a room over WebSocket. Also
  persists rooms/votes to Firestore via the Admin SDK so a room survives a
  backend restart.
- **Firebase** — anonymous auth (so each browser tab has a stable member id)
  and Firestore as the durable store the Go backend writes to.

Why a Go backend at all, instead of talking to TMDB/Firestore straight from
the browser? Two reasons: the TMDB key never reaches the client, and "who
counts as a majority match" is computed in one place instead of trusted to
whichever client's clock got there first.

## Quick start

### 1. Get API keys
- TMDB: create a free account at https://www.themoviedb.org/settings/api and
  grab your API Read Access Token (v4 auth).
- Firebase: create a project at https://console.firebase.google.com, enable
  **Anonymous** sign-in under Authentication, and enable **Firestore**.
  Download a service account key (Project settings → Service accounts →
  Generate new private key) for the Go backend, and grab the web app config
  for the frontend.

### 2. Backend
```bash
cd backend
cp .env.example .env      # fill in TMDB_TOKEN and FIREBASE_CREDENTIALS_PATH
go mod tidy
go run .
```
Runs on `:8080` by default.

### 3. Frontend
```bash
cd frontend
cp .env.example .env      # fill in VITE_API_URL and your Firebase web config
npm install
npm run dev
```

### 4. Firebase rules
```bash
cd firebase
firebase deploy --only firestore:rules,firestore:indexes
```

## Folder guide

```
backend/     Go REST + WebSocket server, TMDB proxy, match logic, Firestore persistence
frontend/    React app (Vite) — room UI, swipe deck, match modal
firebase/    firestore.rules, firestore.indexes.json, firebase.json
```

See each folder's comments for more detail. This is a solid starting point,
not a finished production app — you'll want to add real auth-based room
permissions, rate limiting on the TMDB proxy, and reconnect/backoff logic on
the WebSocket client before shipping it to real friends.
