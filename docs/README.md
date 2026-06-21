# 🔍 DD·COPILOT — AI Due Diligence Platform

> Full-stack RAG platform that analyzes company filings, financial statements, investor decks, and market reports to accelerate due diligence workflows.

---

## 💸 Run This 100% Free (Student / Resume Mode)

This project ships with a **mock AI mode** that produces realistic, document-aware analysis results without ever calling the paid Anthropic API. Everything else in the stack — MongoDB Atlas, Cloudinary, Render, Vercel — has a free tier that's more than enough for a portfolio project.

| Service | Free tier | Cost |
|---|---|---|
| MongoDB Atlas (M0) | 512MB storage, forever | $0 |
| Cloudinary | 25GB storage/bandwidth | $0 |
| Render (backend) | Free web service | $0 |
| Vercel (frontend) | Free for personal projects | $0 |
| Anthropic API | Only used if `USE_MOCK_AI=false` | $0 in mock mode |

**To run completely free:** leave `USE_MOCK_AI=true` in `backend/.env` (this is the default). The app behaves identically — same UI, same JSON structure, same loading states — just with generated sample insights instead of live Claude calls.

**To demo live AI** (e.g. in an interview): set `USE_MOCK_AI=false` and add a real `ANTHROPIC_API_KEY`. A $5 one-time top-up covers 150+ live analyses at Sonnet 4.6 pricing — plenty for demo purposes.

---

## 📁 Project Structure

```
dd-copilot/
│
├── package.json                  ← Root monorepo config
├── .env.example                  ← Environment variables template
├── .gitignore
│
├── backend/
│   ├── server.js                 ← Express entry point
│   ├── package.json
│   │
│   ├── config/
│   │   ├── db.js                 ← MongoDB connection
│   │   └── cloudinary.js         ← File storage + multer config
│   │
│   ├── models/
│   │   ├── User.js               ← User schema (auth, role, org)
│   │   ├── Project.js            ← Deal project schema
│   │   ├── Document.js           ← Uploaded file + extracted text
│   │   └── Analysis.js           ← AI analysis results
│   │
│   ├── controllers/
│   │   ├── authController.js     ← Register, login, getMe
│   │   ├── projectController.js  ← CRUD for deal projects
│   │   ├── documentController.js ← Upload, list, delete docs
│   │   └── analysisController.js ← Run AI + fetch history
│   │
│   ├── routes/
│   │   ├── auth.js               ← /api/auth/*
│   │   ├── projects.js           ← /api/projects/*
│   │   ├── documents.js          ← /api/documents/*
│   │   └── analysis.js           ← /api/analysis/*
│   │
│   ├── middleware/
│   │   ├── auth.js               ← JWT protect + adminOnly
│   │   ├── rateLimiter.js        ← Global + analysis rate limits
│   │   └── errorHandler.js       ← Global error handler
│   │
│   └── services/
│       ├── aiService.js          ← Anthropic SDK + prompt builder + mock toggle
│       ├── mockAiService.js      ← $0-cost realistic fake analysis generator
│       ├── extractionService.js  ← PDF/DOCX/XLSX text extraction
│       └── tokenService.js       ← JWT generation
│
└── frontend/
    ├── index.html
    ├── vite.config.js            ← Vite + /api proxy
    ├── package.json
    │
    └── src/
        ├── main.jsx              ← React entry + router + toaster
        ├── App.jsx               ← Routes + ProtectedRoute
        │
        ├── pages/
        │   ├── LoginPage.jsx     ← Auth form
        │   ├── RegisterPage.jsx  ← Registration form
        │   ├── DashboardPage.jsx ← Project list + create
        │   └── ProjectPage.jsx   ← Full DD workspace
        │
        ├── hooks/
        │   └── useAuth.js        ← Auth state + login/logout
        │
        ├── utils/
        │   └── api.js            ← Axios instance + interceptors
        │
        └── styles/
            └── global.css        ← Design tokens + base styles
```

---

## ⚙️ How It Works

### Full Request Cycle

```
1. USER UPLOADS FILE
   └─ Frontend: multipart/form-data POST /api/documents/upload/:projectId
   └─ Backend:  Cloudinary stores file → Document record created
   └─ Async:    extractionService extracts text (PDF/DOCX/XLSX)
   └─ Document: extractionStatus: "processing" → "done"

2. USER SELECTS DOCS + MODE + RUNS ANALYSIS
   └─ Frontend: POST /api/analysis/run { projectId, documentIds, mode, query }
   └─ Backend:  Fetches Document records WITH extractedText
   └─ aiService: Builds system prompt with real document text
   └─ Claude:   Analyzes content, returns structured JSON
   └─ Backend:  Saves Analysis record to MongoDB
   └─ Frontend: Renders color-coded sections with source citations

3. HISTORY
   └─ GET /api/analysis/:projectId → returns last 20 analyses
   └─ Each stored in MongoDB with full result JSON
```

