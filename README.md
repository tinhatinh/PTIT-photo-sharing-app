# Photo Sharing Full-Stack Application

Complete full-stack implementation covering **Lab 1 (SPA + Extra Credit)**, **Lab 2 (Appserver & MongoDB + Extra Credit)**, and **Final Project (Login, Comments, Photo Upload, Registration & Passwords)**.

## Project Structure

- `photo-sharing-v1/` — React + Material-UI + React Router v6 frontend
- `photo-sharing-server/` — Express + Mongoose + MongoDB backend REST API
- `.devcontainer/devcontainer.json` — Ready-to-run GitHub Codespaces configuration

## Features Implemented

### Lab 1 — Single Page Application
- Master-Detail Material-UI layout (`TopBar`, `UserList`, `UserDetail`, `UserPhotos`)
- Deep linking with React Router (`/users`, `/users/:userId`, `/photos/:userId`, `/photos/:userId/:photoId`)
- `lib/fetchModelData.js` fetching real JSON models from the backend server
- **Extra Credit (Advanced Features)**: `"Enable Advanced Features"` checkbox in `TopBar` (disabled by default) toggling a single-photo stepper with disabled boundary buttons and bookmarkable/shareable URLs (`/photos/:userId/:photoId`)

### Lab 2 — Appserver & Database (MongoDB + Mongoose)
- `GET /user/list` — minimal user fields (`_id`, `first_name`, `last_name`)
- `GET /user/:id` — user profile details (`400` on invalid/missing ID)
- `GET /photosOfUser/:id` — assembled photos with populated minimal commenter info (`400` on invalid/missing ID)
- `GET /test/info` — `SchemaInfo` metadata
- `db/dbLoad.js` — fixed & updated seed script populating `login_name` and salted-hashed password (`weak`)
- **Extra Credit (Count Bubbles & User Comments View)**:
  - Green photo count bubble and red comment count bubble next to each user in `UserList`
  - Clicking the red comment bubble opens `/comments/:userId` (`UserComments`) showing thumbnails and comments; clicking navigates to that photo

### Final Project — Full-Stack Interactive Features
- **Simple Login & Session/JWT Auth**:
  - `POST /admin/login`, `POST /admin/logout`, `GET /admin/session`
  - All protected endpoints return `401 Unauthorized` when not logged in
  - `TopBar` shows `"Please Login"` when logged out, and `"Hi <firstname>"` + `"Add Photo"` + `"Logout"` when logged in
  - All routes redirect to `LoginRegister` and `UserList` stays unpopulated when logged out
- **New Comments**: `POST /commentsOfPhoto/:photo_id` (rejects empty comments with `400`, updates UI and comment count immediately)
- **Photo Uploading**: `POST /photos/new` with `"Add Photo"` button & dialog in `TopBar`, saving uniquely named files to `photo-sharing-server/images/`
- **Registration & Passwords**: `POST /user` with `"Register Me"` form, hidden password + confirm password validation, unique `login_name` check, and salted `scrypt` password hashing

## Running Locally or in GitHub Codespaces

### 1. Configure MongoDB & Seed Database
```bash
cd photo-sharing-server
cp .env.example .env
# Edit .env and set DB_URL to your MongoDB Atlas connection string
npm install
node ./db/dbLoad.js
```

Demo accounts created by `dbLoad.js` (password: `weak`):
`malcolm`, `ripley`, `took`, `kenobi`, `ludgate`, `ousterhout`

### 2. Start Backend Server (Port 8081)
```bash
cd photo-sharing-server
npm start
```

### 3. Start Frontend App (Port 3000)
```bash
cd photo-sharing-v1
npm install
npm start
```

> **GitHub Codespaces note**: Make sure port `8081` is set to **Public** in the Ports tab so the browser on port `3000` can reach the backend. `fetchModelData.js` automatically detects Codespaces `-3000.app.github.dev` -> `-8081.app.github.dev`!

## Opening in StackBlitz

After pushing this repository to GitHub (`https://github.com/<your-username>/<your-repo>`), you can open each project directly in StackBlitz:
- Frontend: `https://stackblitz.com/github/<your-username>/<your-repo>/tree/main/photo-sharing-v1`
- Backend: `https://stackblitz.com/github/<your-username>/<your-repo>/tree/main/photo-sharing-server`
