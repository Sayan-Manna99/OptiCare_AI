import { Users, AlertTriangle, Brain, FileText } from "lucide-react";

export const DEMO_DATA_NOTICE =
  "Demonstration data only — persistent MongoDB records and online consultation workflows are scheduled for Phase 2.";

export interface DemoPatientRecord {
  id: string;
  name: string;
  age: number;
  gender: "Male" | "Female" | "Other";
  lastScan: string;
  aiResult: "CNV" | "DME" | "DRUSEN" | "NORMAL";
  confidence: string;
  status: "Pending Review" | "Reviewed" | "Follow-up Required";
  reviewPriority: "Needs Review" | "Routine" | "Follow-up";
}

export const dashboardStats = [
  {
    label: "Demo Patients",
    value: "5",
    icon: Users,
    trend: "Sample",
    color: "text-blue-400",
    bg: "bg-blue-600/10 border-blue-600/20",
  },
  {
    label: "Pending Review (Demo)",
    value: "2",
    icon: AlertTriangle,
    trend: "Sample",
    color: "text-yellow-400",
    bg: "bg-yellow-500/10 border-yellow-500/20",
  },
  {
    label: "OCT Classes Supported",
    value: "4",
    icon: Brain,
    trend: "Model",
    color: "text-purple-400",
    bg: "bg-purple-600/10 border-purple-600/20",
  },
  {
    label: "Saved DB Reports",
    value: "—",
    icon: FileText,
    trend: "Phase 2",
    color: "text-teal-400",
    bg: "bg-teal-400/10 border-teal-400/20",
  },
];

// No passwords or real patient PII are stored in mock data.
export const recentPatients: DemoPatientRecord[] = [
  {
    id: "DEMO-001",
    name: "Sample Patient A",
    age: 52,
    gender: "Male",
    lastScan: "Sample entry",
    aiResult: "CNV",
    confidence: "Sample",
    status: "Pending Review",
    reviewPriority: "Needs Review",
  },
  {
    id: "DEMO-002",
    name: "Sample Patient B",
    age: 45,
    gender: "Female",
    lastScan: "Sample entry",
    aiResult: "NORMAL",
    confidence: "Sample",
    status: "Reviewed",
    reviewPriority: "Routine",
  },
  {
    id: "DEMO-003",
    name: "Sample Patient C",
    age: 63,
    gender: "Male",
    lastScan: "Sample entry",
    aiResult: "DME",
    confidence: "Sample",
    status: "Pending Review",
    reviewPriority: "Needs Review",
  },
  {
    id: "DEMO-004",
    name: "Sample Patient D",
    age: 38,
    gender: "Female",
    lastScan: "Sample entry",
    aiResult: "DRUSEN",
    confidence: "Sample",
    status: "Reviewed",
    reviewPriority: "Routine",
  },
  {
    id: "DEMO-005",
    name: "Sample Patient E",
    age: 71,
    gender: "Male",
    lastScan: "Sample entry",
    aiResult: "CNV",
    confidence: "Sample",
    status: "Follow-up Required",
    reviewPriority: "Follow-up",
  },
];

export const clinicActivities = [
  {
    id: 1,
    type: "screening",
    message: "Demonstration entry: OCT screening queue preview",
    time: "Demo data",
    status: "normal",
  },
  {
    id: 2,
    type: "report",
    message: "Demonstration entry: report approval workflow planned for Phase 2",
    time: "Demo data",
    status: "normal",
  },
  {
    id: 3,
    type: "consultation",
    message: "Demonstration entry: online doctor booking planned for Phase 2",
    time: "Demo data",
    status: "scheduled",
  },
];

export const patientTimeline = [
  {
    date: "Sample Entry 1",
    event: "Baseline Screening (Demo)",
    result: "NORMAL",
    doctor: "Assigned Clinician",
    notes: "Demonstration placeholder. Real longitudinal history will be stored in Phase 2.",
  },
  {
    date: "Sample Entry 2",
    event: "Follow-up Screening (Demo)",
    result: "DRUSEN",
    doctor: "Assigned Clinician",
    notes: "Demonstration placeholder. Always consult a qualified ophthalmologist.",
  },
];
