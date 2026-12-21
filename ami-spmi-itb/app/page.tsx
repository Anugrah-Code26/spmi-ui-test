"use client";

import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  Building2,
  Calendar,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Info,
  FileText,
  ExternalLink,
  Sliders,
  UserCheck,
  ClipboardCheck,
  ChevronRight,
  ChevronDown,
  Search,
  Database,
  Code2,
  Plus,
  Trash2,
  Save,
  Send,
  Eye,
  X,
  Award,
  Link as LinkIcon,
  Lock,
  Unlock,
  Check,
  Sparkles,
  Server,
  Clock,
  ArrowRight,
  ListChecks,
  HelpCircle,
  RotateCcw,
  BookOpen,
  Printer,
  Download,
  History,
  FileCheck2,
  Users
} from 'lucide-react';

// ============================================================================
// 1. TYPE DEFINITIONS & CONSTANTS (Selaras dengan Skema PostgreSQL ITB)
// ============================================================================

type RoleMode = 'AUDITEE' | 'AUDITOR_1' | 'AUDITOR_2' | 'ADMIN_SPM';
type MainStage = 'EVALUASI' | 'PENGENDALIAN' | 'PENINGKATAN';

type EvaluasiStatus =
  | 'BELUM_DIBUKA'
  | 'PENGISIAN_CAPAIAN'
  | 'PEMERIKSAAN_ISIAN'
  | 'PEMERIKSAAN_SELESAI';

type PengendalianStatus =
  | 'BELUM_DIBUKA'
  | 'PENGISIAN_RTL'
  | 'SELESAI';

type PeningkatanStatus =
  | 'BELUM_DIBUKA'
  | 'SELF_CLAIM_AUDITEE'
  | 'EVALUASI_AUDITOR'
  | 'SELESAI';

type FieldType = 'NUMERIC' | 'PERCENTAGE' | 'OPTION';
type CompletionFilter = 'ALL' | 'FILLED' | 'UNFILLED';

interface FieldThreshold {
  min_value: number;
  max_value: number;
  score: number;
  label: string;
}

interface FieldOption {
  option_key: string;
  label: string;
  score_value: number;
}

interface EvidenceDoc {
  id: string;
  title: string;
  url: string;
  doc_type: 'PDF' | 'LINK_SIX' | 'SPREADSHEET';
  uploaded_at: string;
}

interface AuditorEntry {
  auditor_name: string;
  notes: string;
  confirmed_score: number;
  confirmed_category: string;
  is_submitted: boolean;
  submitted_at?: string;
}

interface RtlProgramItem {
  term: 'PENDEK' | 'MENENGAH' | 'PANJANG';
  detail: string;
  target_date: string;
  pic: string;
}

interface ImprovementRevisionLog {
  id: string;
  round: number;
  actor: 'Auditee' | 'Auditor';
  actor_name: string;
  timestamp: string;
  program_status: string;
  note: string;
  updated_score?: number;
}

interface IndicatorRecord {
  id: number;
  code: string;
  title: string;
  field_type: FieldType;
  unit_label: string;
  is_auto: boolean;
  api_system_name?: string;
  api_synced_value?: number | string;
  fulfillment_criteria: string; // Target Capaian / Standar Mutu (DB: indicator_fields.fulfillment_criteria)
  assessment_rubric: string; // Teks siap pakai Skor 4 -> 0 (DB: indicator_fields.assessment_rubric)
  thresholds?: FieldThreshold[];
  options?: FieldOption[];

  // Tahap 1: Evaluasi Capaian Standar
  auditee_value: number | string;
  auditee_narrative: string;
  auditee_evidences: EvidenceDoc[];
  is_auditee_submitted: boolean;
  auditee_submitted_at?: string;

  // Dual Auditor + Final/Rekonsiliasi
  auditor_1: AuditorEntry;
  auditor_2: AuditorEntry;
  reconciliation: AuditorEntry;

  // Tahap 2: Pengendalian (Tindak Lanjut) - khusus skor 0-2
  rtl_programs: RtlProgramItem[];
  is_rtl_submitted: boolean;
  rtl_submitted_at?: string;

  // Tahap 3: Peningkatan (Evaluasi Tindak Lanjut) - khusus skor 0-2
  self_claim_status: 'SUDAH_SELESAI' | 'BELUM_SELESAI' | 'BELUM_DILAKSANAKAN';
  self_claim_evidences: EvidenceDoc[];
  self_claim_updated_score: number;
  is_self_claim_submitted: boolean;

  auditor_eval_status:
    | 'SUDAH_SELESAI'
    | 'BELUM_SELESAI'
    | 'BELUM_DILAKSANAKAN'
    | 'BUKTI_BELUM_LENGKAP';
  auditor_eval_notes: string;
  final_improvement_score: number;
  is_improvement_finalized: boolean;
  revision_history: ImprovementRevisionLog[];
}

interface StandardItem {
  id: number;
  code: string;
  statement: string;
  indicators: IndicatorRecord[];
}

interface Standard {
  id: number;
  code: string;
  name: string;
  items: StandardItem[];
}

interface StandardGroup {
  id: number;
  code: string;
  name: string;
  standards: Standard[];
}

interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message: string;
}

// Helper Kategori Capaian (Skor 0–4) sesuai Revisi
function getAchievementCategory(score: number): {
  label: string;
  shortLabel: string;
  badgeClass: string;
  dotColor: string;
} {
  if (score >= 4) {
    return {
      label: 'Melampaui standar',
      shortLabel: 'Melampaui Standar',
      badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
      dotColor: 'bg-emerald-500'
    };
  }
  if (score >= 3) {
    return {
      label: 'Memenuhi standar',
      shortLabel: 'Memenuhi Standar',
      badgeClass: 'bg-sky-50 text-sky-800 border-sky-300',
      dotColor: 'bg-sky-500'
    };
  }
  if (score >= 2) {
    return {
      label: 'Tidak memenuhi standar minor, concern',
      shortLabel: 'Concern (Minor)',
      badgeClass: 'bg-amber-50 text-amber-900 border-amber-300',
      dotColor: 'bg-amber-500'
    };
  }
  if (score >= 1) {
    return {
      label: 'Tidak memenuhi standar major, weakness',
      shortLabel: 'Weakness (Major)',
      badgeClass: 'bg-orange-50 text-orange-900 border-orange-300',
      dotColor: 'bg-orange-500'
    };
  }
  return {
    label: 'Sangat tidak memenuhi standar, deficiency',
    shortLabel: 'Deficiency (Kritis)',
    badgeClass: 'bg-rose-50 text-rose-900 border-rose-300',
    dotColor: 'bg-rose-600'
  };
}

function computeScoreFromIndicator(ind: IndicatorRecord, rawValue: number | string): number {
  if (rawValue === '' || rawValue === null || rawValue === undefined) return 0;
  if (ind.field_type === 'OPTION' && ind.options) {
    const opt = ind.options.find((o) => o.option_key === String(rawValue));
    return opt ? opt.score_value : 0;
  }
  const num = Number(rawValue);
  if (isNaN(num)) return 0;
  if (ind.thresholds) {
    for (const t of ind.thresholds) {
      if (num >= t.min_value && num <= t.max_value) return t.score;
    }
  }
  return 0;
}

// ============================================================================
// 2. INITIAL MOCK DATA (Termasuk Contoh Skor 0–4 Lengkap)
// ============================================================================

