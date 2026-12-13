# SilentSupport — Confidential Mental Health & Peer Support Platform

A full-stack mental health sanctuary built for university students with **React + Vite** (`frontend/`) and **Node.js + Express + MongoDB** (`backend/`).

## Folder Structure

```text
SilentSupport/
├── frontend/                  # React + Vite web application
│   ├── src/
│   │   ├── components/        # Navbar, Footer, GlassCard, VerifiedBadge, SupportChatWidget, ProtectedRoute
│   │   ├── context/           # AuthContext + useAuth
│   │   ├── pages/             # Register (Patient/Doctor), Login, AdminLogin, AdminDashboard,
│   │   │                      # SupportChat, BookSession (QR Pay), Forums (Photo/Video), MoodTracker, Profile
│   │   └── services/          # API client & media URL resolver
│   ├── vercel.json            # SPA routing rewrites for Vercel
│   └── vite.config.js         # Proxies /api and /uploads to backend :5000
├── backend/                   # Express + MongoDB REST API
│   ├── src/
│   │   ├── config/            # env.js (auto JWT secret), db.js (seeds fixed Admin, Verified Doctors, starter posts)
│   │   ├── middleware/        # auth.js (JWT, requireAdmin, requireDoctorOrAdmin), upload.js (Multer), errorHandler.js
│   │   ├── models/            # User, ChatThread, ChatMessage, ForumPost, SessionBooking, AdminNotification, MoodEntry, ContactMessage
│   │   ├── routes/            # auth, chat, sessions, posts, moods, contact, admin
│   │   └── services/          # emailService.js (Brevo API + optional SMTP), brevoService.js, otpService.js, passwordService.js, safetyService.js
│   ├── uploads/               # Uploaded community photos & videos
│   └── package.json
├── render.yaml                # Render Blueprint for one-click backend deployment
├── package.json               # Workspace scripts
└── README.md
```

## Security & Email Architecture

- **Automatic JWT Secret Generation**: Leaving `JWT_SECRET` empty automatically generates a 64-byte cryptographic secret (`crypto.randomBytes(64)`) and persists it in `backend/.runtime-secrets.json` (gitignored). On Render, `render.yaml` also uses `generateValue: true`.
- **Automatic Password Hashing**: Passwords use automatic per-user random cryptographic salt generation (`bcrypt.genSalt` + `bcrypt.hash` with 12 rounds) via `backend/src/services/passwordService.js`.
- **2FA Email Delivery (Brevo API + Future SMTP Option)**:
  - **Default (`EMAIL_PROVIDER=brevo`)**: Sends 6-digit 2FA verification codes via **Brevo HTTPS REST API (`api.brevo.com/v3/smtp/email`)**, which works reliably on **Render** where outbound SMTP ports are blocked.
  - **Future SMTP Option (`EMAIL_PROVIDER=smtp` or `auto`)**: Supports **Nodemailer SMTP** anytime by setting `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, and `SMTP_PASS`.

## Local Setup & Run

1. **Backend Environment**: `backend/.env` is ready for local development (update `MONGO_URI` and optional `BREVO_API_KEY`). In development without an email API key, 2FA codes appear cleanly in the server log and response banner.
2. **Start Backend & Frontend**:
   ```bash
   npm run dev:backend   # Express API + MongoDB on http://localhost:5000
   npm run dev:frontend  # React + Vite on http://localhost:5173
   ```

## Production Deployment (Render + Vercel + MongoDB Atlas)

### 1. Database (MongoDB Atlas)
1. Create a free MongoDB Atlas cluster and copy your connection string (`MONGO_URI`).

### 2. Backend on Render
1. Push this repo to GitHub and create a **Web Service** (or Blueprint using `render.yaml`) on Render.
2. Settings:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
3. Environment Variables on Render:
   - `NODE_ENV=production`
   - `MONGO_URI=<your MongoDB Atlas URI>`
   - `CLIENT_ORIGIN=https://<your-vercel-app>.vercel.app`
   - `ADMIN_EMAIL=<your fixed admin email>`
   - `ADMIN_PASSWORD=<strong admin password>`
   - `EMAIL_PROVIDER=brevo`
   - `BREVO_API_KEY=<your Brevo v3 API key>`
   - `BREVO_SENDER_EMAIL=<verified sender email in Brevo>`
   - `JWT_SECRET` — click **Generate** on Render (or auto-handled by `render.yaml` `generateValue: true`).

### 3. Frontend on Vercel
1. Import the same GitHub repository in Vercel.
2. Settings:
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Environment Variable:
   - `VITE_API_URL=https://<your-render-backend>.onrender.com`
4. Deploy! Refreshing nested routes works automatically via `frontend/vercel.json`.
