# EyeDoc – Technical Diagrams (Mermaid)

All diagrams below accurately reflect the implemented **EyeDoc – AI-Based Retinal Disease Detection and Online Doctor Consultation Platform** on branch `phase6-final-evaluation`. No unimplemented modules or external services are depicted as active.

---

## 1. System Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Client Layer (Browser / Mobile)"]
        UI["Next.js App Router Pages\n(React 19, Tailwind CSS 4)"]
    end

    subgraph WebServer["Application Server (Next.js 16.1.6 — Port 3000)"]
        Proxy["proxy.ts\n(Route Gate)"]
        Auth["Better Auth 1.4.18\n(/api/auth/[...all])"]
        Actions["Server Actions\n(profile, directory, dashboard,\nscan, consultation)"]
        ScanAPI["POST /api/scans\nGET /api/scans/[scanId]/image"]
        PdfAPI["GET /api/reports/[scanId]/pdf\n(pdf-lib)"]
        MsgAPI["GET/POST /api/appointments/\n[appointmentId]/messages"]
        VidAPI["GET /api/appointments/\n[appointmentId]/video"]
        GridFS["GridFS Utility\n(bucket: oct_scans)"]
    end

    subgraph ML["ML Inference Service (FastAPI — Port 8000)"]
        Health["GET /health & GET /"]
        Predict["POST /predict\n(Validation + Heuristics)"]
        Model["MobileNetV3Large (.h5)\n160x160x3 | 4 Classes"]
    end

    subgraph DB["Persistence Layer (MongoDB Atlas — IPv4 family:4)"]
        BAColl["Better Auth Collections\nuser, session, account, verification"]
        AppColl["Mongoose Domain Collections\npatient_profiles, doctor_profiles,\npatient_doctor_relationships,\nscan_records, reports, appointments,\nmessages, notifications"]
        Bucket["GridFS Collections\noct_scans.files & oct_scans.chunks"]
    end

    subgraph Optional["Optional External Providers (Unconfigured by Default)"]
        Resend["Resend Email\n(skips if key unset)"]
        Inngest["Inngest Events\n(skips if key unset)"]
        Jitsi["Jitsi / 8x8.vc Video\n(requires VIDEO_JITSI_DOMAIN)"]
    end

    UI --> Proxy --> Actions
    UI --> Auth
    UI --> ScanAPI
    UI --> PdfAPI
    UI --> MsgAPI
    UI --> VidAPI

    Auth --> BAColl
    Actions --> AppColl
    ScanAPI --> Predict
    Predict --> Model
    ScanAPI --> GridFS --> Bucket
    ScanAPI --> AppColl
    PdfAPI --> AppColl
    PdfAPI --> GridFS
    MsgAPI --> AppColl
    VidAPI -.->|"Only if VIDEO_JITSI_DOMAIN set"| Jitsi
    Auth -.->|"Optional"| Resend
    Auth -.->|"Optional"| Inngest
```

---

## 2. Use Case Diagram

```mermaid
flowchart LR
    Visitor["Unauthenticated Visitor"]
    Patient["Patient"]
    Doctor["Doctor"]
    ML["FastAPI ML Service"]

    subgraph EyeDoc["EyeDoc Platform"]
        UC1["View Homepage"]
        UC2["Register / Login (Patient)"]
        UC3["Doctor Onboarding (Invite Code) / Login"]
        UC4["Manage Profile"]
        UC5["Upload Grayscale OCT Scan"]
        UC6["Run AI Disease Classification"]
        UC7["View Persistent Result & History"]
        UC8["Explicitly Share/Revoke Scan"]
        UC9["Discover & Filter Doctors"]
        UC10["Configure Availability Schedule"]
        UC11["Book Consultation Appointment"]
        UC12["Confirm / Reject / Cancel / Complete"]
        UC13["Private Appointment Chat"]
        UC14["Request Video Room (Provider-Gated)"]
        UC15["Review Shared Scan & Notes"]
        UC16["Download PDF Report"]
        UC17["View In-App Notifications"]
        UC18["View Live Dashboard Analytics"]
    end

    Visitor --> UC1
    Visitor --> UC2
    Visitor --> UC3

    Patient --> UC4
    Patient --> UC5
    UC5 --> UC6
    UC6 --> ML
    Patient --> UC7
    Patient --> UC8
    Patient --> UC9
    Patient --> UC11
    Patient --> UC12
    Patient --> UC13
    Patient --> UC14
    Patient --> UC16
    Patient --> UC17
    Patient --> UC18

    Doctor --> UC4
    Doctor --> UC10
    Doctor --> UC12
    Doctor --> UC13
    Doctor --> UC14
    Doctor --> UC15
    Doctor --> UC16
    Doctor --> UC17
    Doctor --> UC18
