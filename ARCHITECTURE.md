# GuruVani (गुरुवाणी) — Personal Sanskrit Teaching AI Architecture

## Overview
GuruVani is a personal Sanskrit Acharya & Gurukul learning studio built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, and a layered server architecture backed by an atomic JSON data store (`data/sanskrit-db.json`) and local uploaded media storage (`data/uploads/`).

## Layered Architecture

```
sanskrit-guru/
├── data/
│   ├── sanskrit-db.json          # Atomic file-backed store (write-mutex serialized)
│   └── uploads/                  # Stored chapter photos, PDFs, and camera homework photos
└── src/
    ├── proxy.ts                  # Next.js 16 Proxy: optimistic auth cookie guard on protected routes
    ├── domain/
    │   ├── types.ts              # Core entities: UserAccount, Chapter, Lesson, Summary, TestAttempt, HomeworkAssignment, TrackerEntry, LessonNotification, VoiceSession
    │   └── seedData.ts           # Pre-seeded demo student, Sanskrit chapters (Subhashitani, Bhagavad Gita Ch. 2, Sandhi Prakaranam), tests, homework, tracker, notifications
    ├── lib/
    │   ├── authCookie.ts         # HMAC-SHA256 signed HttpOnly session cookie
    │   ├── password.ts           # Node crypto.scryptSync salted password hashing
    │   └── pdfExtractor.ts       # Server-side PDF text extraction via unpdf
    ├── repositories/
    │   ├── db.ts                 # Atomic JSON persistence & upload path helpers
    │   ├── userRepository.ts     # Accounts, sessions, profile & AI provider preferences
    │   ├── chapterRepository.ts  # Chapters, bilingual summaries (EN/HI), structured lessons
    │   ├── assessmentRepository.ts # Tests, attempts, homework & camera photo cross-checks
    │   ├── trackerRepository.ts  # Classes attended, tests done, homeworks done, lesson notifications
    │   └── voiceRepository.ts    # Verbal Acharya conversation logs
    ├── services/
    │   ├── aiService.ts          # Multimodal AI client (OpenRouter / Gemini / OpenAI + PDF text + Vision + Offline Sanskrit Pedagogical Fallback)
    │   ├── authService.ts        # Sign Up, Sign In, Demo Student sign-in, session validation
    │   ├── chapterService.ts     # Photo/PDF chapter upload -> full explanation, bilingual EN/HI summary, and 4-step regular lessons
    │   ├── tutorService.ts       # Verbal Acharya dialogue engine in Hindi/English/Sanskrit
    │   ├── testService.ts        # Test generation, grading, and AI progress diagnostic report
    │   ├── homeworkService.ts    # Regular homework generation, camera photo submission, AI Vision cross-check
    │   └── trackerService.ts     # Attendance/completion tracking + scheduled lesson notification engine
    ├── app/
    │   ├── auth/page.tsx         # Dedicated Sign In / Sign Up page
    │   ├── page.tsx              # Gurukul Dashboard (Lesson reminders, quick upload, active homework, weekly tracker)
    │   ├── chapters/page.tsx     # Chapter Photo/PDF Upload, Bilingual Summarizer (EN/HI), Full Explanation & Regular Lessons
    │   ├── tutor/page.tsx        # Verbal Acharya Studio (Web Speech API mic + TTS + interactive Q&A)
    │   ├── tests/page.tsx        # Regular Tests & Quiz Engine with bilingual explanations
    │   ├── homework/page.tsx     # Regular Homework + Live Camera Viewfinder + Photo Upload + AI Cross-Check
    │   ├── tracker/page.tsx      # Mark Classes Attended, Tests Done & Homeworks Done
    │   ├── progress/page.tsx     # Score Analytics, Skill Mastery & AI Study Report
    │   ├── settings/page.tsx     # Language (EN/HI), Daily Lesson Reminder Time, Notification Permissions & AI Provider Config
    │   └── api/                  # REST Route Handlers
    ├── context/
    │   └── GuruContext.tsx       # Client state, bilingual toggle, live notification & reminder scheduler
    └── components/
        ├── AppShell.tsx          # Responsive sidebar + topbar with language switch & notification bell
        ├── NotificationCenter.tsx# Interactive lesson reminder drawer + Web Notification API integration
        ├── CameraCapture.tsx     # Live WebRTC getUserMedia camera capture + file upload
        ├── ChapterSummarizerCard.tsx # Dedicated Photo/PDF Bilingual Summarizer (Hindi/English)
        └── LessonPlayer.tsx      # Interactive regular lesson walkthrough
```