const INITIAL_STANDARDS: StandardGroup[] = [
  {
    id: 1,
    code: 'SN-DIKTI',
    name: 'Standar Nasional Pendidikan Tinggi & Akademik ITB',
    standards: [
      {
        id: 1,
        code: 'STD-DIK',
        name: 'Standar Pembelajaran & Kurikulum',
        items: [
          {
            id: 101,
            code: 'DIK-01',
            statement:
              'Program studi menyelenggarakan kurikulum berbasis capaian pembelajaran (OBE) yang dievaluasi secara berkala.',
            indicators: [
              {
                id: 1001,
                code: 'IND-DIK-01.1',
                title: 'Persentase mata kuliah yang mengimplementasikan RPS berbasis OBE',
                field_type: 'PERCENTAGE',
                unit_label: '%',
                is_auto: true,
                api_system_name: 'SIX Akademik ITB',
                api_synced_value: 92,
                fulfillment_criteria: 'Min 80%',
                assessment_rubric:
                  'Skor 4: > 90%\nSkor 3: 80 - 90%\nSkor 2: 60 - 79%\nSkor 1: 30 - 59%\nSkor 0: < 30% atau tidak ada RPS OBE',
                thresholds: [
                  { min_value: 90.01, max_value: 100, score: 4, label: '> 90%' },
                  { min_value: 80, max_value: 90, score: 3, label: '80 - 90%' },
                  { min_value: 60, max_value: 79.99, score: 2, label: '60 - 79%' },
                  { min_value: 30, max_value: 59.99, score: 1, label: '30 - 59%' },
                  { min_value: 0, max_value: 29.99, score: 0, label: '< 30%' }
                ],
                auditee_value: 92,
                auditee_narrative:
                  'Sebanyak 54 dari 58 mata kuliah wajib telah menerapkan RPS berbasis OBE di SIX Akademik.',
                auditee_evidences: [
                  {
                    id: 'EV-1',
                    title: 'Rekapitulasi RPS OBE TA 2025/2026',
                    url: 'https://six.itb.ac.id/kurikulum/rekap-obe-150',
                    doc_type: 'LINK_SIX',
                    uploaded_at: '18 Des 2026'
                  }
                ],
                is_auditee_submitted: true,
                auditee_submitted_at: '18 Des 2026, 10:15 WIB',
                auditor_1: {
                  auditor_name: 'Prof. Dr. Hendra Wijaya, M.Eng.',
                  notes: 'Seluruh sampel RPS sudah memuat pemetaan CPL dan rubrik penilaian.',
                  confirmed_score: 4,
                  confirmed_category: getAchievementCategory(4).label,
                  is_submitted: true,
                  submitted_at: '19 Des 2026, 09:00 WIB'
                },
                auditor_2: {
                  auditor_name: 'Dr. Rina Kartika, S.T., M.T.',
                  notes: 'Data sinkron dengan SIX Akademik ITB.',
                  confirmed_score: 4,
                  confirmed_category: getAchievementCategory(4).label,
                  is_submitted: true,
                  submitted_at: '19 Des 2026, 11:20 WIB'
                },
                reconciliation: {
                  auditor_name: 'Hasil Diskusi Kedua Auditor',
                  notes: 'Ditetapkan melampaui standar dengan capaian 92%.',
                  confirmed_score: 4,
                  confirmed_category: getAchievementCategory(4).label,
                  is_submitted: true,
                  submitted_at: '19 Des 2026, 14:00 WIB'
                },
                rtl_programs: [],
                is_rtl_submitted: false,
                self_claim_status: 'SUDAH_SELESAI',
                self_claim_evidences: [],
                self_claim_updated_score: 4,
                is_self_claim_submitted: false,
                auditor_eval_status: 'SUDAH_SELESAI',
                auditor_eval_notes: '',
                final_improvement_score: 4,
                is_improvement_finalized: true,
                revision_history: []
              }
            ]
          },
          {
            id: 102,
            code: 'DIK-02',
            statement:
              'Program studi menyelenggarakan mata kuliah pascasarjana berbasis profesional sesuai kebutuhan industri.',
            indicators: [
              {
                id: 1002,
                code: 'IND-DIK-02.1',
                title: 'Persentase mata kuliah pascasarjana profesional yang bermitra dengan industri',
                field_type: 'PERCENTAGE',
                unit_label: '%',
                is_auto: false,
                fulfillment_criteria: 'Min 15%',
                assessment_rubric:
                  'Skor 4: > 30%\nSkor 3: 15 - 30%\nSkor 2: 10 - 14%\nSkor 1: 1 - 9%\nSkor 0: Tidak ada mata kuliah pascasarjana profesional',
                thresholds: [
                  { min_value: 30.01, max_value: 100, score: 4, label: '> 30%' },
                  { min_value: 15, max_value: 30, score: 3, label: '15 - 30%' },
                  { min_value: 10, max_value: 14.99, score: 2, label: '10 - 14%' },
                  { min_value: 1, max_value: 9.99, score: 1, label: '1 - 9%' },
                  { min_value: 0, max_value: 0.99, score: 0, label: '0%' }
                ],
                auditee_value: 12,
                auditee_narrative: 'Saat ini baru terdapat 12% mata kuliah yang bermitra aktif dengan praktisi industri.',
                auditee_evidences: [
                  {
                    id: 'EV-2',
                    title: 'Daftar Mitra Praktisi Kuliah 2026.pdf',
                    url: 'https://spmi.itb.ac.id/vault/mitra-2026.pdf',
                    doc_type: 'PDF',
                    uploaded_at: '18 Des 2026'
                  }
                ],
                is_auditee_submitted: true,
                auditee_submitted_at: '18 Des 2026, 13:10 WIB',
                auditor_1: {
                  auditor_name: 'Prof. Dr. Hendra Wijaya, M.Eng.',
                  notes: 'Masih di bawah standar minimal 15%, perlu penambahan dosen praktisi.',
                  confirmed_score: 2,
                  confirmed_category: getAchievementCategory(2).label,
                  is_submitted: true,
                  submitted_at: '19 Des 2026, 10:15 WIB'
                },
                auditor_2: {
                  auditor_name: 'Dr. Rina Kartika, S.T., M.T.',
                  notes: 'Setuju masuk kategori Concern (Minor).',
                  confirmed_score: 2,
                  confirmed_category: getAchievementCategory(2).label,
                  is_submitted: true,
                  submitted_at: '19 Des 2026, 11:45 WIB'
                },
                reconciliation: {
                  auditor_name: 'Hasil Diskusi Kedua Auditor',
                  notes: 'Temuan Concern (Skor 2). Harap ditingkatkan minimal mencapai 15% pada semester depan.',
                  confirmed_score: 2,
                  confirmed_category: getAchievementCategory(2).label,
                  is_submitted: true,
                  submitted_at: '19 Des 2026, 14:10 WIB'
                },
                rtl_programs: [
                  {
                    term: 'PENDEK',
                    detail: 'Mengundang minimal 3 praktisi industri sebagai dosen tamu untuk 2 mata kuliah pilihan.',
                    target_date: '2027-03-31',
                    pic: 'Ketua Program Studi Magister'
                  }
                ],
                is_rtl_submitted: true,
                rtl_submitted_at: '20 Des 2026, 09:30 WIB',
                self_claim_status: 'SUDAH_SELESAI',
                self_claim_evidences: [
                  {
                    id: 'EV-RTL-2',
                    title: 'SK Dosen Tamu Praktisi Industri 2026.pdf',
                    url: 'https://spmi.itb.ac.id/vault/sk-praktisi.pdf',
                    doc_type: 'PDF',
                    uploaded_at: '20 Des 2026'
                  }
                ],
                self_claim_updated_score: 3,
                is_self_claim_submitted: true,
                auditor_eval_status: 'BUKTI_BELUM_LENGKAP',
                auditor_eval_notes:
                  'SK Dosen Tamu sudah terlampir, namun daftar hadir dan bahan ajar belum diunggah. Mohon lengkapi bukti tersebut.',
                final_improvement_score: 2,
                is_improvement_finalized: false,
                revision_history: [
                  {
                    id: 'REV-1',
                    round: 1,
                    actor: 'Auditee',
                    actor_name: 'Dr. Ir. Budi Santoso (Kaprodi)',
                    timestamp: '20 Des 2026, 14:00 WIB',
                    program_status: 'Sudah selesai',
                    note: 'Telah menerbitkan SK Dosen Tamu Praktisi untuk 2 mata kuliah baru.',
                    updated_score: 3
                  },
                  {
                    id: 'REV-2',
                    round: 1,
                    actor: 'Auditor',
                    actor_name: 'Prof. Dr. Hendra Wijaya',
                    timestamp: '20 Des 2026, 16:30 WIB',
                    program_status: 'Bukti belum lengkap atau belum sesuai',
                    note: 'SK Dosen Tamu sudah ada, tetapi mohon lampirkan presensi perkuliahan & materi ajarnya.'
                  }
                ]
              }
            ]
          }
        ]
      },
      {
        id: 2,
        code: 'STD-LIT',
        name: 'Standar Penelitian & Publikasi Ilmiah',
        items: [
          {
            id: 201,
            code: 'LIT-01',
            statement: 'Dosen tetap menghasilkan publikasi jurnal internasional bereputasi Q1/Q2.',
            indicators: [
              {
                id: 2001,
                code: 'IND-LIT-01.1',
                title: 'Rasio publikasi jurnal Q1/Q2 per dosen per tahun',
                field_type: 'NUMERIC',
                unit_label: 'artikel/dosen',
                is_auto: true,
                api_system_name: 'Sistem LPPM ITB',
                api_synced_value: 0.65,
                fulfillment_criteria: 'Min 1.20',
                assessment_rubric:
                  'Skor 4: > 1.50\nSkor 3: 1.20 - 1.50\nSkor 2: 0.80 - 1.19\nSkor 1: 0.40 - 0.79\nSkor 0: < 0.40',
                thresholds: [
                  { min_value: 1.51, max_value: 99, score: 4, label: '> 1.50' },
                  { min_value: 1.2, max_value: 1.5, score: 3, label: '1.20 - 1.50' },
                  { min_value: 0.8, max_value: 1.19, score: 2, label: '0.80 - 1.19' },
                  { min_value: 0.4, max_value: 0.79, score: 1, label: '0.40 - 0.79' },
                  { min_value: 0, max_value: 0.39, score: 0, label: '< 0.40' }
                ],
                auditee_value: 0.65,
                auditee_narrative: 'Sebagian artikel masih dalam tahap review di jurnal Q2.',
                auditee_evidences: [
                  {
                    id: 'EV-3',
                    title: 'Rekap Publikasi LPPM 2026',
                    url: 'https://lppm.itb.ac.id/stats/150',
                    doc_type: 'LINK_SIX',
                    uploaded_at: '18 Des 2026'
                  }
                ],
                is_auditee_submitted: true,
                auditee_submitted_at: '18 Des 2026, 15:00 WIB',
                auditor_1: {
                  auditor_name: 'Prof. Dr. Hendra Wijaya, M.Eng.',
                  notes: 'Capaian 0.65 masuk kategori Weakness.',
                  confirmed_score: 1,
                  confirmed_category: getAchievementCategory(1).label,
                  is_submitted: true,
                  submitted_at: '19 Des 2026, 10:30 WIB'
                },
                auditor_2: {
                  auditor_name: 'Dr. Rina Kartika, S.T., M.T.',
                  notes: 'Perlu program percepatan hibah publikasi dosen.',
                  confirmed_score: 1,
                  confirmed_category: getAchievementCategory(1).label,
                  is_submitted: true,
                  submitted_at: '19 Des 2026, 12:00 WIB'
                },
                reconciliation: {
                  auditor_name: 'Hasil Diskusi Kedua Auditor',
                  notes: 'Ditetapkan Skor 1 (Weakness). Wajib membuat rencana pendampingan penulisan artikel.',
                  confirmed_score: 1,
                  confirmed_category: getAchievementCategory(1).label,
                  is_submitted: true,
                  submitted_at: '19 Des 2026, 14:20 WIB'
                },
                rtl_programs: [
                  {
                    term: 'MENENGAH',
                    detail: 'Workshop pendampingan penulisan jurnal Q1/Q2 bersama reviewer internasional.',
                    target_date: '2027-06-30',
                    pic: 'Koordinator Riset Program Studi'
                  }
                ],
                is_rtl_submitted: true,
                rtl_submitted_at: '20 Des 2026, 10:00 WIB',
                self_claim_status: 'BELUM_SELESAI',
                self_claim_evidences: [],
                self_claim_updated_score: 1,
                is_self_claim_submitted: false,
                auditor_eval_status: 'BELUM_SELESAI',
                auditor_eval_notes: '',
                final_improvement_score: 1,
                is_improvement_finalized: false,
                revision_history: []
              }
            ]
          }
        ]
      },
      {
        id: 4,
        code: 'STD-PKM',
        name: 'Standar Pengabdian kepada Masyarakat',
        items: [
          {
            id: 401,
            code: 'PKM-01',
            statement:
              'Program studi melaksanakan kegiatan pengabdian kepada masyarakat yang melibatkan mahasiswa dan berdampak pada penyelesaian masalah mitra.',
            indicators: [
              {
                id: 4001,
                code: 'IND-PKM-01.1',
                title: 'Persentase kegiatan PkM yang melibatkan mahasiswa aktif dan memiliki luaran terdokumentasi',
                field_type: 'PERCENTAGE',
                unit_label: '%',
                is_auto: false,
                fulfillment_criteria: 'Min 75%',
                assessment_rubric:
                  'Skor 4: > 90%\nSkor 3: 75 - 90%\nSkor 2: 50 - 74%\nSkor 1: 25 - 49%\nSkor 0: < 25% atau tidak ada keterlibatan mahasiswa',
                thresholds: [
                  { min_value: 90.01, max_value: 100, score: 4, label: '> 90%' },
                  { min_value: 75, max_value: 90, score: 3, label: '75 - 90%' },
                  { min_value: 50, max_value: 74.99, score: 2, label: '50 - 74%' },
                  { min_value: 25, max_value: 49.99, score: 1, label: '25 - 49%' },
                  { min_value: 0, max_value: 24.99, score: 0, label: '< 25%' }
                ],
                auditee_value: '',
                auditee_narrative: '',
                auditee_evidences: [],
                is_auditee_submitted: false,
                auditor_1: {
                  auditor_name: 'Prof. Dr. Hendra Wijaya, M.Eng.',
                  notes: '',
                  confirmed_score: 0,
                  confirmed_category: getAchievementCategory(0).label,
                  is_submitted: false
                },
                auditor_2: {
                  auditor_name: 'Dr. Rina Kartika, S.T., M.T.',
                  notes: '',
                  confirmed_score: 0,
                  confirmed_category: getAchievementCategory(0).label,
                  is_submitted: false
                },
                reconciliation: {
                  auditor_name: 'Hasil Diskusi Kedua Auditor',
                  notes: '',
                  confirmed_score: 0,
                  confirmed_category: getAchievementCategory(0).label,
                  is_submitted: false
                },
                rtl_programs: [],
                is_rtl_submitted: false,
                self_claim_status: 'BELUM_DILAKSANAKAN',
                self_claim_evidences: [],
                self_claim_updated_score: 0,
                is_self_claim_submitted: false,
                auditor_eval_status: 'BELUM_DILAKSANAKAN',
                auditor_eval_notes: '',
                final_improvement_score: 0,
                is_improvement_finalized: false,
                revision_history: []
              }
            ]
          }
        ]
      }
    ]
  }
];