```

---

## 3. Data Flow Diagram — Level 0 (Context Diagram)

```mermaid
flowchart LR
    P["Patient"] -->|"Registration, login, OCT image,\nshare consent, booking, chat messages"| ED["EyeDoc Platform\n(Next.js + FastAPI + MongoDB)"]
    ED -->|"AI screening class & confidence,\nPDF report, doctor list, status,\nchat history, notifications"| P

    D["Doctor"] -->|"Login, availability, confirm/reject,\nreview notes, consultation notes, chat"| ED
    ED -->|"Authorized patients, shared OCT scans,\nappointments, chat messages,\nPDF reports, analytics"| D

    ED -->|"Optional email event"| Opt["Optional Services\n(Resend / Inngest / Jitsi)"]
```

---

## 4. Data Flow Diagram — Level 1

```mermaid
flowchart TB
    P["Patient"]
    D["Doctor"]

    P1["1.0 Authentication &\nRBAC (Better Auth)"]
    P2["2.0 Profile & Consent\nDirectory Management"]
    P3["3.0 OCT Upload &\nML Inference"]
    P4["4.0 Scan Review &\nPDF Report Generator"]
    P5["5.0 Scheduling &\nConsultation Room"]
    P6["6.0 Notifications &\nLive Dashboards"]

    D1[("D1: Better Auth\nuser / session / account")]
    D2[("D2: Profiles &\nRelationships")]
    D3[("D3: scan_records &\noct_scans GridFS")]
    D4[("D4: reports")]
    D5[("D5: appointments &\nmessages")]
    D6[("D6: notifications")]

    P & D -->|"Credentials"| P1
    P1 <--> D1

    P & D -->|"Profile / Consent updates"| P2
    P2 <--> D2

    P -->|"OCT file (<=10MB)"| P3
    P3 -->|"Persisted scan + GridFS image"| D3
    P3 -->|"Prediction JSON"| P

    P -->|"Explicit share/revoke"| D3
    D -->|"Review notes & recommendation"| P4
    D3 -->|"Authorized scan + image"| P4
    P4 <--> D4
    P4 -->|"Real PDF bytes (pdf-lib)"| P & D

    D -->|"Availability schedule"| D2
    P -->|"Book slot + 1 optional scan"| P5
    D -->|"Confirm / Reject / Complete"| P5
    P & D <-->|"Chat messages"| P5
    P5 <--> D5
    P5 -->|"Status / message events"| P6
    P6 <--> D6
    P6 -->|"Live counts & alerts"| P & D