### API Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| POST | /api/auth/register | Create account |
| POST | /api/auth/login | Get JWT token |
| GET | /api/auth/me | Get current user |
| GET | /api/projects | List user's projects |
| POST | /api/projects | Create project |
| PATCH | /api/projects/:id | Update project |
| DELETE | /api/projects/:id | Delete + cascade |
| POST | /api/documents/upload/:projectId | Upload file |
| GET | /api/documents/:projectId | List documents |
| DELETE | /api/documents/:id | Delete document |
| POST | /api/analysis/run | Run AI analysis |
| GET | /api/analysis/:projectId | Analysis history |
| GET | /api/analysis/single/:id | Single analysis |

---

## 🚀 Local Setup

### Prerequisites
- Node.js 18+
- MongoDB Atlas account (free tier works)
- Cloudinary account (free tier works)
- Anthropic API key

### Step 1 — Clone & Install

```bash
git clone https://github.com/yourname/dd-copilot.git
cd dd-copilot
npm run install:all
```

### Step 2 — Environment Variables

```bash
cp .env.example backend/.env
```

Fill in `backend/.env`:
```env
ANTHROPIC_API_KEY=sk-ant-...
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/dd-copilot
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
JWT_SECRET=your-random-secret-32chars
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=123456789
CLOUDINARY_API_SECRET=your-secret
```

### Step 3 — Run

```bash
# Run both frontend + backend together
npm run dev

# Or separately:
cd backend && npm run dev   # → http://localhost:5000
cd frontend && npm run dev  # → http://localhost:5173
```

---

## ☁️ Deployment

### Backend → Render (Free)

1. Push your code to GitHub
2. Go to [render.com](https://render.com) → New → Web Service → connect your repo
3. Set:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
4. Add all env vars from `.env.example` in the Render dashboard (keep `USE_MOCK_AI=true` for $0 cost)

> Free Render services spin down after 15 minutes of inactivity and take ~30s to wake up on the next request — fine for a resume project, mention it if a recruiter clicks it cold.

### Frontend → Vercel

```bash
npm install -g vercel
cd frontend
vercel --prod
```
Set environment variable in Vercel:
```
VITE_API_URL=https://your-railway-backend.up.railway.app
```
Update `vite.config.js` proxy target to match.

### Database — MongoDB Atlas

1. Go to cloud.mongodb.com → Create free cluster
2. Database Access → Add user with read/write
3. Network Access → Allow `0.0.0.0/0` (all IPs)
4. Connect → Copy connection string to `MONGODB_URI`

### File Storage — Cloudinary

1. cloudinary.com → Free account
2. Dashboard → Copy Cloud Name, API Key, API Secret

---

## 🔐 Security Features

- JWT auth on all routes (7-day expiry)
- Passwords hashed with bcrypt (cost 12)
- Helmet.js HTTP security headers
- CORS restricted to CLIENT_URL
- Rate limiting: 100 req/15min global, 10 analyses/min
- File type whitelist (PDF, DOCX, XLSX, CSV, TXT)
- 20MB file size limit
- Cascade delete on project removal
- Extracted text never returned in list APIs

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, React Router v6 |
| Backend | Node.js, Express 4 |
| Database | MongoDB + Mongoose |
| AI | Anthropic Claude claude-sonnet-4-6 |
| File Storage | Cloudinary |
| Auth | JWT + bcrypt |
| PDF Parsing | pdf-parse |
| DOCX Parsing | mammoth |
| XLSX Parsing | xlsx |
| Deployment | Vercel (frontend) + Railway (backend) |

---

## 📈 Extending the Project

### Add Vector Search (Real RAG)
```bash
npm install @pinecone-database/pinecone @xenova/transformers
```
- Chunk extracted text → generate embeddings → store in Pinecone
- On query: embed query → find top-K similar chunks → pass to Claude
- This grounds Claude in the most relevant document sections

### Add PDF Viewer
```bash
npm install react-pdf
```

### Add Export
- Analysis → Export as PDF report
- Use `jspdf` or `pdfmake` on frontend

### Add Team Collaboration
- Add `members` array to Project model
- Share project with other users by email
```
