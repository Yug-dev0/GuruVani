<div align="center">

# ॐ GuruVani (गुरुवाणी)

**Personal AI Sanskrit & Bhagavad Gita Study Sanctuary**

Upload school Sanskrit textbook PDFs or chapter photos for bilingual (**English & हिन्दी**) walkthroughs, listen to all **18 Adhyayas of the Shrimad Bhagavad Gita** with soft neural voices, converse hands-free with a live **Verbal Acharya**, take **written handwritten-paper & Duolingo-style oral exams**, cross-check notebook homework via camera, and track study mastery—backed by **Firebase** & multi-key AI failover.

[![Next.js](https://img.shields.io/badge/Next.js-16-1f2421?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-2f5249?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-2f5249?style=flat-square&logo=tailwindcss)](https://tailwindcss.com/)
[![Firebase](https://img.shields.io/badge/Firebase-Firestore_%26_Storage-6d5b4b?style=flat-square&logo=firebase)](https://firebase.google.com/)
[![Gemini + Groq](https://img.shields.io/badge/AI-Gemini_%2B_Groq_%2F_Grok-2f5249?style=flat-square)](#ai-engine--multi-key-pool)

</div>

---

## Visual Tour

### Sacred Landing Sanctuary & Study Overview
> Serene manuscript aesthetic built with printed-book serif Devanagari typography (`Noto Serif Devanagari`) and zero visual clutter.

| Sacred Landing Sanctuary (`/welcome`) | Study Overview Dashboard (`/`) |
| :---: | :---: |
| ![GuruVani Landing Sanctuary](docs/screenshots/landing.png) | ![GuruVani Study Overview Dashboard](docs/screenshots/overview.png) |

---

### Core Learning Modules

| Textbook PDF & Photo Lessons (`/chapters`) | Complete 18-Adhyaya Bhagavad Gita Audio (`/gita`) |
| :---: | :---: |
| ![Textbook Chapters Full Explanation](docs/screenshots/chapters.png) | ![Bhagavad Gita 18 Adhyayas Audio Studio](docs/screenshots/gita.png) |
| **Upload single chapter photos/PDFs or split full school books** into chapter-wise bilingual summaries, worked examples, Pada-chheda, Anvaya, and 4 progressive lessons. Automatically overrides corrupted non-Unicode PDF text layers via Vision OCR. | **All 18 Adhyayas (700+ shlokas)** with Sanskrit recitation, word meanings (शब्दार्थ), Hindi & English explanations, calm Neural TTS voices (*Swara*, *Madhur*, *Neerja*, *Prabhat*), jump chips, and persistent server caching. |

| Live Two-Way Verbal Acharya (`/tutor`) | Written Paper & Oral Voice Exams (`/tests`) |
| :---: | :---: |
| ![Verbal Acharya Voice Studio](docs/screenshots/tutor.png) | ![Written Paper and Oral Voice Exams](docs/screenshots/tests.png) |
| **Speak directly in Sanskrit, Hindi, or English** via `MediaRecorder` + Gemini / Groq Whisper transcription with live waveform feedback and calm single-voice audio replies. | **Three exam modes**: Handwritten **Written Paper Photo** grading via Vision AI, **Duolingo-style Oral Voice Challenge**, and adaptive **MCQ Quizzes**—all rendered in clean book-grade Devanagari. |

| Camera Homework Cross-Check (`/homework`) | Mastery Analytics & Score Reports (`/progress`) |
| :---: | :---: |
| ![Camera Homework Cross-Check](docs/screenshots/homework.png) | ![Progress and Mastery Reports](docs/screenshots/progress.png) |
| **Snap or upload notebook photos** from desktop/mobile camera to receive line-by-line Sanskrit grammar feedback, Devanagari corrections, and accuracy scoring. | **Diagnostic analytics** tracking lessons completed, written/oral/quiz score trends, skill accuracy (*Vocabulary*, *Sandhi & Grammar*, *Translation*, *Comprehension*), and study attendance. |

---

## Key Capabilities

- **Full-Chapter Textbook Intelligence**: Analyzes uploaded Sanskrit chapter photos or multi-chapter school textbook PDFs into bilingual English & Hindi overviews, full chapter walkthroughs with worked real-life examples, word-by-word vocabulary, Sandhi splits, and interactive step-by-step lessons.
- **Unicode Devanagari Hygiene**: Detects legacy broken PDF encodings (such as detached vowel matras rendering `◌` dotted circles) and invokes Gemini Vision directly on the PDF pages while sanitizing output clusters cleanly ([`src/lib/devanagariClean.ts`](src/lib/devanagariClean.ts)).
- **Complete Bhagavad Gita Audio Player**: Covers Adhyaya 1 through 18 with range loading, one-click *Next 10 Verses* / *Load Full Adhyaya* batching, balanced Sanskrit & Hindi speech rates via `msedge-tts`, and persistent verse caching (`guruvani_gita` in Firestore or `data/gita-cache.json` locally).
- **Hands-Free Voice & Pronunciation Studio**: Reliable browser audio capture (`MediaRecorder` + RMS level meter) backed by server transcription (`/api/voice/transcribe`) and single-generation neural playback (`calmVoice.ts`) so audio streams never double-play.
- **Study Tracker & Daily Reminders**: Mark classes attended, homework finished, and tests completed with automated daily Sanskrit lesson notifications.

---

## AI Engine & Multi-Key Pool

GuruVani implements a resilient provider chain with round-robin rotation and automatic 60-second cooldown handling on HTTP `429` / quota responses ([`src/lib/aiKeyPool.ts`](src/lib/aiKeyPool.ts), [`src/services/aiService.ts`](src/services/aiService.ts)):

1. **Per-User Custom Key (Optional)**: Encrypted with AES-256-GCM inside Settings (`enc:v2`), auto-detecting Gemini (`AIza...`/`AQ...`), Groq (`gsk_...`), xAI Grok (`xai-...`), or OpenRouter (`sk-or-...`).
2. **Primary Server Gemini Pool** (`GEMINI_API_KEY` / `GEMINI_API_KEYS`): Powers multimodal PDF Vision OCR, handwritten paper/homework photo grading, voice transcription, and Sanskrit analysis (`gemini-2.5-flash` -> `gemini-2.5-flash-lite` -> `gemini-2.0-flash`).
3. **Groq Pool Failover** (`GROQ_API_KEYS`): Automatically rotates across all comma-separated `gsk_...` keys (`llama-3.3-70b-versatile` for text/JSON, `meta-llama/llama-4-scout-17b-16e-instruct` for images, and `whisper-large-v3-turbo` for voice transcription).
4. **xAI Grok / OpenRouter / OpenAI Failover** (`XAI_API_KEYS`, `OPENROUTER_API_KEYS`, `OPENAI_API_KEYS`): Seamless secondary fallback pools.

Inspect live provider readiness and key pool counts (without exposing secrets) at **`GET /api/health`**.

---

## Zero-Trust Security Architecture

| Protection Layer | Implementation |
| :--- | :--- |
| **Database & Storage Lockdown** | `firestore.rules` and `storage.rules` enforce `allow read, write: if false;` against direct client access. Every read/write routes exclusively through authenticated Next.js API routes via **Firebase Admin SDK** scoped by `userId`. |
| **Authentication & Sessions** | `scrypt` per-user salted password hashing (`crypto.timingSafeEqual`), 8+ character alphanumeric password enforcement, and domain-separated HMAC-SHA256 `HttpOnly` session cookies (`src/lib/sessionToken.ts`). |
| **Encrypted Secret Vault** | User-supplied AI API keys are encrypted at rest with **AES-256-GCM** using domain-separated key derivation before persistence (`src/lib/cryptoVault.ts`). |
| **Proxy & CSRF Defense** | `src/proxy.ts` verifies session token signatures prior to protected routes, validates `Origin` & `sec-fetch-site` on all mutating `/api/*` requests (`ALLOWED_ORIGINS` supported for Vercel -> Render bridging), and attaches strict `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Strict-Transport-Security`. |
| **Upload & Quota Hygiene** | Magic-byte inspection (`src/lib/fileValidation.ts`) blocks disguised non-PDF/non-image payloads, served files carry `Content-Security-Policy: default-src 'none'; sandbox`, and `isUserRateLimited` guards all auth, AI, and TTS endpoints. |

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack, React 19, TypeScript)
- **Styling & Typography**: Tailwind CSS v4, `Plus Jakarta Sans`, `Newsreader`, `Noto Serif Devanagari`, `Noto Sans Devanagari`, `Lucide Icons`
- **Database & File Storage**: Firebase Cloud Firestore + Firebase Storage (`firebase-admin`) with automatic local JSON/disk fallback for offline development
- **AI & Audio**: Google Gemini (`gemini-2.5-flash`), Groq (`llama-3.3-70b-versatile` & `whisper-large-v3-turbo`), xAI Grok, Neural TTS (`msedge-tts`), PDF extraction (`unpdf`)

---

## Local Development Setup

```bash
# 1. Clone the repository
git clone https://github.com/Yug-dev0/GuruVani.git
cd GuruVani

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env.local
# Add at minimum GEMINI_API_KEY (and Firebase credentials if testing cloud storage)

# 4. Run locally
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Quality Checks
```bash
npm run typecheck
npm run lint
npm run build
```

---

## Production Deployment (Vercel Frontend + Render Backend + Firebase)

1. **Firebase Setup**:
   - Create a project in Firebase Console, enable **Firestore Database** and **Storage**, and publish [`firestore.rules`](firestore.rules) & [`storage.rules`](storage.rules).
   - Generate a Service Account private key JSON (`Project Settings -> Service accounts`) to obtain `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, and `FIREBASE_STORAGE_BUCKET`.
2. **Backend on Render**:
   - Create a Web Service / Blueprint from this repo using [`render.yaml`](render.yaml) (health check: `/api/health`).
   - Add `GEMINI_API_KEY`, optional `GROQ_API_KEYS` / `XAI_API_KEYS`, Firebase Admin credentials, `ENABLE_DEMO_LOGIN=false`, and `NEXT_PUBLIC_ENABLE_DEMO_LOGIN=false`.
3. **Frontend on Vercel**:
   - Import this repository on Vercel and set `BACKEND_URL` to your live Render URL (`https://<service>.onrender.com`), matching `SESSION_SECRET` with Render, and demo flags set to `false`.
   - Set `ALLOWED_ORIGINS` on Render to your live Vercel URL (`https://<app>.vercel.app`) so proxied `/api/*` requests pass CSRF validation cleanly.
