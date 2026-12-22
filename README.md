# EyeDoc – AI-Based Retinal Disease Detection and Online Doctor Consultation Platform

EyeDoc is a full-stack academic final-year B.Tech Computer Science and Engineering platform that combines grayscale retinal Optical Coherence Tomography (OCT) AI-assisted screening (`MobileNetV3Large`) with consent-scoped patient-doctor management, medical PDF report generation, appointment scheduling, private chat, and in-app notifications.

> **Disclaimer:** EyeDoc is an academic prototype for informational and screening-support purposes only. It is **not** clinically certified, **not** HIPAA/FDA-compliant, and its AI predictions are **not** confirmed medical diagnoses.

---

## Problem Statement

Retinal conditions such as Choroidal Neovascularization (CNV), Diabetic Macular Edema (DME), and Drusen can cause progressive vision loss if not evaluated promptly. Access to retinal specialists and structured preliminary screening tools is often limited, while uncoordinated sharing of medical scans across informal channels raises privacy concerns.

## Objectives

1. Provide a web-based screening workflow that classifies grayscale retinal OCT scans into `CNV`, `DME`, `DRUSEN`, or `NORMAL` using the preserved `MobileNetV3Large` model (with a 65% confidence uncertainty threshold).
2. Enforce role-based authentication (`patient` / `doctor`) and explicit, per-scan consent before doctors can view patient records or medical images.
3. Keep AI-generated outputs strictly separated from doctor review notes and clinical observations.
4. Generate real, downloadable PDF screening reports backed by MongoDB and GridFS.
5. Support online doctor discovery, overlap-safe appointment booking, appointment lifecycle management, private messaging, notifications, and provider-gated video room authorization.

---

## Major Features

- **Authentication & RBAC (Better Auth 1.4.18):** Email/password registration and login, server-enforced `patient` and `doctor` roles (`input: false` prevents privilege escalation), invite-code-gated `/doctor-onboarding`, server-side session checks across layouts, API routes, and server actions.
- **Consent-Scoped Patient & Doctor Management:** Patients manage their own profiles and explicitly grant/revoke doctor access. Doctors view only authorized patients via a searchable, paginated directory. Patients discover doctors via a searchable/filterable directory.
- **AI Retinal OCT Screening (`POST /api/scans` → FastAPI `POST /predict`):** Authenticated server-side proxy validates file type/size (`JPG`/`PNG`/`WEBP`, ≤10 MB), forwards to FastAPI, rejects color RGB/blank inputs (`422`), flags predictions below 65% confidence as `Uncertain Prediction`, stores images privately in MongoDB GridFS (`oct_scans`), and saves immutable `ScanRecord` documents.
- **Persistent Results & Explicit Scan Sharing (`/result/[scanId]`):** Server-authorized result pages showing probabilities, class distribution, warnings, and per-scan doctor sharing/revocation toggles.
- **Doctor Review & Real PDF Reports (`pdf-lib`):** Doctors add review notes separately from original AI outputs. Real A4 PDF reports are generated on demand with distinct `AI-GENERATED (UNREVIEWED)` vs `DOCTOR-REVIEWED REPORT` badges and embedded PNG/JPEG OCT scans (with honest fallback text for WEBP).
- **Online Doctor Consultation:**
  - Configurable weekly availability schedules & slot durations (`15/20/30/45/60 min`).
  - Overlap-safe booking (interval overlap check + MongoDB unique partial index `{ doctorId, scheduledAt }` on `pending`/`confirmed`).
  - State machine: `pending`, `confirmed` (generates 192-bit CSPRNG `meetingRoomId`), `rejected`, `cancelled`, `completed`.
  - Private appointment-scoped chat with 4-second polling, `readAt` receipts, and per-user rate limiting (`20 msg / 10s`).
  - Provider-gated video consultation endpoint (`/api/appointments/[appointmentId]/video`) — requires explicit `VIDEO_JITSI_DOMAIN` configuration.
  - Database-backed in-app notifications (`/notifications`).
- **Live Database Dashboards & Analytics:** All counts, histories, and class distributions reflect real MongoDB data with honest empty states.