// ============================================================================
// 3. MAIN COMPONENT
// ============================================================================

export default function App() {
  const [roleMode, setRoleMode] = useState<RoleMode>('AUDITEE');
  const [activeStage, setActiveStage] = useState<MainStage>('EVALUASI');

  // Status per 3 Tahapan (diatur oleh Admin SPM)
  const [evaluasiStatus, setEvaluasiStatus] = useState<EvaluasiStatus>('PENGISIAN_CAPAIAN');
  const [pengendalianStatus, setPengendalianStatus] = useState<PengendalianStatus>('PENGISIAN_RTL');
  const [peningkatanStatus, setPeningkatanStatus] = useState<PeningkatanStatus>('SELF_CLAIM_AUDITEE');

  // Data Master & Filter
  const [standardGroups, setStandardGroups] = useState<StandardGroup[]>(INITIAL_STANDARDS);
  const [selectedItemId, setSelectedItemId] = useState<number>(101);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [completionFilter, setCompletionFilter] = useState<CompletionFilter>('ALL');
  const [expandedStandards, setExpandedStandards] = useState<Record<number, boolean>>({
    1: true,
    2: true,
    3: true,
    4: true
  });

  // Bukti Dukung Inputs
  const [newEvTitle, setNewEvTitle] = useState<Record<number, string>>({});
  const [newEvUrl, setNewEvUrl] = useState<Record<number, string>>({});

  // RTL Form Inputs (Tahap 2)
  const [newRtlTerm, setNewRtlTerm] = useState<'PENDEK' | 'MENENGAH' | 'PANJANG'>('PENDEK');
  const [newRtlDetail, setNewRtlDetail] = useState('');
  const [newRtlTarget, setNewRtlTarget] = useState('2027-06-30');
  const [newRtlPic, setNewRtlPic] = useState('');

  // Modals & Toasts
  const [showBaModal, setShowBaModal] = useState<boolean>(false);
  const [showGlossaryModal, setShowGlossaryModal] = useState<boolean>(false);
  const [previewDoc, setPreviewDoc] = useState<EvidenceDoc | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = (type: ToastMessage['type'], title: string, message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4200);
  };

  // Flatten items & filter for Stage 2 & 3 (Daftar Temuan = skor 0–2)
  const allItemsFlat = useMemo(() => {
    const list: { group: StandardGroup; standard: Standard; item: StandardItem }[] = [];
    standardGroups.forEach((g) =>
      g.standards.forEach((s) =>
        s.items.forEach((it) => list.push({ group: g, standard: s, item: it }))
      )
    );
    return list;
  }, [standardGroups]);

  const displayedItems = useMemo(() => {
    let base = allItemsFlat;
    if (activeStage === 'PENGENDALIAN' || activeStage === 'PENINGKATAN') {
      base = base.filter(({ item }) =>
        item.indicators.some((ind) => ind.reconciliation.confirmed_score <= 2)
      );
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      base = base.filter(
        ({ item }) =>
          item.code.toLowerCase().includes(q) ||
          item.statement.toLowerCase().includes(q) ||
          item.indicators.some((i) => i.title.toLowerCase().includes(q))
      );
    }
    if (completionFilter !== 'ALL') {
      base = base.filter(({ item }) => {
        const ind = item.indicators[0];
        let isDone = false;
        if (activeStage === 'EVALUASI') {
          isDone =
            roleMode === 'AUDITEE'
              ? ind.is_auditee_submitted
              : roleMode === 'AUDITOR_1'
              ? ind.auditor_1.is_submitted
              : roleMode === 'AUDITOR_2'
              ? ind.auditor_2.is_submitted
              : ind.reconciliation.is_submitted;
        } else if (activeStage === 'PENGENDALIAN') {
          isDone = ind.is_rtl_submitted;
        } else {
          isDone = ind.is_improvement_finalized;
        }
        return completionFilter === 'FILLED' ? isDone : !isDone;
      });
    }
    return base;
  }, [allItemsFlat, activeStage, searchQuery, completionFilter, roleMode]);

  const activeEntry = useMemo(() => {
    return (
      displayedItems.find((d) => d.item.id === selectedItemId) ||
      displayedItems[0] ||
      allItemsFlat[0]
    );
  }, [displayedItems, selectedItemId, allItemsFlat]);

  // Helper status pengisian per item (tanpa kata "Form")
  const getItemDoneStatus = (ind: IndicatorRecord) => {
    if (activeStage === 'EVALUASI') {
      return roleMode === 'AUDITEE'
        ? ind.is_auditee_submitted
        : roleMode === 'AUDITOR_1'
        ? ind.auditor_1.is_submitted
        : roleMode === 'AUDITOR_2'
        ? ind.auditor_2.is_submitted
        : ind.reconciliation.is_submitted;
    }
    if (activeStage === 'PENGENDALIAN') return ind.is_rtl_submitted;
    return ind.is_improvement_finalized;
  };

  // Grouping untuk tampilan accordion hierarkis di panel kiri
  const groupedDisplayedStandards = useMemo(() => {
    const groupMap = new Map<
      number,
      {
        group: StandardGroup;
        standards: Map<number, { standard: Standard; items: StandardItem[] }>;
      }
    >();

    displayedItems.forEach(({ group, standard, item }) => {
      if (!groupMap.has(group.id)) {
        groupMap.set(group.id, { group, standards: new Map() });
      }
      const gEntry = groupMap.get(group.id)!;
      if (!gEntry.standards.has(standard.id)) {
        gEntry.standards.set(standard.id, { standard, items: [] });
      }
      gEntry.standards.get(standard.id)!.items.push(item);
    });

    return Array.from(groupMap.values()).map((g) => ({
      group: g.group,
      standards: Array.from(g.standards.values())
    }));
  }, [displayedItems]);

  const handleJumpToNextUnfilled = () => {
    const nextUnfilled = displayedItems.find(({ item }) => {
      const ind = item.indicators[0];
      return ind && !getItemDoneStatus(ind);
    });
    if (!nextUnfilled) {
      pushToast('success', 'Semua Sudah Terisi', 'Tidak ada butir yang belum diisi pada tahap ini.');
      return;
    }
    setExpandedStandards((prev) => ({ ...prev, [nextUnfilled.standard.id]: true }));
    setSelectedItemId(nextUnfilled.item.id);
    pushToast(
      'info',
      `Menuju ${nextUnfilled.item.code}`,
      `Membuka butir ${nextUnfilled.item.code} yang masih belum diisi.`
    );
  };

  const toggleStandardAccordion = (standardId: number) => {
    setExpandedStandards((prev) => ({ ...prev, [standardId]: !(prev[standardId] ?? true) }));
  };

  // Statistik Berita Acara (Evaluasi, Pengendalian, Peningkatan)
  const baStats = useMemo(() => {
    const allIndicators = allItemsFlat.flatMap((e) => e.item.indicators);
    const total = allIndicators.length || 1;
    let fulfilledCount = 0; // Skor 3 & 4
    let unfulfilledCount = 0; // Skor 0 - 2
    const categoryCounts: Record<number, number> = { 4: 0, 3: 0, 2: 0, 1: 0, 0: 0 };
    let scoreSum = 0;

    allIndicators.forEach((ind) => {
      const s =
        activeStage === 'PENINGKATAN'
          ? ind.final_improvement_score
          : ind.reconciliation.confirmed_score;
      const rounded = Math.max(0, Math.min(4, Math.round(s)));
      categoryCounts[rounded] = (categoryCounts[rounded] || 0) + 1;
      if (s >= 3) fulfilledCount += 1;
      else unfulfilledCount += 1;
      scoreSum += s;
    });

    const fulfilledPct = Math.round((fulfilledCount / total) * 100);
    const unfulfilledPct = 100 - fulfilledPct;
    const avgScore = scoreSum / total;
    const findingsList = allIndicators.filter((i) => i.reconciliation.confirmed_score <= 2);

    // Skor total sementara per Standar (untuk Berita Acara Tahap 1)
    const perStandardScores: {
      code: string;
      name: string;
      itemCount: number;
      totalScore: number;
      avgScore: number;
    }[] = [];
    standardGroups.forEach((g) => {
      g.standards.forEach((s) => {
        const inds = s.items.flatMap((it) => it.indicators);
        const sTotal = inds.reduce((acc, ind) => acc + ind.reconciliation.confirmed_score, 0);
        perStandardScores.push({
          code: s.code,
          name: s.name,
          itemCount: inds.length,
          totalScore: sTotal,
          avgScore: inds.length > 0 ? sTotal / inds.length : 0
        });
      });
    });
    const grandTotalScore = perStandardScores.reduce((acc, s) => acc + s.totalScore, 0);

    return {
      total,
      fulfilledCount,
      unfulfilledCount,
      fulfilledPct,
      unfulfilledPct,
      categoryCounts,
      avgScore,
      grandTotalScore,
      perStandardScores,
      findingsList
    };
  }, [allItemsFlat, activeStage, standardGroups]);

  // Helper update indikator di dalam standardGroups
  const updateIndicator = (
    indicatorId: number,
    updater: (prev: IndicatorRecord) => IndicatorRecord
  ) => {
    setStandardGroups((groups) =>
      groups.map((g) => ({
        ...g,
        standards: g.standards.map((s) => ({
          ...s,
          items: s.items.map((it) => ({
            ...it,
            indicators: it.indicators.map((ind) =>
              ind.id === indicatorId ? updater(ind) : ind
            )
          }))
        }))
      }))
    );
  };

  // Tambah Dokumen Bukti Dukung (Tahap 1 & Tahap 3)
  const handleAddEvidence = (indicatorId: number, isImprovement = false) => {
    const title = (newEvTitle[indicatorId] || '').trim();
    const url = (newEvUrl[indicatorId] || '').trim();
    if (!title) {
      pushToast('warning', 'Judul Kosong', 'Masukkan judul dokumen bukti dukung.');
      return;
    }
    const newDoc: EvidenceDoc = {
      id: `EV-${Date.now().toString().slice(-4)}`,
      title,
      url: url || `https://spmi.itb.ac.id/vault/${title.toLowerCase().replace(/\s+/g, '-')}.pdf`,
      doc_type: url.includes('six.itb') ? 'LINK_SIX' : 'PDF',
      uploaded_at: 'Baru saja'
    };
    updateIndicator(indicatorId, (prev) => ({
      ...prev,
      auditee_evidences: isImprovement ? prev.auditee_evidences : [...prev.auditee_evidences, newDoc],
      self_claim_evidences: isImprovement
        ? [...prev.self_claim_evidences, newDoc]
        : prev.self_claim_evidences
    }));
    setNewEvTitle((p) => ({ ...p, [indicatorId]: '' }));
    setNewEvUrl((p) => ({ ...p, [indicatorId]: '' }));
    pushToast('success', 'Dokumen Ditambahkan', `"${title}" berhasil dilampirkan.`);
  };

  const handleRemoveEvidence = (indicatorId: number, evId: string, isImprovement = false) => {
    updateIndicator(indicatorId, (prev) => ({
      ...prev,
      auditee_evidences: isImprovement
        ? prev.auditee_evidences
        : prev.auditee_evidences.filter((e) => e.id !== evId),
      self_claim_evidences: isImprovement
        ? prev.self_claim_evidences.filter((e) => e.id !== evId)
        : prev.self_claim_evidences
    }));
  };

  // Add RTL Program (Tahap 2)
  const handleAddRtlProgram = (indicatorId: number) => {
    if (!newRtlDetail.trim() || !newRtlPic.trim()) {
      pushToast('warning', 'Data Belum Lengkap', 'Detail program dan penanggung jawab wajib diisi.');
      return;
    }
    updateIndicator(indicatorId, (prev) => ({
      ...prev,
      rtl_programs: [
        ...prev.rtl_programs,
        { term: newRtlTerm, detail: newRtlDetail.trim(), target_date: newRtlTarget, pic: newRtlPic.trim() }
      ]
    }));
    setNewRtlDetail('');
    setNewRtlPic('');
    pushToast('success', 'Program Perbaikan Ditambahkan', `Program jangka ${newRtlTerm.toLowerCase()} tersimpan.`);
  };

  // Print / Download Berita Acara
  const handlePrintBa = () => {
    window.print();
    pushToast('success', 'Menyiapkan Unduhan PDF', 'Silakan pilih "Save as PDF" pada jendela cetak browser Anda.');
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 font-sans flex flex-col">
      {/* TOAST CONTAINER */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none print:hidden">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl shadow-lg border bg-white ${
              t.type === 'success'
                ? 'border-l-4 border-l-emerald-600'
                : t.type === 'error'
                ? 'border-l-4 border-l-rose-600'
                : t.type === 'warning'
                ? 'border-l-4 border-l-amber-500'
                : 'border-l-4 border-l-[#005AAB]'
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {t.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
              {t.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-600" />}
              {t.type === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-500" />}
              {t.type === 'info' && <Info className="w-4 h-4 text-[#005AAB]" />}
            </div>
            <div className="flex-1">
              <p className="text-xs font-bold text-slate-900">{t.title}</p>
              <p className="text-xs text-slate-600 mt-0.5">{t.message}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ===================================================================== */}
      {/* 1. HEADER & SWITCHER ROLE                                             */}
      {/* ===================================================================== */}
      <header className="bg-gradient-to-r from-[#002B5B] via-[#004488] to-[#005AAB] text-white shadow-md print:hidden">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3.5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6 text-sky-200" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-sky-400/20 text-sky-100 border border-sky-300/30">
                  SPM ITB • Sistem AMI Baru
                </span>
                <button
                  type="button"
                  onClick={() => setShowGlossaryModal(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-400/20 hover:bg-amber-400/30 text-amber-100 border border-amber-300/40 cursor-pointer"
                >
                  <BookOpen className="w-3 h-3" />
                  <span>Panduan Kategori Capaian (0–4)</span>
                </button>
              </div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight mt-0.5">
                Pengukuran Standar Mutu & Audit Mutu Internal (AMI) ITB
              </h1>
            </div>
          </div>

          <div className="bg-[#001F42]/80 p-1 rounded-xl border border-white/15 flex flex-wrap items-center gap-1">
            {(
              [
                { id: 'AUDITEE', label: 'Auditee', icon: FileText },
                { id: 'AUDITOR_1', label: 'Auditor 1', icon: ClipboardCheck },
                { id: 'AUDITOR_2', label: 'Auditor 2', icon: Users },
                { id: 'ADMIN_SPM', label: 'Admin SPM', icon: Sliders }
              ] as const
            ).map((r) => {
              const Icon = r.icon;
              return (
                <button
                  key={r.id}
                  onClick={() => setRoleMode(r.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    roleMode === r.id
                      ? 'bg-white text-[#004488] shadow-sm'
                      : 'text-sky-100 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{r.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* 2. PANEL 3 TAHAPAN ALUR PENGERJAAN AUDIT MUTU (SEDERHANA & JELAS)     */}
      {/* ===================================================================== */}
      <section className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 pt-5 print:hidden">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#005AAB]" />
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#005AAB]">
                Tahapan Alur Pengerjaan Audit Mutu (spmi.itb.ac.id)
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setShowBaModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[#005AAB] hover:bg-[#004488] text-white shadow-sm cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Preview & Download Berita Acara</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Tahap 1 */}
            <div
              onClick={() => {
                setActiveStage('EVALUASI');
                setCompletionFilter('ALL');
              }}
              className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                activeStage === 'EVALUASI'
                  ? 'border-[#005AAB] bg-sky-50/70 shadow-sm'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold text-[#005AAB]">TAHAP 1</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-[#004488]">
                  {evaluasiStatus === 'BELUM_DIBUKA'
                    ? 'Pengisian Belum Dibuka'
                    : evaluasiStatus === 'PENGISIAN_CAPAIAN'
                    ? 'Pengisian Capaian Standar'
                    : evaluasiStatus === 'PEMERIKSAAN_ISIAN'
                    ? 'Pemeriksaan Isian Capaian Standar'
                    : 'Pemeriksaan Selesai ✓'}
                </span>
              </div>
              <h3 className="text-sm font-extrabold text-slate-900 mt-1">
                1. Evaluasi Capaian Standar
              </h3>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Pengisian mandiri Auditee & pemeriksaan oleh 2 Auditor beserta Rekonsiliasi.
              </p>

              {roleMode === 'ADMIN_SPM' && (
                <select
                  onClick={(e) => e.stopPropagation()}
                  value={evaluasiStatus}
                  onChange={(e) => setEvaluasiStatus(e.target.value as EvaluasiStatus)}
                  className="mt-2.5 w-full text-xs font-bold bg-white border border-slate-300 rounded-lg px-2 py-1"
                >
                  <option value="BELUM_DIBUKA">Pengisian Belum Dibuka</option>
                  <option value="PENGISIAN_CAPAIAN">Pengisian Capaian Standar</option>
                  <option value="PEMERIKSAAN_ISIAN">Pemeriksaan Isian Capaian Standar</option>
                  <option value="PEMERIKSAAN_SELESAI">Pemeriksaan Selesai</option>
                </select>
              )}
            </div>

            {/* Tahap 2 */}
            <div
              onClick={() => {
                setActiveStage('PENGENDALIAN');
                setCompletionFilter('ALL');
              }}
              className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                activeStage === 'PENGENDALIAN'
                  ? 'border-[#005AAB] bg-sky-50/70 shadow-sm'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold text-[#005AAB]">TAHAP 2</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                  {pengendalianStatus === 'BELUM_DIBUKA'
                    ? 'Belum Dibuka'
                    : pengendalianStatus === 'PENGISIAN_RTL'
                    ? 'Pengisian Rencana Perbaikan'
                    : 'Selesai ✓'}
                </span>
              </div>
              <h3 className="text-sm font-extrabold text-slate-900 mt-1">
                2. Pengendalian (Tindak Lanjut)
              </h3>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Khusus temuan skor 0–2. Pengisian rencana program perbaikan oleh Auditee.
              </p>

              {roleMode === 'ADMIN_SPM' && (
                <select
                  onClick={(e) => e.stopPropagation()}
                  value={pengendalianStatus}
                  onChange={(e) => setPengendalianStatus(e.target.value as PengendalianStatus)}
                  className="mt-2.5 w-full text-xs font-bold bg-white border border-slate-300 rounded-lg px-2 py-1"
                >
                  <option value="BELUM_DIBUKA">Pengisian Belum Dibuka</option>
                  <option value="PENGISIAN_RTL">Pengisian Rencana Perbaikan</option>
                  <option value="SELESAI">Selesai</option>
                </select>
              )}
            </div>

            {/* Tahap 3 */}
            <div
              onClick={() => {
                setActiveStage('PENINGKATAN');
                setCompletionFilter('ALL');
              }}
              className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                activeStage === 'PENINGKATAN'
                  ? 'border-[#005AAB] bg-sky-50/70 shadow-sm'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold text-[#005AAB]">TAHAP 3</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-900">
                  {peningkatanStatus === 'BELUM_DIBUKA'
                    ? 'Belum Dibuka'
                    : peningkatanStatus === 'SELF_CLAIM_AUDITEE'
                    ? 'Self-Claim Auditee'
                    : peningkatanStatus === 'EVALUASI_AUDITOR'
                    ? 'Evaluasi Auditor'
                    : 'Selesai ✓'}
                </span>
              </div>
              <h3 className="text-sm font-extrabold text-slate-900 mt-1">
                3. Peningkatan (Evaluasi Tindak Lanjut)
              </h3>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Self-claim bukti perbaikan Auditee, pemeriksaan Auditor & riwayat revisi.
              </p>

              {roleMode === 'ADMIN_SPM' && (
                <select
                  onClick={(e) => e.stopPropagation()}
                  value={peningkatanStatus}
                  onChange={(e) => setPeningkatanStatus(e.target.value as PeningkatanStatus)}
                  className="mt-2.5 w-full text-xs font-bold bg-white border border-slate-300 rounded-lg px-2 py-1"
                >
                  <option value="BELUM_DIBUKA">Pengisian Belum Dibuka</option>
                  <option value="SELF_CLAIM_AUDITEE">Self-Claim Auditee</option>
                  <option value="EVALUASI_AUDITOR">Evaluasi Auditor</option>
                  <option value="SELESAI">Selesai</option>
                </select>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 3. WORKSPACE UTAMA (Panel Kiri + Panel Kanan)                         */}
      {/* ===================================================================== */}
      <main className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start print:hidden">
        {/* LEFT PANEL */}
        <aside className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden lg:sticky lg:top-4">
          <div className="p-4 bg-white border-b border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-[#005AAB]" />
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                  {activeStage === 'EVALUASI'
                    ? 'Daftar Standar & Butir Mutu'
                    : 'Daftar Temuan (Skor 0–2)'}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleJumpToNextUnfilled}
                className="text-[11px] font-bold text-[#005AAB] hover:text-[#004488] hover:underline shrink-0 cursor-pointer"
              >
                Lompat Kosong →
              </button>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kode atau pernyataan standar..."
                className="w-full text-xs bg-white border border-slate-300 rounded-lg pl-8 pr-3 py-2 focus:outline-none focus:border-[#005AAB]"
              />
            </div>

            {/* Filter tanpa status 'Revisi' di Tahap Evaluasi */}
            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg text-[11px] font-bold">
              {(
                [
                  { id: 'ALL', label: 'Semua' },
                  { id: 'FILLED', label: 'Sudah' },
                  { id: 'UNFILLED', label: 'Belum' }
                ] as { id: CompletionFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setCompletionFilter(tab.id)}
                  className={`py-1.5 rounded-md cursor-pointer transition-all ${
                    completionFilter === tab.id
                      ? 'bg-white text-[#005AAB] shadow-xs'
                      : 'text-slate-600 hover:text-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3.5 space-y-4 max-h-[65vh] overflow-y-auto bg-slate-50/40">
            {groupedDisplayedStandards.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 bg-white rounded-xl border border-dashed border-slate-300">
                Tidak ada butir yang sesuai dengan pencarian atau filter.
              </div>
            ) : (
              groupedDisplayedStandards.map(({ group, standards }) => (
                <div key={group.id} className="space-y-2.5">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-1">
                    {group.name}
                  </p>

                  {standards.map(({ standard, items }) => {
                    const isExpanded = expandedStandards[standard.id] ?? true;
                    return (
                      <div
                        key={standard.id}
                        className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs"
                      >
                        {/* Header Kartu Standar (Accordion) */}
                        <button
                          type="button"
                          onClick={() => toggleStandardAccordion(standard.id)}
                          className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                          <div>
                            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#005AAB]">
                              {standard.code}
                            </span>
                            <span className="block text-xs font-extrabold text-slate-900 mt-0.5">
                              {standard.name}
                            </span>
                          </div>
                          <ChevronDown
                            className={`w-4 h-4 text-slate-400 transition-transform shrink-0 ${
                              isExpanded ? 'rotate-0' : '-rotate-90'
                            }`}
                          />
                        </button>

                        {/* Daftar Butir Standar di dalam Accordion */}
                        {isExpanded && (
                          <div className="divide-y divide-slate-100 border-t border-slate-100">
                            {items.map((item) => {
                              const ind = item.indicators[0];
                              const isSelected = item.id === activeEntry?.item.id;
                              const isDone = getItemDoneStatus(ind);
                              const cat = getAchievementCategory(ind.reconciliation.confirmed_score);
                              const needsAttention =
                                activeStage === 'PENINGKATAN' &&
                                ind.auditor_eval_status === 'BUKTI_BELUM_LENGKAP' &&
                                !ind.is_improvement_finalized;

                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => setSelectedItemId(item.id)}
                                  className={`w-full px-3.5 py-3 text-left border-l-[3px] transition-all cursor-pointer ${
                                    isSelected
                                      ? 'bg-sky-50/70 border-l-[#005AAB]'
                                      : needsAttention
                                      ? 'bg-rose-50/20 border-l-rose-500 hover:bg-rose-50/40'
                                      : isDone
                                      ? 'bg-white border-l-emerald-500 hover:bg-slate-50'
                                      : 'bg-amber-50/20 border-l-amber-400 hover:bg-amber-50/40'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-extrabold text-slate-900">
                                      {item.code}
                                    </span>

                                    <span
                                      className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                        isDone
                                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                          : 'bg-amber-50 text-amber-800 border-amber-300'
                                      }`}
                                    >
                                      {isDone ? (
                                        <CheckCircle2 className="w-3 h-3" />
                                      ) : (
                                        <AlertTriangle className="w-3 h-3" />
                                      )}
                                      <span>
                                        {isDone
                                          ? 'Sudah Diisi'
                                          : activeStage === 'PENGENDALIAN'
                                          ? 'RTL Belum Diisi'
                                          : 'Belum Diisi'}
                                      </span>
                                    </span>
                                  </div>

                                  <p className="text-[11px] text-slate-600 mt-1.5 leading-relaxed line-clamp-2">
                                    {item.statement}
                                  </p>

                                  {activeStage !== 'EVALUASI' && (
                                    <div className="mt-2">
                                      <span
                                        className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded border ${cat.badgeClass}`}
                                      >
                                        Skor {ind.reconciliation.confirmed_score} • {cat.shortLabel}
                                      </span>
                                    </div>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </aside>

        {/* RIGHT PANEL */}
        {activeEntry && (
          <section className="lg:col-span-8 space-y-4">
            {activeEntry.item.indicators.map((ind) => {
              const tempScore = computeScoreFromIndicator(ind, ind.auditee_value);
              const tempCat = getAchievementCategory(tempScore);
              const reconCat = getAchievementCategory(ind.reconciliation.confirmed_score);

              const canAuditeeEditEval =
                roleMode === 'AUDITEE' && evaluasiStatus === 'PENGISIAN_CAPAIAN';
              const canAuditorEditEval =
                (roleMode === 'AUDITOR_1' || roleMode === 'AUDITOR_2') &&
                evaluasiStatus === 'PEMERIKSAAN_ISIAN' &&
                ind.is_auditee_submitted;
              const isAuditorRole = roleMode === 'AUDITOR_1' || roleMode === 'AUDITOR_2';
              const myAuditorKey = roleMode === 'AUDITOR_1' ? 'auditor_1' : 'auditor_2';
              const otherAuditorKey = roleMode === 'AUDITOR_1' ? 'auditor_2' : 'auditor_1';

              return (
                <div key={ind.id} className="space-y-4">
                  {/* ========================================================= */}
                  {/* PANEL JUDUL STANDAR (Target Capaian & Rubrik Skor 0-4)    */}
                  {/* ========================================================= */}
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-slate-100">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-[#005AAB] text-white">
                            {activeEntry.standard.code} • {activeEntry.item.code}
                          </span>
                          <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md">
                            {activeEntry.group.name}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900 pt-1">
                          “{activeEntry.item.statement}”
                        </p>
                      </div>

                      {/* Target Capaian / Standar Mutu (pengganti Bobot Butir & Auditee) */}
                      <div className="bg-sky-50 border border-sky-200 rounded-xl px-3.5 py-2.5 shrink-0 min-w-[200px]">
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#005AAB]">
                          Target Capaian / Standar Mutu
                        </p>
                        <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                          {ind.fulfillment_criteria}
                        </p>
                        {activeStage !== 'EVALUASI' && (
                          <div className="mt-2 pt-2 border-t border-sky-200/80">
                            <p className="text-[10px] font-bold text-slate-500">
                              Hasil Evaluasi Sebelumnya:
                            </p>
                            <span
                              className={`inline-block mt-0.5 text-[11px] font-bold px-2 py-0.5 rounded border ${reconCat.badgeClass}`}
                            >
                              Skor {ind.reconciliation.confirmed_score} — {reconCat.label}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Rubrik Penilaian Indikator (Skor 0–4) dengan whitespace-pre-line */}
                    <div className="bg-slate-50 rounded-xl border border-slate-200 p-3.5">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                        Rubrik Penilaian Indikator ({ind.code}) — Skala Skor 0–4
                      </p>
                      <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-line font-medium">
                        {ind.assessment_rubric}
                      </div>
                    </div>
                  </div>

                  {/* ========================================================= */}
                  {/* TAHAP 1: EVALUASI CAPAIAN STANDAR                         */}
                  {/* ========================================================= */}
                  {activeStage === 'EVALUASI' && (
                    <>
                      {/* PANEL ISIAN AUDITEE */}
                      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                          <div>
                            <h3 className="text-sm font-extrabold text-slate-900">
                              Panel Isian Auditee — {ind.title}
                            </h3>
                            <p className="text-xs text-slate-500">
                              {canAuditeeEditEval
                                ? 'Jadwal pengisian aktif. Anda dapat mengubah isian sebelum waktu ditutup.'
                                : 'Mode Hanya Baca (Read-Only)'}
                            </p>
                          </div>

                          <div className="text-right bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200">
                            <p className="text-[10px] font-bold uppercase text-slate-400">
                              Skor Sementara
                            </p>
                            <p className="text-xl font-black text-[#005AAB]">
                              {tempScore} <span className="text-xs font-semibold text-slate-400">/ 4</span>
                            </p>
                            <span
                              className={`inline-block mt-0.5 text-[10px] font-bold px-2 py-0.5 rounded border ${tempCat.badgeClass}`}
                            >
                              {tempCat.label}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                          <div className="md:col-span-6 space-y-2">
                            <label className="block text-xs font-bold text-slate-700">
                              Nilai Capaian ({ind.unit_label})
                            </label>
                            {ind.field_type === 'OPTION' && ind.options ? (
                              <select
                                disabled={!canAuditeeEditEval}
                                value={String(ind.auditee_value)}
                                onChange={(e) =>
                                  updateIndicator(ind.id, (p) => ({
                                    ...p,
                                    auditee_value: e.target.value
                                  }))
                                }
                                className="w-full text-xs font-semibold border border-slate-300 rounded-lg px-3 py-2 bg-white disabled:bg-slate-100"
                              >
                                {ind.options.map((o) => (
                                  <option key={o.option_key} value={o.option_key}>
                                    [Skor {o.score_value}] {o.label}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type="number"
                                step="0.01"
                                disabled={!canAuditeeEditEval}
                                value={ind.auditee_value}
                                onChange={(e) =>
                                  updateIndicator(ind.id, (p) => ({
                                    ...p,
                                    auditee_value: e.target.value === '' ? '' : Number(e.target.value)
                                  }))
                                }
                                className="w-full text-sm font-bold border border-slate-300 rounded-lg px-3 py-2 bg-white disabled:bg-slate-100"
                              />
                            )}
                            {ind.is_auto && (
                              <p className="text-[11px] text-teal-800 bg-teal-50 px-2.5 py-1.5 rounded border border-teal-200">
                                Sumber otomatis {ind.api_system_name}:{' '}
                                <strong>{ind.api_synced_value} {ind.unit_label}</strong>
                              </p>
                            )}
                          </div>

                          <div className="md:col-span-6 space-y-2">
                            <label className="block text-xs font-bold text-slate-700">
                              Penjelasan / Narasi Capaian
                            </label>
                            <textarea
                              rows={3}
                              disabled={!canAuditeeEditEval}
                              value={ind.auditee_narrative}
                              onChange={(e) =>
                                updateIndicator(ind.id, (p) => ({
                                  ...p,
                                  auditee_narrative: e.target.value
                                }))
                              }
                              className="w-full text-xs border border-slate-300 rounded-lg p-2.5 bg-white disabled:bg-slate-100"
                            />
                          </div>
                        </div>

                        {/* Dokumen Bukti Dukung */}
                        <div className="pt-3 border-t border-slate-100 space-y-2.5">
                          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                            <LinkIcon className="w-3.5 h-3.5 text-[#005AAB]" />
                            Dokumen Bukti Dukung ({ind.auditee_evidences.length})
                          </label>
                          {ind.auditee_evidences.map((ev) => (
                            <div
                              key={ev.id}
                              className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                            >
                              <button
                                onClick={() => setPreviewDoc(ev)}
                                className="font-semibold text-[#005AAB] hover:underline truncate cursor-pointer"
                              >
                                {ev.title}
                              </button>
                              {canAuditeeEditEval && (
                                <button
                                  onClick={() => handleRemoveEvidence(ind.id, ev.id)}
                                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          ))}

                          {canAuditeeEditEval && (
                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                              <input
                                type="text"
                                placeholder="Judul dokumen..."
                                value={newEvTitle[ind.id] || ''}
                                onChange={(e) =>
                                  setNewEvTitle((p) => ({ ...p, [ind.id]: e.target.value }))
                                }
                                className="sm:col-span-5 text-xs border border-slate-300 rounded-lg px-3 py-2"
                              />
                              <input
                                type="text"
                                placeholder="Tautan file / Google Drive..."
                                value={newEvUrl[ind.id] || ''}
                                onChange={(e) =>
                                  setNewEvUrl((p) => ({ ...p, [ind.id]: e.target.value }))
                                }
                                className="sm:col-span-5 text-xs border border-slate-300 rounded-lg px-3 py-2"
                              />
                              <button
                                onClick={() => handleAddEvidence(ind.id)}
                                className="sm:col-span-2 px-3 py-2 rounded-lg text-xs font-bold bg-slate-800 text-white cursor-pointer"
                              >
                                + Lampirkan
                              </button>
                            </div>
                          )}
                        </div>

                        {canAuditeeEditEval && (
                          <div className="flex justify-end pt-2 border-t border-slate-100">
                            <button
                              onClick={() => {
                                updateIndicator(ind.id, (p) => ({
                                  ...p,
                                  is_auditee_submitted: true,
                                  auditee_submitted_at: 'Baru saja'
                                }));
                                pushToast(
                                  'success',
                                  'Isian Auditee Disubmit',
                                  'Para Auditor kini dapat melihat dan memeriksa isian Anda.'
                                );
                              }}
                              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-[#005AAB] hover:bg-[#004488] text-white cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Submit</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {/* PANEL PEMERIKSAAN AUDITOR (Muncul saat Auditee sudah submit) */}
                      {ind.is_auditee_submitted && (
                        <div className="bg-white rounded-xl border border-indigo-200 shadow-sm p-5 space-y-4">
                          <div className="flex items-center justify-between pb-3 border-b border-indigo-100">
                            <h3 className="text-sm font-extrabold text-indigo-950">
                              Pemeriksaan Auditor
                            </h3>
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200">
                              2 Auditor + Final / Rekonsiliasi
                            </span>
                          </div>

                          {/* Auditor 1 & Auditor 2 hanya terlihat oleh Auditor & Admin SPM */}
                          {roleMode !== 'AUDITEE' && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {(['auditor_1', 'auditor_2'] as const).map((key, idx) => {
                                const entry = ind[key];
                                const isMyCard = key === myAuditorKey && canAuditorEditEval;
                                return (
                                  <div
                                    key={key}
                                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="text-xs font-extrabold text-slate-800">
                                        Auditor {idx + 1}: {entry.auditor_name}
                                      </span>
                                      {entry.is_submitted && (
                                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                          Disubmit
                                        </span>
                                      )}
                                    </div>
                                    <textarea
                                      rows={2}
                                      disabled={!isMyCard}
                                      value={entry.notes}
                                      onChange={(e) =>
                                        updateIndicator(ind.id, (p) => ({
                                          ...p,
                                          [key]: { ...p[key], notes: e.target.value }
                                        }))
                                      }
                                      placeholder="Catatan pemeriksaan..."
                                      className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white disabled:bg-slate-100"
                                    />
                                    <div className="grid grid-cols-2 gap-2">
                                      <select
                                        disabled={!isMyCard}
                                        value={entry.confirmed_score}
                                        onChange={(e) => {
                                          const sc = Number(e.target.value);
                                          updateIndicator(ind.id, (p) => ({
                                            ...p,
                                            [key]: {
                                              ...p[key],
                                              confirmed_score: sc,
                                              confirmed_category: getAchievementCategory(sc).label
                                            }
                                          }));
                                        }}
                                        className="text-xs font-bold border border-slate-300 rounded-lg px-2 py-1.5 bg-white disabled:bg-slate-100"
                                      >
                                        {[4, 3, 2, 1, 0].map((v) => (
                                          <option key={v} value={v}>
                                            Skor {v}
                                          </option>
                                        ))}
                                      </select>
                                      <span className="text-[10px] font-bold text-slate-700 bg-white border border-slate-200 rounded-lg px-2 py-1 flex items-center">
                                        {entry.confirmed_category}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Hasil Final / Rekonsiliasi (Dilihat oleh Auditee maupun Kedua Auditor) */}
                          <div className="p-4 rounded-xl bg-sky-50 border border-sky-300 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-extrabold text-[#004488]">
                                Final / Rekonsiliasi Hasil Diskusi Kedua Auditor
                              </span>
                              <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded border ${reconCat.badgeClass}`}>
                                Skor {ind.reconciliation.confirmed_score} — {reconCat.label}
                              </span>
                            </div>

                            <textarea
                              rows={2}
                              disabled={!(isAuditorRole && canAuditorEditEval)}
                              value={ind.reconciliation.notes}
                              onChange={(e) =>
                                updateIndicator(ind.id, (p) => ({
                                  ...p,
                                  reconciliation: { ...p.reconciliation, notes: e.target.value }
                                }))
                              }
                              className="w-full text-xs border border-sky-300 rounded-lg p-2.5 bg-white disabled:bg-sky-100/60"
                            />

                            {isAuditorRole && canAuditorEditEval && (
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <select
                                  value={ind.reconciliation.confirmed_score}
                                  onChange={(e) => {
                                    const sc = Number(e.target.value);
                                    updateIndicator(ind.id, (p) => ({
                                      ...p,
                                      reconciliation: {
                                        ...p.reconciliation,
                                        confirmed_score: sc,
                                        confirmed_category: getAchievementCategory(sc).label
                                      }
                                    }));
                                  }}
                                  className="text-xs font-bold border border-sky-300 rounded-lg px-3 py-1.5 bg-white"
                                >
                                  {[4, 3, 2, 1, 0].map((v) => (
                                    <option key={v} value={v}>
                                      Skor {v} — {getAchievementCategory(v).label}
                                    </option>
                                  ))}
                                </select>

                                <button
                                  onClick={() => {
                                    updateIndicator(ind.id, (p) => ({
                                      ...p,
                                      [myAuditorKey]: { ...p[myAuditorKey], is_submitted: true },
                                      reconciliation: { ...p.reconciliation, is_submitted: true }
                                    }));
                                    pushToast(
                                      'success',
                                      'Pemeriksaan Auditor Disubmit',
                                      'Hasil pemeriksaan & rekonsiliasi telah disimpan.'
                                    );
                                  }}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#005AAB] hover:bg-[#004488] text-white cursor-pointer"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                  <span>Submit Pemeriksaan</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {/* ========================================================= */}
                  {/* TAHAP 2: PENGENDALIAN (TINDAK LANJUT)                     */}
                  {/* ========================================================= */}
                  {activeStage === 'PENGENDALIAN' && (
                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
                      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                        <h3 className="text-sm font-extrabold text-slate-900">
                          Rencana Program Perbaikan
                        </h3>
                        <span className="text-[11px] font-semibold text-slate-500">
                          Minimal 1 jangka diisi (Pendek / Menengah / Panjang)
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {ind.rtl_programs.length === 0 ? (
                          <p className="text-xs text-amber-800 bg-amber-50 p-3 rounded-lg border border-amber-200">
                            Belum ada rencana program perbaikan yang ditambahkan.
                          </p>
                        ) : (
                          ind.rtl_programs.map((prog, pIdx) => (
                            <div
                              key={pIdx}
                              className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-extrabold text-[#005AAB]">
                                  Jangka {prog.term}
                                </span>
                                <span className="font-semibold text-slate-600">
                                  Target: {prog.target_date}
                                </span>
                              </div>
                              <p className="text-slate-800">{prog.detail}</p>
                              <p className="text-[11px] text-slate-500">
                                Penanggung Jawab: <strong>{prog.pic}</strong>
                              </p>
                            </div>
                          ))
                        )}
                      </div>

                      {roleMode === 'AUDITEE' && pengendalianStatus === 'PENGISIAN_RTL' && (
                        <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200 space-y-3">
                          <div className="bg-white/80 border border-sky-200 rounded-lg p-2.5 text-[11px] text-slate-700 flex flex-wrap gap-x-4 gap-y-1">
                            <span>
                              <strong className="text-[#005AAB]">Jangka Pendek:</strong> 1 Tahun / sebelum AMI tahun depan
                            </span>
                            <span>
                              <strong className="text-[#005AAB]">Jangka Menengah:</strong> 3 Tahun / sebelum AMI 3 tahun mendatang
                            </span>
                            <span>
                              <strong className="text-[#005AAB]">Jangka Panjang:</strong> 5 Tahun / sebelum AMI 5 tahun mendatang
                            </span>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                            <select
                              value={newRtlTerm}
                              onChange={(e) => setNewRtlTerm(e.target.value as typeof newRtlTerm)}
                              className="md:col-span-4 text-xs font-bold border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
                            >
                              <option value="PENDEK">Jangka Pendek (1 Thn / sebelum AMI thn depan)</option>
                              <option value="MENENGAH">Jangka Menengah (3 Thn / sebelum AMI 3 thn mendatang)</option>
                              <option value="PANJANG">Jangka Panjang (5 Thn / sebelum AMI 5 thn mendatang)</option>
                            </select>
                            <input
                              type="date"
                              value={newRtlTarget}
                              onChange={(e) => setNewRtlTarget(e.target.value)}
                              className="md:col-span-3 text-xs border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
                            />
                            <input
                              type="text"
                              placeholder="Nama Penanggung Jawab (PIC)..."
                              value={newRtlPic}
                              onChange={(e) => setNewRtlPic(e.target.value)}
                              className="md:col-span-5 text-xs border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
                            />
                          </div>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              placeholder="Detail program perbaikan..."
                              value={newRtlDetail}
                              onChange={(e) => setNewRtlDetail(e.target.value)}
                              className="flex-1 text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white"
                            />
                            <button
                              onClick={() => handleAddRtlProgram(ind.id)}
                              className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-800 text-white cursor-pointer"
                            >
                              + Tambah
                            </button>
                          </div>

                          <div className="flex justify-end pt-2">
                            <button
                              onClick={() => {
                                if (ind.rtl_programs.length === 0) {
                                  pushToast('error', 'Minimal 1 Program', 'Tambahkan minimal 1 rencana perbaikan sebelum submit.');
                                  return;
                                }
                                updateIndicator(ind.id, (p) => ({
                                  ...p,
                                  is_rtl_submitted: true,
                                  rtl_submitted_at: 'Baru saja'
                                }));
                                pushToast('success', 'Rencana Perbaikan Disubmit', 'Tindak lanjut berhasil dikirim.');
                              }}
                              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-[#005AAB] text-white cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Submit</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ========================================================= */}
                  {/* TAHAP 3: PENINGKATAN (EVALUASI TINDAK LANJUT)             */}
                  {/* ========================================================= */}
                  {activeStage === 'PENINGKATAN' && (
                    <div className="space-y-4">
                      {/* Panel Read-Only Tahap Pengendalian */}
                      <div className="bg-slate-50 rounded-xl border border-slate-300 p-4 space-y-2">
                        <span className="text-[11px] font-extrabold uppercase text-slate-600 flex items-center gap-1">
                          <Lock className="w-3 h-3" /> Rencana Program Perbaikan (Tahap Pengendalian — Hanya Baca)
                        </span>
                        {ind.rtl_programs.map((prog, i) => (
                          <div key={i} className="text-xs bg-white p-2.5 rounded-lg border border-slate-200">
                            <strong>Jangka {prog.term}:</strong> {prog.detail} (Target: {prog.target_date} • PIC: {prog.pic})
                          </div>
                        ))}
                      </div>

                      {/* Panel Self-Claim Auditee */}
                      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
                        <h3 className="text-sm font-extrabold text-slate-900">
                          Self-Claim Auditee
                        </h3>

                        <div className="space-y-2">
                          <p className="text-xs font-bold text-slate-700">Status penyelesaian program:</p>
                          <div className="flex flex-wrap gap-3 text-xs">
                            {(
                              [
                                { id: 'SUDAH_SELESAI', label: 'Sudah selesai' },
                                { id: 'BELUM_SELESAI', label: 'Belum selesai' },
                                { id: 'BELUM_DILAKSANAKAN', label: 'Belum dilaksanakan' }
                              ] as const
                            ).map((opt) => (
                              <label key={opt.id} className="inline-flex items-center gap-1.5 cursor-pointer">
                                <input
                                  type="radio"
                                  disabled={roleMode !== 'AUDITEE'}
                                  checked={ind.self_claim_status === opt.id}
                                  onChange={() =>
                                    updateIndicator(ind.id, (p) => ({
                                      ...p,
                                      self_claim_status: opt.id
                                    }))
                                  }
                                  className="accent-[#005AAB]"
                                />
                                <span>{opt.label}</span>
                              </label>
                            ))}
                          </div>
                        </div>

                        {/* Dokumen Bukti Dukung */}
                        <div className="space-y-2">
                          <p className="text-xs font-bold text-slate-700">Dokumen Bukti Dukung</p>
                          {ind.self_claim_evidences.map((ev) => (
                            <div
                              key={ev.id}
                              className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                            >
                              <button onClick={() => setPreviewDoc(ev)} className="font-semibold text-[#005AAB] hover:underline">
                                {ev.title}
                              </button>
                              {roleMode === 'AUDITEE' && (
                                <button onClick={() => handleRemoveEvidence(ind.id, ev.id, true)} className="text-rose-500">
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          ))}
                          {roleMode === 'AUDITEE' && (
                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                              <input
                                type="text"
                                placeholder="Judul bukti..."
                                value={newEvTitle[ind.id] || ''}
                                onChange={(e) => setNewEvTitle((p) => ({ ...p, [ind.id]: e.target.value }))}
                                className="sm:col-span-5 text-xs border border-slate-300 rounded-lg px-3 py-2"
                              />
                              <input
                                type="text"
                                placeholder="Tautan bukti..."
                                value={newEvUrl[ind.id] || ''}
                                onChange={(e) => setNewEvUrl((p) => ({ ...p, [ind.id]: e.target.value }))}
                                className="sm:col-span-5 text-xs border border-slate-300 rounded-lg px-3 py-2"
                              />
                              <button
                                onClick={() => handleAddEvidence(ind.id, true)}
                                className="sm:col-span-2 px-3 py-2 rounded-lg text-xs font-bold bg-slate-800 text-white cursor-pointer"
                              >
                                + Lampirkan
                              </button>
                            </div>
                          )}
                        </div>

                        {roleMode === 'AUDITEE' && (
                          <div className="flex justify-end">
                            <button
                              onClick={() => {
                                updateIndicator(ind.id, (p) => ({
                                  ...p,
                                  is_self_claim_submitted: true,
                                  revision_history: [
                                    ...p.revision_history,
                                    {
                                      id: `REV-${Date.now()}`,
                                      round: p.revision_history.length + 1,
                                      actor: 'Auditee',
                                      actor_name: 'Kaprodi (Auditee)',
                                      timestamp: 'Baru saja',
                                      program_status: p.self_claim_status.replace('_', ' '),
                                      note: 'Auditee memperbarui bukti dan mengirimkan self-claim.',
                                      updated_score: p.self_claim_updated_score
                                    }
                                  ]
                                }));
                                pushToast('success', 'Self-Claim Disubmit', 'Dikirim ke Auditor untuk diperiksa.');
                              }}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#005AAB] text-white cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Submit</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Panel Pemeriksaan/Evaluasi Auditor */}
                      <div className="bg-white rounded-xl border border-indigo-200 shadow-sm p-5 space-y-4">
                        <h3 className="text-sm font-extrabold text-indigo-950">
                          Pemeriksaan/Evaluasi Auditor
                        </h3>

                        <div className="space-y-2">
                          <p className="text-xs font-bold text-slate-700">Status penyelesaian program:</p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            {(
                              [
                                { id: 'SUDAH_SELESAI', label: 'a. Sudah selesai' },
                                { id: 'BELUM_SELESAI', label: 'b. Belum selesai' },
                                { id: 'BELUM_DILAKSANAKAN', label: 'c. Belum dilaksanakan' },
                                { id: 'BUKTI_BELUM_LENGKAP', label: 'd. Bukti belum lengkap atau belum sesuai' }
                              ] as const
                            ).map((opt) => (
                              <label key={opt.id} className="inline-flex items-center gap-2 p-2 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer">
                                <input
                                  type="radio"
                                  disabled={!isAuditorRole}
                                  checked={ind.auditor_eval_status === opt.id}
                                  onChange={() =>
                                    updateIndicator(ind.id, (p) => ({
                                      ...p,
                                      auditor_eval_status: opt.id
                                    }))
                                  }
                                  className="accent-indigo-700"
                                />
                                <span>{opt.label}</span>
                              </label>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Catatan Auditor {ind.auditor_eval_status === 'BUKTI_BELUM_LENGKAP' && <span className="text-rose-600">* (Wajib diisi)</span>}
                          </label>
                          <textarea
                            rows={2}
                            disabled={!isAuditorRole}
                            value={ind.auditor_eval_notes}
                            onChange={(e) =>
                              updateIndicator(ind.id, (p) => ({
                                ...p,
                                auditor_eval_notes: e.target.value
                              }))
                            }
                            className="w-full text-xs border border-slate-300 rounded-lg p-2.5 bg-white disabled:bg-slate-100"
                          />
                        </div>

                        {isAuditorRole && (
                          <div className="flex justify-end gap-2">
                            {ind.auditor_eval_status === 'BUKTI_BELUM_LENGKAP' ? (
                              <button
                                onClick={() => {
                                  if (!ind.auditor_eval_notes.trim()) {
                                    pushToast('error', 'Catatan Wajib Diisi', 'Tuliskan alasan mengapa bukti belum lengkap.');
                                    return;
                                  }
                                  updateIndicator(ind.id, (p) => ({
                                    ...p,
                                    is_self_claim_submitted: false,
                                    revision_history: [
                                      ...p.revision_history,
                                      {
                                        id: `REV-${Date.now()}`,
                                        round: p.revision_history.length + 1,
                                        actor: 'Auditor',
                                        actor_name: 'Tim Auditor',
                                        timestamp: 'Baru saja',
                                        program_status: 'Bukti belum lengkap atau belum sesuai',
                                        note: p.auditor_eval_notes
                                      }
                                    ]
                                  }));
                                  pushToast('warning', 'Dikembalikan ke Auditee', 'Permintaan perbaikan dicatat pada riwayat.');
                                }}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Minta Perbaikan ke Auditee</span>
                              </button>
                            ) : (
                              <button
                                onClick={() => {
                                  updateIndicator(ind.id, (p) => ({
                                    ...p,
                                    is_improvement_finalized: true,
                                    final_improvement_score: p.self_claim_updated_score
                                  }));
                                  pushToast('success', 'Evaluasi Difinalisasi', 'Skor dan kategori capaian final tersimpan.');
                                }}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#005AAB] hover:bg-[#004488] text-white cursor-pointer"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>Submit</span>
                              </button>
                            )}
                          </div>
                        )}

                        {/* Riwayat Revisi (Tidak Pernah Ditimpa) */}
                        {ind.revision_history.length > 0 && (
                          <div className="pt-3 border-t border-slate-100 space-y-2">
                            <p className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                              <History className="w-3.5 h-3.5 text-[#005AAB]" />
                              Riwayat Proses & Revisi (Tersimpan Utuh)
                            </p>
                            <div className="space-y-2">
                              {ind.revision_history.map((log) => (
                                <div
                                  key={log.id}
                                  className={`p-2.5 rounded-lg border text-xs ${
                                    log.actor === 'Auditor'
                                      ? 'bg-amber-50 border-amber-200'
                                      : 'bg-sky-50 border-sky-200'
                                  }`}
                                >
                                  <div className="flex items-center justify-between font-bold">
                                    <span>
                                      {log.actor} • {log.actor_name} ({log.program_status})
                                    </span>
                                    <span className="text-[10px] text-slate-500">{log.timestamp}</span>
                                  </div>
                                  <p className="mt-0.5 text-slate-700">{log.note}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        )}
      </main>

      {/* ===================================================================== */}
      {/* MODAL PREVIEW & DOWNLOAD BERITA ACARA (Pie Chart + Tabel + TTD)       */}
      {/* ===================================================================== */}
      {showBaModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 print:static print:bg-white print:p-0"
          onClick={() => setShowBaModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden print:max-h-none print:shadow-none print:border-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-[#004488] text-white flex items-center justify-between shrink-0 print:hidden">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-sky-200" />
                <h3 className="text-sm font-bold">
                  Preview Berita Acara —{' '}
                  {activeStage === 'EVALUASI'
                    ? 'Evaluasi Capaian Standar'
                    : activeStage === 'PENGENDALIAN'
                    ? 'Pengendalian (Tindak Lanjut)'
                    : 'Peningkatan (Evaluasi Tindak Lanjut)'}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrintBa}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-[#004488] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF / Cetak</span>
                </button>
                <button
                  onClick={() => setShowBaModal(false)}
                  aria-label="Tutup Preview"
                  className="p-1 rounded-lg text-sky-200 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-8 space-y-6 text-slate-800 overflow-y-auto flex-1 print:overflow-visible">
              <div className="text-center border-b-2 border-slate-800 pb-4">
                <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
                  Institut Teknologi Bandung • Satuan Penjaminan Mutu
                </p>
                <h2 className="text-lg font-extrabold mt-1">
                  BERITA ACARA{' '}
                  {activeStage === 'EVALUASI'
                    ? 'EVALUASI CAPAIAN STANDAR'
                    : activeStage === 'PENGENDALIAN'
                    ? 'PENGENDALIAN (TINDAK LANJUT)'
                    : 'PENINGKATAN (EVALUASI TINDAK LANJUT)'}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Audit Mutu Internal (AMI) • Program Studi Sarjana Teknik Sipil (FTSL)
                </p>
              </div>

              {/* ------------------------------------------------------------- */}
              {/* KONTEN TAHAP 1: EVALUASI CAPAIAN STANDAR                      */}
              {/* ------------------------------------------------------------- */}
              {activeStage === 'EVALUASI' && (
                <>
                  {/* Pie Chart + Tabel Rekap Kategori Capaian */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                    <div className="flex flex-col items-center">
                      <div
                        className="w-40 h-40 rounded-full shadow-inner border border-slate-200"
                        style={{
                          background: `conic-gradient(#0284c7 0% ${baStats.fulfilledPct}%, #f59e0b ${baStats.fulfilledPct}% 100%)`
                        }}
                      />
                      <div className="flex flex-wrap justify-center items-center gap-4 mt-3 text-xs font-semibold">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-3 h-3 rounded-sm bg-sky-600" />
                          Memenuhi (Skor 3–4): {baStats.fulfilledPct}%
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-3 h-3 rounded-sm bg-amber-500" />
                          Belum Memenuhi (Skor 0–2): {baStats.unfulfilledPct}%
                        </span>
                      </div>
                    </div>

                    <table className="w-full text-xs border border-slate-300">
                      <thead className="bg-slate-100">
                        <tr>
                          <th className="p-2 text-left border-b border-slate-300">Kategori Capaian</th>
                          <th className="p-2 text-center border-b border-slate-300 w-28">Jumlah Butir Standar</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {[4, 3, 2, 1, 0].map((sc) => (
                          <tr key={sc}>
                            <td className="p-2">{getAchievementCategory(sc).label}</td>
                            <td className="p-2 text-center font-bold">{baStats.categoryCounts[sc]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Tabel Skor Total Sementara per Standar */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                      Skor Total Sementara per Standar
                    </h4>
                    <table className="w-full text-xs border border-slate-300">
                      <thead className="bg-slate-100">
                        <tr>
                          <th className="p-2 text-left border-b border-slate-300">Kode & Nama Standar</th>
                          <th className="p-2 text-center border-b border-slate-300 w-28">Jumlah Butir</th>
                          <th className="p-2 text-center border-b border-slate-300 w-36">Skor Total Sementara</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {baStats.perStandardScores.map((st) => (
                          <tr key={st.code}>
                            <td className="p-2">
                              <strong>{st.code}:</strong> {st.name}
                            </td>
                            <td className="p-2 text-center">{st.itemCount}</td>
                            <td className="p-2 text-center font-bold">{st.totalScore.toFixed(2)}</td>
                          </tr>
                        ))}
                        <tr className="bg-sky-50 font-extrabold">
                          <td className="p-2 text-[#004488]">Skor Sementara Total Keseluruhan</td>
                          <td className="p-2 text-center text-[#004488]">{baStats.total}</td>
                          <td className="p-2 text-center text-[#004488]">
                            {baStats.grandTotalScore.toFixed(2)} (Rata-rata: {baStats.avgScore.toFixed(2)})
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Daftar Temuan (Concern, Weakness, Deficiency) */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                      Daftar Temuan (Concern, Weakness, dan Deficiency)
                    </h4>
                    <table className="w-full text-xs border border-slate-300">
                      <thead className="bg-slate-100">
                        <tr>
                          <th className="p-2 border-b border-slate-300 w-10">No.</th>
                          <th className="p-2 text-left border-b border-slate-300">Kategori Capaian</th>
                          <th className="p-2 text-left border-b border-slate-300">Butir Standar</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {baStats.findingsList.map((ind, idx) => (
                          <tr key={ind.id}>
                            <td className="p-2 text-center">{idx + 1}</td>
                            <td className="p-2 font-semibold">{ind.reconciliation.confirmed_category}</td>
                            <td className="p-2">
                              <strong>{ind.code}:</strong> {ind.title}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Blok Tanda Tangan: 2 Auditor, Kaprodi, Dekan */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 text-center text-xs">
                    <div>
                      <p className="font-semibold">Auditor 1</p>
                      <div className="h-14" />
                      <p className="font-bold underline">Prof. Dr. Hendra Wijaya</p>
                    </div>
                    <div>
                      <p className="font-semibold">Auditor 2</p>
                      <div className="h-14" />
                      <p className="font-bold underline">Dr. Rina Kartika, M.T.</p>
                    </div>
                    <div>
                      <p className="font-semibold">Ketua Program Studi</p>
                      <div className="h-14" />
                      <p className="font-bold underline">Dr. Ir. Budi Santoso</p>
                    </div>
                    <div>
                      <p className="font-semibold">Dekan Fakultas/Sekolah</p>
                      <div className="h-14" />
                      <p className="font-bold underline">Prof. Dr. Ir. Dekan FTSL</p>
                    </div>
                  </div>
                </>
              )}

              {/* ------------------------------------------------------------- */}
              {/* KONTEN TAHAP 2: PENGENDALIAN (TINDAK LANJUT)                  */}
              {/* ------------------------------------------------------------- */}
              {activeStage === 'PENGENDALIAN' && (
                <>
                  {/* Tabel 1: Daftar Temuan (Concern, Weakness, Deficiency) */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                      1. Daftar Standar / Butir Standar dengan Kategori Concern, Weakness, dan Deficiency
                    </h4>
                    <table className="w-full text-xs border border-slate-300">
                      <thead className="bg-slate-100">
                        <tr>
                          <th className="p-2 border-b border-slate-300 w-10">No.</th>
                          <th className="p-2 text-left border-b border-slate-300">Kategori Capaian</th>
                          <th className="p-2 text-left border-b border-slate-300">Butir Standar</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {baStats.findingsList.map((ind, idx) => (
                          <tr key={ind.id}>
                            <td className="p-2 text-center">{idx + 1}</td>
                            <td className="p-2 font-semibold">{ind.reconciliation.confirmed_category}</td>
                            <td className="p-2">
                              <strong>{ind.code}:</strong> {ind.title}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Tabel 2: Rekap Rencana Program Perbaikan */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                      2. Rekap Rencana Program Perbaikan
                    </h4>
                    <table className="w-full text-xs border border-slate-300">
                      <thead className="bg-slate-100">
                        <tr>
                          <th className="p-2 border-b border-slate-300 w-10">No.</th>
                          <th className="p-2 text-left border-b border-slate-300">Temuan / Butir Standar</th>
                          <th className="p-2 text-left border-b border-slate-300">Rencana Program Perbaikan</th>
                          <th className="p-2 text-center border-b border-slate-300 w-28">Target Waktu Penyelesaian</th>
                          <th className="p-2 text-left border-b border-slate-300 w-36">Nama Penanggung Jawab</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {baStats.findingsList.map((ind, idx) => {
                          if (ind.rtl_programs.length === 0) {
                            return (
                              <tr key={ind.id}>
                                <td className="p-2 text-center">{idx + 1}</td>
                                <td className="p-2">
                                  <strong>{ind.code}:</strong> {ind.title}
                                </td>
                                <td className="p-2 text-slate-400 italic" colSpan={3}>
                                  Belum ada rencana program perbaikan yang diisi.
                                </td>
                              </tr>
                            );
                          }
                          return ind.rtl_programs.map((prog, pIdx) => (
                            <tr key={`${ind.id}-${pIdx}`}>
                              <td className="p-2 text-center">{pIdx === 0 ? idx + 1 : ''}</td>
                              <td className="p-2">
                                {pIdx === 0 ? (
                                  <>
                                    <strong>{ind.code}:</strong> {ind.title}
                                  </>
                                ) : null}
                              </td>
                              <td className="p-2">
                                <span className="font-bold text-[#005AAB]">[Jangka {prog.term}]</span>{' '}
                                {prog.detail}
                              </td>
                              <td className="p-2 text-center">{prog.target_date}</td>
                              <td className="p-2">{prog.pic}</td>
                            </tr>
                          ));
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Blok Tanda Tangan: Kaprodi & Dekan saja */}
                  <div className="grid grid-cols-2 gap-8 pt-6 text-center text-xs max-w-lg mx-auto">
                    <div>
                      <p className="font-semibold">Ketua Program Studi</p>
                      <div className="h-14" />
                      <p className="font-bold underline">Dr. Ir. Budi Santoso</p>
                    </div>
                    <div>
                      <p className="font-semibold">Dekan Fakultas/Sekolah</p>
                      <div className="h-14" />
                      <p className="font-bold underline">Prof. Dr. Ir. Dekan FTSL</p>
                    </div>
                  </div>
                </>
              )}

              {/* ------------------------------------------------------------- */}
              {/* KONTEN TAHAP 3: PENINGKATAN (EVALUASI TINDAK LANJUT)          */}
              {/* ------------------------------------------------------------- */}
              {activeStage === 'PENINGKATAN' && (
                <>
                  {/* Ringkasan Pie Chart Progres Peningkatan */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                    <div className="flex flex-col items-center">
                      <div
                        className="w-36 h-36 rounded-full shadow-inner border border-slate-200"
                        style={{
                          background: `conic-gradient(#0284c7 0% ${baStats.fulfilledPct}%, #f59e0b ${baStats.fulfilledPct}% 100%)`
                        }}
                      />
                      <div className="flex flex-wrap justify-center items-center gap-4 mt-3 text-xs font-semibold">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-3 h-3 rounded-sm bg-sky-600" />
                          Memenuhi Final (3–4): {baStats.fulfilledPct}%
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-3 h-3 rounded-sm bg-amber-500" />
                          Belum Final (0–2): {baStats.unfulfilledPct}%
                        </span>
                      </div>
                    </div>

                    <table className="w-full text-xs border border-slate-300">
                      <thead className="bg-slate-100">
                        <tr>
                          <th className="p-2 text-left border-b border-slate-300">Kategori Capaian Final</th>
                          <th className="p-2 text-center border-b border-slate-300 w-24">Jumlah Butir</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {[4, 3, 2, 1, 0].map((sc) => (
                          <tr key={sc}>
                            <td className="p-2">{getAchievementCategory(sc).label}</td>
                            <td className="p-2 text-center font-bold">{baStats.categoryCounts[sc]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Tabel Rekap Evaluasi Tindak Lanjut */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                      Rekap Hasil Evaluasi Tindak Lanjut (Peningkatan)
                    </h4>
                    <table className="w-full text-xs border border-slate-300">
                      <thead className="bg-slate-100">
                        <tr>
                          <th className="p-2 border-b border-slate-300 w-10">No.</th>
                          <th className="p-2 text-left border-b border-slate-300">Temuan / Butir Standar</th>
                          <th className="p-2 text-left border-b border-slate-300">Status Penyelesaian Program</th>
                          <th className="p-2 text-left border-b border-slate-300">Catatan Auditor</th>
                          <th className="p-2 text-center border-b border-slate-300 w-32">Skor & Kategori Final</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {baStats.findingsList.map((ind, idx) => {
                          const finalCat = getAchievementCategory(ind.final_improvement_score);
                          const statusLabel =
                            ind.auditor_eval_status === 'SUDAH_SELESAI'
                              ? 'Sudah selesai'
                              : ind.auditor_eval_status === 'BELUM_SELESAI'
                              ? 'Belum selesai'
                              : ind.auditor_eval_status === 'BELUM_DILAKSANAKAN'
                              ? 'Belum dilaksanakan'
                              : 'Bukti belum lengkap atau belum sesuai';

                          return (
                            <tr key={ind.id}>
                              <td className="p-2 text-center">{idx + 1}</td>
                              <td className="p-2">
                                <strong>{ind.code}:</strong> {ind.title}
                              </td>
                              <td className="p-2 font-semibold">{statusLabel}</td>
                              <td className="p-2 text-slate-600">{ind.auditor_eval_notes || '-'}</td>
                              <td className="p-2 text-center">
                                <strong>Skor {ind.final_improvement_score}</strong>
                                <div className="text-[10px] text-slate-600">{finalCat.shortLabel}</div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Blok Tanda Tangan: 2 Auditor, Kaprodi, Dekan */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 text-center text-xs">
                    <div>
                      <p className="font-semibold">Auditor 1</p>
                      <div className="h-14" />
                      <p className="font-bold underline">Prof. Dr. Hendra Wijaya</p>
                    </div>
                    <div>
                      <p className="font-semibold">Auditor 2</p>
                      <div className="h-14" />
                      <p className="font-bold underline">Dr. Rina Kartika, M.T.</p>
                    </div>
                    <div>
                      <p className="font-semibold">Ketua Program Studi</p>
                      <div className="h-14" />
                      <p className="font-bold underline">Dr. Ir. Budi Santoso</p>
                    </div>
                    <div>
                      <p className="font-semibold">Dekan Fakultas/Sekolah</p>
                      <div className="h-14" />
                      <p className="font-bold underline">Prof. Dr. Ir. Dekan FTSL</p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL PANDUAN KATEGORI CAPAIAN (0-4) */}
      {showGlossaryModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 bg-[#004488] text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">Panduan Kategori Capaian (Skor 0–4)</h3>
              <button onClick={() => setShowGlossaryModal(false)} className="text-sky-200 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-2.5 text-xs">
              {[4, 3, 2, 1, 0].map((sc) => {
                const c = getAchievementCategory(sc);
                return (
                  <div key={sc} className={`p-3 rounded-xl border ${c.badgeClass} flex items-center justify-between`}>
                    <span className="font-bold">Skor {sc}: {c.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL PREVIEW DOKUMEN */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-50 border-b flex items-center justify-between">
              <h3 className="text-sm font-bold">Pratinjau Dokumen</h3>
              <button onClick={() => setPreviewDoc(null)}><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-2 text-xs">
              <p className="font-bold text-slate-900">{previewDoc.title}</p>
              <p className="font-mono text-[#005AAB] break-all">{previewDoc.url}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}