```

---

## 5. Entity Relationship Diagram

```mermaid
erDiagram
    user {
        string id PK
        string name
        string email UK
        string role "patient | doctor (input:false)"
        boolean emailVerified
        date createdAt
    }

    session {
        string id PK
        string userId FK
        string token UK
        date expiresAt
    }

    account {
        string id PK
        string userId FK
        string providerId
        string password "hashed"
    }

    patient_profiles {
        ObjectId _id PK
        string userId UK "FK -> user.id"
        string fullName
        number age
        string gender
        string phone
        string address
        string emergencyContact
        string medicalNotes
    }

    doctor_profiles {
        ObjectId _id PK
        string userId UK "FK -> user.id"
        string fullName
        string email
        string specialization
        string qualifications
        number experienceYears
        string hospitalOrClinic
        string consultationAvailability
        object availabilitySchedule "days, startTime, endTime, slotDurationMinutes, timezone"
        string bio
        string verificationStatus "unverified | pending | verified"
    }

    patient_doctor_relationships {
        ObjectId _id PK
        string patientId "FK -> user.id"
        string doctorId "FK -> user.id"
        string status "active | revoked"
        array consentScope "profile, scans, reports"
        date authorizedAt
        date revokedAt
    }

    scan_records {
        ObjectId _id PK
        string patientId "FK -> user.id"
        string uploadedByUserId "FK -> user.id"
        string fileName
        string gridFsFileId "oct_scans.files._id"
        string mimeType
        number fileSizeBytes
        string modelName "MobileNetV3Large"
        string modelVersion "1.0.0"
        string mlStatus "ok | uncertain"
        string predictedClass "CNV | DME | DRUSEN | NORMAL | Uncertain Prediction"
        number confidence "0..1"
        object probabilities "CNV, DME, DRUSEN, NORMAL"
        array sharedWithDoctorIds "explicit per-scan consent"
        string reviewStatus "unshared | pending_review | reviewed"
    }

    reports {
        ObjectId _id PK
        string reportCode UK
        ObjectId scanId FK "-> scan_records._id"
        string patientId "FK -> user.id"
        string doctorId "FK -> user.id"
        string reviewedByName
        string status "draft | reviewed | finalized"
        string reviewType "ai_only | doctor_reviewed"
        boolean furtherAssessmentRecommended
        string clinicalNotes
        string disclaimer
        date reviewedAt
    }

    appointments {
        ObjectId _id PK
        string patientId "FK -> user.id"
        string doctorId "FK -> user.id"
        ObjectId scanId FK "nullable"
        array sharedScanIds
        date scheduledAt
        number durationMinutes
        string timezone
        string status "pending | confirmed | rejected | cancelled | completed"
        string reason
        string rejectionReason
        string consultationNotes
        string meetingRoomId "192-bit CSPRNG on confirm"
        date completedAt
    }

    messages {
        ObjectId _id PK
        ObjectId appointmentId FK "-> appointments._id"
        string senderId "FK -> user.id"
        string senderRole "patient | doctor"
        string body
        date readAt
        date createdAt
    }

    notifications {
        ObjectId _id PK
        string userId "FK -> user.id"
        string type "appointment_* | new_message"
        string title
        string message
        string link
        boolean read
        date createdAt
    }

    user ||--o{ session : has
    user ||--o{ account : has
    user ||--o| patient_profiles : profile
    user ||--o| doctor_profiles : profile
    user ||--o{ patient_doctor_relationships : authorizes
    user ||--o{ scan_records : owns
    scan_records ||--o{ reports : generates
    user ||--o{ appointments : books
    appointments ||--o{ messages : contains
    appointments }o--o{ scan_records : references_shared
    user ||--o{ notifications : receives
```

---

## 6. AI Retinal OCT Prediction Pipeline

```mermaid
flowchart LR
    A["Authenticated Upload\n(JPG / PNG / WEBP <= 10 MB)"] --> B["Next.js POST /api/scans\n(Session + Type + Size Check)"]
    B --> C["FastAPI POST /predict\n(MAX_IMAGE_PIXELS=25M, verify)"]
    C --> D["Resize 160x160 RGB\n(img_to_array)"]
    D --> E{"Heuristics:\nColor var > 10?\nOverall std < 10?"}
    E -->|"Fails"| F["HTTP 422\nInvalid Image"]
    E -->|"Passes"| G["mobilenet_v3.preprocess_input\n(keeps [0,255]; internal Rescaling -> [-1,1])"]
    G --> H["MobileNetV3Large (.h5)\n5,511,436 params | Softmax(4)"]
    H --> I{"Top confidence\n>= 0.65?"}
    I -->|"No"| J["HTTP 200\nstatus: uncertain\nUncertain Prediction"]
    I -->|"Yes"| K["HTTP 200\nstatus: ok\nCNV | DME | DRUSEN | NORMAL"]
    J & K --> L["Store Image in GridFS (oct_scans)\n& Immutable ScanRecord in MongoDB"]
    L --> M["Redirect to /result/[scanId]\n(Server-Verified Persistent Page)"]
```

---

## 7. Patient Workflow

```mermaid
flowchart TD
    S["Sign Up / Log In (/patient-login)"] --> D["Patient Dashboard (/patient-portal)"]
    D --> P["Complete Profile (/patient-portal/profile)"]
    D --> U["Upload Grayscale OCT (/scan)"]
    U --> R["Persistent Result (/result/[scanId])"]
    R --> PDF["Download AI-Only PDF Report"]
    R --> SH["Explicitly Share Scan with Doctor"]
    D --> DOC["Doctor Directory (/patient-portal/doctors)"]
    DOC --> BK["Select Slot + Optional Single Scan\nRequest Appointment"]
    BK --> C["Consultations (/patient-portal/consultations)"]
    C --> RM["Room (/consultations/[appointmentId])\nPrivate Chat + Provider-Gated Video"]
    RM --> H["History & Doctor-Reviewed PDF"]
```

---

## 8. Doctor Workflow

```mermaid
flowchart TD
    S["Invite-Gated Onboarding /\nDoctor Login (/sign-in)"] --> D["Doctor Dashboard (/dashboard)"]
    D --> ST["Profile & Availability Schedule\n(/dashboard/settings)"]
    D --> PT["Authorized Patient Directory\n(/dashboard/patients)"]
    D --> SC["Shared Screenings Queue\n(/dashboard/screenings)"]
    SC --> RV["Open Scan + Add Separate Review Notes\n(/dashboard/screenings/[scanId])"]
    RV --> RP["Finalize Doctor-Reviewed PDF Report\n(/dashboard/reports)"]
    D --> AP["Consultation Requests\n(/dashboard/consultations)"]
    AP --> CF["Confirm (Generates 192-bit Room ID)\nor Reject Appointment"]
    CF --> RM["Room (/consultations/[appointmentId])\nPrivate Chat + Shared Scan + Notes"]
    RM --> CO["Mark Consultation Completed"]
    D --> AN["Live Screening Analytics\n(/dashboard/analytics)"]
```

---

## 9. Online Consultation Sequence Diagram

```mermaid
sequenceDiagram
    participant P as Patient Browser
    participant N as Next.js Server
    participant DB as MongoDB Atlas
    participant D as Doctor Browser

    P->>N: getDoctorAvailableSlots(doctorId, date)
    N->>DB: Query DoctorProfile + active Appointments
    DB-->>N: Schedule & booked intervals (overlap-checked)
    N-->>P: Open time slots

    P->>N: requestAppointment(doctorId, slotISO, reason, optionalScanId)
    N->>DB: Check interval overlap + unique index + share 1 scan
    DB-->>N: Appointment(pending) + Notification(doctor)
    N-->>P: 200 Request submitted

    D->>N: transitionAppointmentStatus(id, "confirm")
    N->>DB: Set status="confirmed" + 192-bit CSPRNG meetingRoomId
    N->>DB: Create Notification(patient)
    N-->>D: Appointment confirmed

    P->>N: POST /api/appointments/[id]/messages
    N->>DB: Save Message (participant verified) + Notification(doctor)
    N-->>P: 201 Created

    D->>N: GET /api/appointments/[id]/messages (4s poll)
    N->>DB: Mark patient messages readAt + fetch thread
    N-->>D: Ordered message history

    P->>N: GET /api/appointments/[id]/video
    N->>DB: Verify participant + status==="confirmed" + meetingRoomId
    alt VIDEO_JITSI_DOMAIN configured
        N-->>P: { configured: true, domain, roomName }
    else Not configured
        N-->>P: { configured: false, message }
    end

    D->>N: transitionAppointmentStatus(id, "complete", consultationNotes)
    N->>DB: Save status="completed", completedAt, notes + Notification(patient)
    N-->>D: Consultation completed
```