---

## Technology Stack & Verified Versions

| Layer | Technology | Version |
|---|---|---|
| Frontend / Full-Stack | Next.js (App Router), React, TypeScript | `16.1.6` / `19.2.3` / `5.9.3` (dev `^5`) |
| Styling & UI | Tailwind CSS, Radix UI, Lucide React, Sonner | `4.2.0` / `1.4.3` / `0.575.0` / `2.0.7` |
| Forms & Validation | React Hook Form, Zod, `@hookform/resolvers` | `7.71.2` / `4.3.6` / `5.2.2` |
| Auth & Security | Better Auth | `1.4.18` |
| Database & ODM | MongoDB Atlas (IPv4 `family: 4`), Mongoose, `mongodb` GridFS | `9.2.1` / `7.1.0` |
| PDF Generation | `pdf-lib` | `1.17.1` |
| Optional Integrations | Resend, Inngest | `6.9.2` / `3.52.3` |
| ML Microservice | Python, FastAPI, Uvicorn | `3.10.4` / `0.133.0` / `0.41.0` |
| Deep Learning | TensorFlow / Keras, NumPy, Pillow | `2.10.0` / `1.24.3` / `12.1.1` |
| Runtime | Node.js / npm | `v26.13.1` / `11.20.0` |

---

## Repository Structure

```text
OptiCare_AI_NEW/
├── README.md                         # This documentation
├── docker-compose.dev.yml            # Optional local MongoDB fallback
├── docs/
│   ├── DEMO_GUIDE.md                 # Evaluation script & troubleshooting
│   ├── diagrams.md                   # 9 Mermaid technical diagrams
│   ├── sample_report_synthetic.pdf   # Synthetic generated PDF sample
│   ├── ml-evaluation/                # Verified model_metadata.json (no fabricated metrics)
│   └── screenshots/                  # Genuine captured UI screenshots (when available)
├── ml-service/
│   ├── main.py                       # FastAPI inference API (/health, /predict)
│   ├── evaluate_model.py             # Reproducible held-out test-set evaluator
│   ├── requirements.txt
│   ├── .env.example
│   └── model/
│       └── trained_eye_disease_model.h5  # Preserved MobileNetV3Large weights (63.67 MB)
├── web-app/
│   ├── app/
│   │   ├── (auth)/                   # sign-in, sign-up, patient-login, doctor-onboarding
│   │   ├── (root)/page.tsx           # Homepage
│   │   ├── (root)/patient-portal/    # Dashboard, profile, scans, doctors, consultations
│   │   ├── (root)/(clinical)/        # scan, result/[scanId], consultations/[id], notifications, dashboard/*
│   │   └── api/                      # auth, scans, reports/[scanId]/pdf, appointments/[id]/messages|video
│   ├── components/                   # Header, Sidebar, forms, landing components
│   ├── lib/                          # auth, better-auth, db, models, actions, storage, pdf, consultations
│   ├── scripts/seed-dev-accounts.mjs # Idempotent dev account seeder (env-var credentials only)
│   ├── .env.example
│   ├── next.config.ts
│   └── package.json
└── EyeDoc_Final_Technical_Report.md  # Consolidated Phase 1–6 technical report
```

---

## Setup & Startup (Windows PowerShell)

### 1. Configure Environment Variables

Copy `web-app/.env.example` to `web-app/.env.local` and supply real values (never commit `.env.local`). Required keys:

- `MONGO_DB_URI`
- `BETTER_AUTH_SECRET` (32+ random characters)
- `BETTER_AUTH_URL` (`http://localhost:3000`)
- `NEXT_PUBLIC_API_URL` (`http://127.0.0.1:8000`)
- `NEXT_PUBLIC_APP_URL` (`http://localhost:3000`)

Optional keys: `ML_SERVICE_URL`, `DOCTOR_INVITE_CODE`, `VIDEO_JITSI_DOMAIN`, `JAAS_APP_ID`, `JAAS_PRIVATE_KEY`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY`.

### 2. Install Dependencies

```powershell
# Frontend / Next.js
cd web-app
npm install

