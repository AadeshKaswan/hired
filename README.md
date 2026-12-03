# 🚀 Hired.
# AI Job Portal & Resume Analyzer
# https://hired-aadesh.vercel.app/

A modern, full-stack recruitment platform and AI-powered resume analysis engine built with **React 19**, **Node.js/Express 5**, **MongoDB**, and **Google Gemini AI**.

---

## 📖 Overview

The **AI Job Portal & Resume Analyzer** streamlines hiring and job hunting:
- **Job Seekers:** Browse and filter job opportunities, apply with uploaded resumes, track application statuses, and analyze resumes with Google Gemini AI to receive an ATS compatibility score, strengths, weaknesses, missing skills, and tailored recommendations.
- **Employers:** Post and manage job openings, view applicants, review candidate resumes, and update hiring statuses.
- **Administrators:** Oversee platform activity, manage registered users, jobs, and applications through a dedicated admin dashboard.

---

## 🏗️ Architecture & Tech Stack

```
job/
├── client/              # React 19 Single Page Application (Tailwind CSS, Framer Motion)
├── server/              # Node.js / Express 5 REST API (MongoDB/Mongoose, Gemini AI)
├── .env.example         # Root template environment variables
├── .gitignore           # Comprehensive repository ignore rules
├── LICENSE              # MIT License
└── README.md            # Project documentation
```

### Technology Breakdown

| Component | Stack & Tools | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 19, React Router v7, Tailwind CSS v3, Framer Motion, Axios | Dynamic, responsive UI with dark/light themes and animated transitions. |
| **Backend API** | Node.js (24.x recommended), Express 5, Mongoose 9, Multer, `jsonwebtoken`, `bcryptjs` | Authentication, job listings, application workflows, and file management. |
| **AI Integration** | Google Gemini API (`@google/generative-ai`) | Extracts resume text and performs in-depth ATS analysis & scoring. |
| **Document Parsing**| `pdfreader`, `mammoth` | Server-side text extraction from PDF and Word (.docx) documents. |
| **Database** | MongoDB (Local or MongoDB Atlas) | Stores users, jobs, applications, and resume analysis reports. |

---

## ⚙️ Prerequisites

Ensure the following runtimes and tools are installed:
- **Node.js:** 24.x recommended. Mongoose 9 requires at least 20.19.0.
- **MongoDB:** v6.0+ (running locally at `mongodb://127.0.0.1:27017` or a MongoDB Atlas URI)
- **Google Gemini API Key:** Obtainable from [Google AI Studio](https://aistudio.google.com/)

---

## 🛠️ Installation & Setup

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd job
```

---

### 2. Configure Backend (`server/`)

1. Navigate to the server folder:
   ```bash
   cd server
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create your environment file from the provided example:
   ```bash
   cp .env.example .env
   ```
4. Edit `.env` and fill in your values:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/jobportal
   JWT_SECRET=your-very-strong-jwt-secret-here
   GEMINI_API_KEY=your-gemini-api-key-here
   ```
5. Start the backend server:
   ```bash
   npm start
   ```
   *The server runs at `http://localhost:5000`.*

---

### 3. Configure Frontend (`client/`)

1. Open a new terminal and navigate to the client folder:
   ```bash
   cd client
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. The development server proxies requests under `/api` to the Express app on port 5000.
4. Start the frontend development server:
   ```bash
   npm start
   ```
   *The application opens automatically at `http://localhost:3000`.*

---

## 🔒 Security & Privacy In Roles

- **Never commit `.env` files:** These files contain live API keys and JWT secrets. The repository's root `.gitignore` is pre-configured to strictly ignore them.
- **Candidate Privacy (PII):** New application attachments and analyzer PDFs are stored in MongoDB. Application attachments are downloadable by the employer who owns the job. Analysis reports are accessible to the user who uploaded the resume.
- **Role-Based Access Control:** Registration role selection is restricted to `'jobseeker'` and `'employer'`. Administrative accounts cannot be created via the public registration endpoint.

---

## Bring your own AI key

1. Sign in and open **Upload Your Resume**. In **AI Configuration**, choose Google Gemini or OpenAI and select a model.
2. Create a key in [Google AI Studio](https://aistudio.google.com/api-keys) or [OpenAI Platform](https://platform.openai.com/api-keys), then paste it into the masked field. Select **Test connection**, then **Connect**.
3. Upload a PDF or DOCX and select **Analyze with connected provider**. Use **Disconnect** to clear the key. If Hired has a Gemini key configured, you can explicitly choose **Analyze with Hired Gemini** instead.

The connection test sends a short prompt without résumé data. Analysis sends the résumé text and, for PDFs, the document to the selected provider. Its processing, retention, quota, and billing policies apply. OpenAI requests set `store: false`. A failed personal key is never retried using Hired’s key.

Personal keys are held in memory in the current tab and sent to authenticated Hired endpoints over HTTPS in production. They are cleared on disconnect, sign-out, or reload. They are not saved by Hired in MongoDB or browser storage. A browser extension, developer tools, or scripts with access to the current page can still observe in-memory data. Keep provider keys out of screenshots, support messages, and logs. Résumé files and resulting reports continue to be stored in MongoDB.

The API limits connection tests to 8 and analyses to 5 per signed-in user per minute using expiring MongoDB counters. The Atlas database user must be able to write the counters and create their TTL index. Provider calls time out after 12 seconds for tests and 35 seconds for analysis. Allow at least 60 seconds for the Vercel backend function to cover database connection, file retrieval, and analysis.

## Deploy to Vercel from GitHub

1. Import the repository as a multi-service project using the repository root.
2. Add `MONGO_URI` (MongoDB Atlas connection string) and `JWT_SECRET` (a random secret) to the Vercel project. Add `GEMINI_API_KEY` only if you want to offer Hired’s default Gemini connection. An optional `GEMINI_MODEL` overrides its model. Allow the API runtime to connect to the database.
3. Deploy and check `/api/health`, refresh `/jobs`, and test the attachment and resume analysis flows with a synthetic PDF. The browser uses the same-origin `/api` route.

The root configuration routes `/api/*` to Express and the remaining requests to React. The static React service has no server-side calls to bind. After linking the Vercel project, run `vercel dev` from the repository root to test routing locally.

New application attachments and analyzer PDFs are stored in MongoDB. The API still supports legacy disk references where the original files are present. Migrate those files and update their references before moving an existing deployment to Vercel. New uploads are limited to 4 MB to leave room for multipart metadata.

## 📦 Building for Production

### Frontend Production Build
```bash
cd client
npm run build
```
Creates an optimized static production bundle in `client/build/`.

### Backend Production Execution
```bash
cd server
npm start
```

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