# ML Service (Python 3.10)
cd ..\ml-service
pip install -r requirements.txt
```

### 3. Start Both Services

```powershell
# Terminal 1 — FastAPI ML Service (~18s cold model load on CPU)
cd "c:\Users\ROSHAN MISHRA\OneDrive\Desktop\OptiCare_AI_NEW\ml-service"
uvicorn main:app --host 127.0.0.1 --port 8000

# Terminal 2 — Next.js Web App
cd "c:\Users\ROSHAN MISHRA\OneDrive\Desktop\OptiCare_AI_NEW\web-app"
npm run dev
```

*(Production build on Windows/OneDrive: always use `npx next build --webpack` because Turbopack hits OneDrive junction-point `os error 80`.)*

### 4. Seed Synthetic Demo Accounts (Optional)

See [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md) for the repeatable PowerShell seed commands (zero hardcoded passwords).

---

## Video Consultation Configuration

By default, `VIDEO_JITSI_DOMAIN` is unset and `/api/appointments/[appointmentId]/video` honestly returns `{ configured: false }` instead of silently dropping users into an unauthenticated public room. To enable embedded video rooms, set `VIDEO_JITSI_DOMAIN` in `web-app/.env.local` (e.g., a self-hosted Jitsi server or `8x8.vc`). Note that server-side JaaS JWT signing is **not yet implemented**, so full cryptographic room enforcement requires adding JWT generation before production use.

---

## AI Model Architecture & Evaluation Status

- **Model File:** `ml-service/model/trained_eye_disease_model.h5` (`63.67 MB`, `66,765,360` bytes)
- **Architecture:** `Sequential (sequential_2)` → `MobilenetV3large` (273 sublayers, `include_top=True` 1000-unit output, internal `Rescaling` to `[-1, 1]`) → `Dense(4, softmax)`
- **Parameters:** `5,511,436` total (`5,487,036` trainable, `24,400` non-trainable)
- **Classes:** `CNV`, `DME`, `DRUSEN`, `NORMAL` (input `160×160×3`, confidence threshold `0.65`)
- **Measured Warm CPU Inference:** `86.05 ms` mean across 10 runs (`76.08–91.77 ms`)
- **Test Accuracy / Precision / Recall / F1 / Confusion Matrix:** **Unavailable** — no independent labeled held-out OCT test dataset is present in this repository. Once obtained, run:
  ```powershell
  cd ml-service
  python evaluate_model.py --test-dir "C:\path\to\OCT2017\test" --out-dir "..\docs\ml-evaluation"
  ```

---

## Known Limitations

- Video provider credentials and server-side JWT signing are not yet configured (live two-party video calls remain **blocked**).
- No held-out OCT test dataset is included, so quantitative accuracy claims cannot be asserted.
- Image-validity heuristics (`color_variance > 10`, `overall_std < 10`) reject color photos and blank images but do **not** reliably verify that arbitrary grayscale images are genuine retinal OCT scans.
- `pdf-lib` natively embeds PNG and JPEG OCT images; WEBP uploads show an honest online-preview placeholder in the PDF.
- `ml-service/requirements.txt` contains a broad `pip freeze` environment list (103 packages).
- Chat uses 4-second HTTP polling rather than WebSockets, and rate limiting is in-memory per process.

## Future Enhancements

1. Evaluate the preserved model (and explore retraining without the 1000-class bottleneck) on an independent Kermany OCT2017 test set, plus add Grad-CAM explainability.
2. Add a dedicated OCT-vs-non-OCT out-of-distribution detector.
3. Implement server-signed LiveKit or JaaS JWT tokens for private video consultations and WebSocket/SSE chat delivery.
4. Add WEBP→PNG server conversion before PDF embedding and prune `ml-service/requirements.txt`.
5. Add automated Playwright end-to-end CI tests and Redis-backed rate limiting.

---

## Documentation Links

- [EyeDoc_Final_Technical_Report.md](EyeDoc_Final_Technical_Report.md)
- [docs/diagrams.md](docs/diagrams.md)
- [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md)
- [docs/ml-evaluation/model_metadata.json](docs/ml-evaluation/model_metadata.json)
