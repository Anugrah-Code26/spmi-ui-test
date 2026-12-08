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
  ShieldAlert,
  UserCog,
  CalendarClock,
  CheckSquare,
  FileCheck2,
  BarChart3,
  ClipboardList,
  Stamp,
  Settings2
} from 'lucide-react';

// ============================================================================
// 1. TYPE DEFINITIONS (Siap dipindah ke types/spmi.ts di Next.js TypeScript)
// ============================================================================

type RoleMode = 'AUDITEE' | 'AUDITOR' | 'EVALUATOR' | 'ADMIN_SPM';
type InputType = 'NUMBER' | 'PERCENTAGE' | 'SELECT' | 'BOOLEAN' | 'TEXT';
type FindingType = 'SESUAI' | 'OBSERVASI' | 'KTS_RINGAN' | 'KTS_BERAT';
type CompletionFilter = 'ALL' | 'FILLED' | 'UNFILLED' | 'REVISION';
type OfficialStageStatus = 'COMPLETED' | 'ACTIVE' | 'NOT_STARTED';

interface WorkflowStep {
  step: number;
  formCode: string;
  title: string;
  actor: 'Auditee' | 'Tim Auditor' | 'Evaluator' | 'Otomatis Sistem';
  actorRole: 'AUDITEE' | 'AUDITOR' | 'EVALUATOR' | 'AUTO';
  note?: string;
}

interface FieldThreshold {
  id: number;
  min_value: number;
  max_value: number;
  score: number;
  grade_label: string;
}

interface FieldOption {
  id: number;
  option_key: string;
  label: string;
  score_value: number;
}

interface IndicatorField {
  id: number;
  field_key: string;
  label: string;
  input_type: InputType;
  is_auto: boolean;
  api_source_endpoint?: string;
  api_system_name?: string;
  thresholds: FieldThreshold[];
  options?: FieldOption[];
}

interface EvidenceDoc {
  id: string;
  title: string;
  url: string;
  doc_type: 'PDF' | 'LINK_SIX' | 'SPREADSHEET';
  uploaded_at: string;
}

interface AmiScoreRecord {
  // Data Unit Terperiksa (Auditee)
  auditee_submitted_value: number | string;
  auditee_narrative: string;
  api_synced_value?: number | string;
  evidences: EvidenceDoc[];
  is_auditee_submitted: boolean;

  // Data Tim Auditor
  auditor_verified_value: number | string;
  final_score: number;
  is_manual_override: boolean;
  finding_type: FindingType;
  auditor_notes: string;
  is_auditor_verified: boolean;

  // Alur Permintaan Perbaikan (Revision Request oleh Auditor)
  revision_requested: boolean;
  revision_instruction: string;
  revision_requested_at?: string;

  // Data Evaluator (Form 2B & Rekonsiliasi 2B)
  evaluator_decision: 'DISETUJUI' | 'PERLU_PEMANTAUAN' | 'BELUM_DIEVALUASI';
  evaluator_notes: string;
  is_evaluator_approved: boolean;

  last_updated: string;
}

interface Indicator {
  id: number;
  code: string;
  title: string;
  target_value: string;
  unit_label: string;
  field: IndicatorField;
  scoresByUnit: Record<string, AmiScoreRecord>;
}

interface StandardItem {
  id: number;
  code: string;
  statement: string;
  weight: number;
  indicators: Indicator[];
}

interface Standard {
  id: number;
  code: string;
  name: string;
  scope: 'DIK' | 'LIT' | 'PKM' | 'TNA';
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

// ============================================================================
// 2. INITIAL MOCK DATA & KAMUS ISTILAH AWAM
// ============================================================================

const GLOSSARY_TERMS: {
  term: string;
  commonName: string;
  explanation: string;
}[] = [
  {
    term: 'Auditee',
    commonName: 'Program Studi / Unit Kerja yang Diaudit',
    explanation:
      'Pihak yang diaudit (misalnya Program Studi, Fakultas, atau Direktorat) yang mengisi data capaian mandiri dan melampirkan bukti dukung.'
  },
  {
    term: 'Auditor AMI',
    commonName: 'Tim Pemeriksa Mutu (Dosen/Tenaga Ahli Independen)',
    explanation:
      'Tim yang ditugaskan Satuan Penjaminan Mutu (SPM) ITB untuk memeriksa kebenaran data Auditee, menentukan skor 1–4, dan mencatat temuan.'
  },
  {
    term: 'Evaluator',
    commonName: 'Verifikator Akhir Institusi',
    explanation:
      'Tim pengendali mutu atau verifikator tingkat institut yang meninjau hasil pemeriksaan Auditor dan menetapkan rekomendasi peningkatan mutu berkelanjutan.'
  },
  {
    term: 'Desk Evaluation',
    commonName: 'Pemeriksaan Dokumen (Audit Meja)',
    explanation:
      'Tahap awal saat Tim Auditor memeriksa isian formulir dan dokumen bukti dukung secara daring sebelum melakukan kunjungan langsung.'
  },
  {
    term: 'Audit Lapangan (AL) / Visitasi',
    commonName: 'Kunjungan & Wawancara Lapangan',
    explanation:
      'Pertemuan langsung atau kunjungan fisik ke lokasi Auditee untuk mencocokkan kondisi nyata dengan laporan dokumen.'
  },
  {
    term: 'Evidence',
    commonName: 'Dokumen Bukti Dukung',
    explanation:
      'Berkas sahih (seperti SK, laporan kegiatan, notulensi, atau tautan data sistem ITB) yang membuktikan kebenaran angka capaian.'
  },
  {
    term: 'Auto-Sync API',
    commonName: 'Tarik Data Otomatis dari Sistem ITB',
    explanation:
      'Fitur penarikan angka langsung dari sistem resmi ITB (seperti SIX Akademik atau LPPM) sehingga Auditee tidak perlu menghitung manual.'
  },
  {
    term: 'Rubrik / Threshold',
    commonName: 'Panduan Rentang Nilai ke Skor (1,00 – 4,00)',
    explanation:
      'Tabel aturan yang mengubah angka capaian mentah (misal 95%) menjadi nilai mutu standar skala 1 sampai 4 secara otomatis.'
  },
  {
    term: 'RTL (Rencana Tindak Lanjut)',
    commonName: 'Rencana Perbaikan',
    explanation:
      'Komitmen langkah perbaikan beserta jadwal penyelesaian yang dibuat Auditee jika ditemukan kekurangan (KTS).'
  }
];

const FINDING_OPTIONS: {
  value: FindingType;
  label: string;
  shortLabel: string;
  plainTitle: string;
  badgeClass: string;
  dotColor: string;
  description: string;
  actionRequired: string;
}[] = [
  {
    value: 'SESUAI',
    label: 'SESUAI — Memenuhi / Melampaui Standar ITB',
    shortLabel: 'Sesuai (Memenuhi)',
    plainTitle: 'Memenuhi Standar Mutu ITB',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    dotColor: 'bg-emerald-500',
    description:
      'Capaian dan dokumen bukti dukung sudah lengkap serta memenuhi target standar mutu ITB yang ditetapkan.',
    actionRequired: 'Tidak perlu tindakan perbaikan.'
  },
  {
    value: 'OBSERVASI',
    label: 'OB (Observasi) — Saran Peningkatan Mutu',
    shortLabel: 'OB (Saran Peningkatan)',
    plainTitle: 'Saran Peningkatan Kualitas',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-300',
    dotColor: 'bg-sky-500',
    description:
      'Standar minimal sudah terpenuhi, namun ditemukan peluang peningkatan kualitas atau hal yang perlu diwaspadai agar tidak menjadi masalah di masa depan.',
    actionRequired: 'Disarankan untuk ditindaklanjuti pada siklus berikutnya.'
  },
  {
    value: 'KTS_RINGAN',
    label: 'KTS Ringan — Kekurangan Minor / Administratif',
    shortLabel: 'KTS Ringan (Minor)',
    plainTitle: 'Ketidaksesuaian Ringan (Kekurangan Minor)',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-300',
    dotColor: 'bg-amber-500',
    description:
      'Ditemukan penyimpangan kecil atau kelengkapan administrasi yang kurang (misalnya dokumen belum ditandatangani atau pembaruan berkala terlambat), namun tidak berdampak fatal pada proses utama.',
    actionRequired: 'Wajib dibuatkan Rencana Perbaikan (Form 13).'
  },
  {
    value: 'KTS_BERAT',
    label: 'KTS Berat — Pelanggaran / Kekurangan Mayor',
    shortLabel: 'KTS Berat (Mayor)',
    plainTitle: 'Ketidaksesuaian Berat (Kekurangan Mayor)',
    badgeClass: 'bg-rose-50 text-rose-900 border-rose-300',
    dotColor: 'bg-rose-500',
    description:
      'Ditemukan penyimpangan serius, standar mutu tidak dijalankan secara sistematis, atau ketiadaan bukti utama yang berdampak langsung pada mutu layanan/lulusan.',
    actionRequired: 'Wajib segera diperbaiki dan diverifikasi ulang.'
  }
];

const AMI_WORKFLOW_STEPS: WorkflowStep[] = [
  { step: 1, formCode: 'FORM-01', title: 'Form 1 - Pengisian Auditee', actor: 'Auditee', actorRole: 'AUDITEE', note: 'Evaluasi Diri & Bukti' },
  { step: 2, formCode: 'FORM-06', title: 'Form 6 - Telaah Dokumen Auditor', actor: 'Tim Auditor', actorRole: 'AUDITOR', note: 'Daftar Tilik Awal' },
  { step: 3, formCode: 'FORM-07', title: 'Form 7 - Daftar Pertanyaan & Jadwal AL', actor: 'Tim Auditor', actorRole: 'AUDITOR', note: 'Agenda Kunjungan' },
  { step: 4, formCode: 'FORM-09A', title: 'Form 9 - Penilaian Dokumen Auditor', actor: 'Tim Auditor', actorRole: 'AUDITOR', note: 'Skor & Temuan Awal' },
  { step: 5, formCode: 'FORM-09R', title: 'Rekonsiliasi Form 9 - Auditor', actor: 'Tim Auditor', actorRole: 'AUDITOR', note: 'Penyelarasan Sebelum AL' },
  { step: 6, formCode: 'FORM-09U', title: 'Form 9 - Tanggapan Auditee', actor: 'Auditee', actorRole: 'AUDITEE', note: 'Perbaikan & Klarifikasi' },
  { step: 7, formCode: 'FORM-10A', title: 'Form 10 - Berita Acara Lapangan (AL)', actor: 'Tim Auditor', actorRole: 'AUDITOR', note: 'Temuan Kunjungan' },
  { step: 8, formCode: 'FORM-10U', title: 'Form 10 - Tanggapan Auditee', actor: 'Auditee', actorRole: 'AUDITEE', note: 'Tanggapan Berita Acara' },
  { step: 9, formCode: 'FORM-10K', title: 'Form 10 - Keputusan Akhir Auditor', actor: 'Tim Auditor', actorRole: 'AUDITOR', note: 'Penetapan Final Temuan' },
  { step: 10, formCode: 'FORM-12', title: 'Form 12 - Rekapitulasi Otomatis', actor: 'Otomatis Sistem', actorRole: 'AUTO', note: 'Kompilasi Tanpa Input' },
  { step: 11, formCode: 'FORM-13', title: 'Form 13 - Rencana Tindak Lanjut (RTL)', actor: 'Auditee', actorRole: 'AUDITEE', note: 'Matriks Rencana Perbaikan' },
  { step: 12, formCode: 'FORM-02A', title: 'Form 2A - Laporan Realisasi RTL', actor: 'Auditee', actorRole: 'AUDITEE', note: 'Bukti Hasil Perbaikan' },
  { step: 13, formCode: 'FORM-02B', title: 'Form 2B - Penilaian Evaluator', actor: 'Evaluator', actorRole: 'EVALUATOR', note: 'Verifikasi Realisasi' },
  { step: 14, formCode: 'FORM-02BR', title: 'Rekonsiliasi 2B - Evaluator', actor: 'Evaluator', actorRole: 'EVALUATOR', note: 'Rekomendasi Strategis' },
  { step: 15, formCode: 'FORM-02BU', title: 'Rekonsiliasi 2B - Auditee', actor: 'Auditee', actorRole: 'AUDITEE', note: 'Pengesahan Penutupan' }
];

const INITIAL_STAGE_STATUSES: Record<number, OfficialStageStatus> = {
  1: 'COMPLETED',
  2: 'COMPLETED',
  3: 'COMPLETED',
  4: 'COMPLETED',
  5: 'COMPLETED',
  6: 'COMPLETED',
  7: 'COMPLETED',
  8: 'COMPLETED',
  9: 'COMPLETED',
  10: 'COMPLETED',
  11: 'ACTIVE', // Sedang berlangsung di Form 13 - Rencana Tindak Lanjut (RTL)
  12: 'NOT_STARTED',
  13: 'NOT_STARTED',
  14: 'NOT_STARTED',
  15: 'NOT_STARTED'
};

const CYCLES = [
  { id: 1, label: 'Siklus AMI Akademik 2026 (TA 2025/2026) — Aktif' },
  { id: 2, label: 'Siklus AMI Akademik 2025 (TA 2024/2025) — Arsip' }
];

const UNITS = [
  { id: 'UNIT-150', code: 'UNIT-150', name: 'Program Studi Sarjana Teknik Sipil (FTSL)' },
  { id: 'UNIT-135', code: 'UNIT-135', name: 'Program Studi Sarjana Teknik Informatika (STEI)' }
];

const INITIAL_STANDARD_GROUPS: StandardGroup[] = [
  {
    id: 1,
    code: 'SN-DIKTI',
    name: 'Standar Nasional Pendidikan Tinggi & Akademik ITB',
    standards: [
      {
        id: 1,
        code: 'STD-DIK',
        name: 'Standar Pembelajaran & Kurikulum',
        scope: 'DIK',
        items: [
          {
            id: 101,
            code: 'DIK-01',
            statement:
              'Program studi menyelenggarakan kurikulum berbasis capaian pembelajaran (OBE) yang dievaluasi secara berkala bersama pemangku kepentingan.',
            weight: 3.0,
            indicators: [
              {
                id: 1001,
                code: 'IND-DIK-01.1',
                title: 'Persentase mata kuliah yang mengimplementasikan RPS berbasis OBE',
                target_value: '≥ 95%',
                unit_label: '%',
                field: {
                  id: 1,
                  field_key: 'pct_obe_rps',
                  label: 'Persentase RPS Terintegrasi OBE',
                  input_type: 'PERCENTAGE',
                  is_auto: true,
                  api_source_endpoint: '/api/v1/kurikulum/obe-sync',
                  api_system_name: 'SIX Akademik ITB',
                  thresholds: [
                    { id: 1, min_value: 95, max_value: 100, score: 4.0, grade_label: 'Sangat Baik (A)' },
                    { id: 2, min_value: 80, max_value: 94.99, score: 3.0, grade_label: 'Baik (B)' },
                    { id: 3, min_value: 60, max_value: 79.99, score: 2.0, grade_label: 'Cukup (C)' },
                    { id: 4, min_value: 0, max_value: 59.99, score: 1.0, grade_label: 'Kurang (D)' }
                  ]
                },
                scoresByUnit: {
                  'UNIT-150': {
                    auditee_submitted_value: 96.5,
                    auditee_narrative:
                      'Sebanyak 56 dari 58 mata kuliah wajib dan pilihan telah memiliki dokumen RPS berbasis OBE yang diunggah ke SIX Akademik.',
                    api_synced_value: 96.5,
                    evidences: [
                      {
                        id: 'EV-101',
                        title: 'Rekapitulasi RPS OBE Semester I & II 2025/2026',
                        url: 'https://six.itb.ac.id/kurikulum/rekap-obe-150',
                        doc_type: 'LINK_SIX',
                        uploaded_at: '2 hari lalu'
                      }
                    ],
                    is_auditee_submitted: true,
                    auditor_verified_value: 96.5,
                    final_score: 4.0,
                    is_manual_override: false,
                    finding_type: 'SESUAI',
                    auditor_notes: 'Data RPS terverifikasi lengkap dan sinkron dengan sistem SIX ITB.',
                    is_auditor_verified: true,
                    revision_requested: false,
                    revision_instruction: '',
                    evaluator_decision: 'DISETUJUI',
                    evaluator_notes: 'Pertahankan keterlibatan dewan penasihat industri dalam peninjauan kurikulum.',
                    is_evaluator_approved: true,
                    last_updated: 'Kemarin, 14:20 WIB'
                  },
                  'UNIT-135': {
                    auditee_submitted_value: 98.0,
                    auditee_narrative: 'Seluruh mata kuliah inti kurikulum 2024 sudah berbasis OBE.',
                    api_synced_value: 98.0,
                    evidences: [
                      {
                        id: 'EV-102',
                        title: 'Dokumen Kurikulum OBE IF ITB',
                        url: 'https://spmi.itb.ac.id/vault/unit-135/kurikulum-obe.pdf',
                        doc_type: 'PDF',
                        uploaded_at: '3 hari lalu'
                      }
                    ],
                    is_auditee_submitted: true,
                    auditor_verified_value: 98.0,
                    final_score: 4.0,
                    is_manual_override: false,
                    finding_type: 'SESUAI',
                    auditor_notes: 'Sangat baik, memenuhi standar akreditasi internasional.',
                    is_auditor_verified: true,
                    revision_requested: false,
                    revision_instruction: '',
                    evaluator_decision: 'DISETUJUI',
                    evaluator_notes: '',
                    is_evaluator_approved: true,
                    last_updated: '2 hari lalu'
                  }
                }
              }
            ]
          },
          {
            id: 102,
            code: 'DIK-02',
            statement:
              'Program studi memastikan kelulusan tepat waktu dan efektivitas pembimbingan akademik mahasiswa.',
            weight: 2.5,
            indicators: [
              {
                id: 1002,
                code: 'IND-DIK-02.1',
                title: 'Persentase kelulusan tepat waktu mahasiswa program sarjana',
                target_value: '≥ 80%',
                unit_label: '%',
                field: {
                  id: 2,
                  field_key: 'pct_on_time_grad',
                  label: 'Persentase Kelulusan Tepat Waktu',
                  input_type: 'PERCENTAGE',
                  is_auto: true,
                  api_source_endpoint: '/api/v1/akademik/kelulusan',
                  api_system_name: 'SIX Akademik ITB',
                  thresholds: [
                    { id: 5, min_value: 85, max_value: 100, score: 4.0, grade_label: 'Sangat Baik (A)' },
                    { id: 6, min_value: 75, max_value: 84.99, score: 3.0, grade_label: 'Baik (B)' },
                    { id: 7, min_value: 60, max_value: 74.99, score: 2.0, grade_label: 'Cukup (C)' },
                    { id: 8, min_value: 0, max_value: 59.99, score: 1.0, grade_label: 'Kurang (D)' }
                  ]
                },
                scoresByUnit: {
                  'UNIT-150': {
                    auditee_submitted_value: 82.0,
                    auditee_narrative:
                      'Tingkat kelulusan tepat waktu meningkat 4% berkat program pemantauan tugas akhir terstruktur.',
                    api_synced_value: 81.5,
                    evidences: [
                      {
                        id: 'EV-103',
                        title: 'Laporan Yudisium & Monitoring Tugas Akhir 2025',
                        url: 'https://spmi.itb.ac.id/vault/unit-150/yudisium-2025.pdf',
                        doc_type: 'PDF',
                        uploaded_at: '1 hari lalu'
                      }
                    ],
                    is_auditee_submitted: true,
                    auditor_verified_value: 81.5,
                    final_score: 3.0,
                    is_manual_override: false,
                    finding_type: 'OBSERVASI',
                    auditor_notes:
                      'Capaian baik (81,5%), namun perlu pemantauan khusus bagi mahasiswa angkatan 2021 yang belum seminar proposal.',
                    is_auditor_verified: true,
                    revision_requested: false,
                    revision_instruction: '',
                    evaluator_decision: 'BELUM_DIEVALUASI',
                    evaluator_notes: '',
                    is_evaluator_approved: false,
                    last_updated: 'Hari ini, 09:15 WIB'
                  },
                  'UNIT-135': {
                    auditee_submitted_value: 88.5,
                    auditee_narrative: 'Monitoring tugas akhir dilakukan dua mingguan.',
                    api_synced_value: 88.5,
                    evidences: [
                      {
                        id: 'EV-104',
                        title: 'Statistik Kelulusan SIX IF',
                        url: 'https://six.itb.ac.id/kelulusan/135',
                        doc_type: 'LINK_SIX',
                        uploaded_at: '2 hari lalu'
                      }
                    ],
                    is_auditee_submitted: true,
                    auditor_verified_value: 88.5,
                    final_score: 4.0,
                    is_manual_override: false,
                    finding_type: 'SESUAI',
                    auditor_notes: 'Memenuhi target sangat baik.',
                    is_auditor_verified: true,
                    revision_requested: false,
                    revision_instruction: '',
                    evaluator_decision: 'DISETUJUI',
                    evaluator_notes: '',
                    is_evaluator_approved: true,
                    last_updated: 'Kemarin'
                  }
                }
              }
            ]
          }
        ]
      },
      {
        id: 2,
        code: 'STD-LIT',
        name: 'Standar Penelitian & Publikasi Ilmiah',
        scope: 'LIT',
        items: [
          {
            id: 201,
            code: 'LIT-01',
            statement:
              'Dosen tetap program studi menghasilkan publikasi ilmiah internasional bereputasi (Scopus Q1/Q2) sesuai peta jalan riset.',
            weight: 3.0,
            indicators: [
              {
                id: 2001,
                code: 'IND-LIT-01.1',
                title: 'Rata-rata jumlah publikasi jurnal internasional Q1/Q2 per dosen per tahun',
                target_value: '≥ 1,20',
                unit_label: 'artikel/dosen',
                field: {
                  id: 3,
                  field_key: 'avg_pub_q1q2',
                  label: 'Rasio Publikasi Jurnal Q1/Q2 per Dosen',
                  input_type: 'NUMBER',
                  is_auto: true,
                  api_source_endpoint: '/api/v1/lppm/publikasi-dosen',
                  api_system_name: 'Sistem LPPM ITB',
                  thresholds: [
                    { id: 9, min_value: 1.5, max_value: 99, score: 4.0, grade_label: 'Sangat Baik (A)' },
                    { id: 10, min_value: 1.2, max_value: 1.49, score: 3.0, grade_label: 'Baik (B)' },
                    { id: 11, min_value: 0.75, max_value: 1.19, score: 2.0, grade_label: 'Cukup (C)' },
                    { id: 12, min_value: 0, max_value: 0.74, score: 1.0, grade_label: 'Kurang (D)' }
                  ]
                },
                scoresByUnit: {
                  'UNIT-150': {
                    auditee_submitted_value: 1.15,
                    auditee_narrative:
                      'Terdapat 46 publikasi terindeks Scopus oleh 40 dosen tetap pada tahun berjalan.',
                    api_synced_value: 0.85,
                    evidences: [
                      {
                        id: 'EV-201',
                        title: 'Daftar Publikasi Dosen Teknik Sipil 2025',
                        url: 'https://spmi.itb.ac.id/vault/unit-150/publikasi-2025.pdf',
                        doc_type: 'PDF',
                        uploaded_at: '4 hari lalu'
                      }
                    ],
                    is_auditee_submitted: true,
                    auditor_verified_value: 0.85,
                    final_score: 2.0,
                    is_manual_override: false,
                    finding_type: 'KTS_RINGAN',
                    auditor_notes:
                      'Terdapat selisih antara klaim unit (1,15) dengan data LPPM (0,85) karena 12 artikel prosiding ikut dihitung sebagai jurnal Q1/Q2.',
                    is_auditor_verified: false,
                    revision_requested: true,
                    revision_instruction:
                      'Mohon perbaiki rincian daftar publikasi agar hanya menghitung artikel jurnal Q1/Q2 yang terverifikasi di sistem LPPM ITB, serta unggah rekap pembaruannya.',
                    revision_requested_at: 'Hari ini, 10:05 WIB',
                    evaluator_decision: 'PERLU_PEMANTAUAN',
                    evaluator_notes: 'Perlu dukungan hibah penulisan jurnal internasional bagi dosen muda.',
                    is_evaluator_approved: false,
                    last_updated: 'Menunggu Perbaikan Auditee'
                  },
                  'UNIT-135': {
                    auditee_submitted_value: 1.65,
                    auditee_narrative: 'Didukung oleh 6 kelompok keahlian aktif.',
                    api_synced_value: 1.65,
                    evidences: [
                      {
                        id: 'EV-202',
                        title: 'Rekap Publikasi LPPM STEI',
                        url: 'https://lppm.itb.ac.id/stats/135',
                        doc_type: 'LINK_SIX',
                        uploaded_at: '2 hari lalu'
                      }
                    ],
                    is_auditee_submitted: true,
                    auditor_verified_value: 1.65,
                    final_score: 4.0,
                    is_manual_override: false,
                    finding_type: 'SESUAI',
                    auditor_notes: 'Melampaui target standar ITB.',
                    is_auditor_verified: true,
                    revision_requested: false,
                    revision_instruction: '',
                    evaluator_decision: 'DISETUJUI',
                    evaluator_notes: '',
                    is_evaluator_approved: true,
                    last_updated: 'Kemarin'
                  }
                }
              }
            ]
          }
        ]
      },
      {
        id: 3,
        code: 'STD-PKM',
        name: 'Standar Pengabdian kepada Masyarakat',
        scope: 'PKM',
        items: [
          {
            id: 301,
            code: 'PKM-01',
            statement:
              'Program studi melaksanakan kegiatan pengabdian kepada masyarakat yang melibatkan mahasiswa dan berdampak pada penyelesaian masalah mitra.',
            weight: 2.0,
            indicators: [
              {
                id: 3001,
                code: 'IND-PKM-01.1',
                title: 'Persentase kegiatan PkM dosen yang melibatkan partisipasi aktif mahasiswa',
                target_value: '≥ 75%',
                unit_label: '%',
                field: {
                  id: 4,
                  field_key: 'pct_pkm_student',
                  label: 'Persentase Kegiatan PkM Melibatkan Mahasiswa',
                  input_type: 'PERCENTAGE',
                  is_auto: false,
                  thresholds: [
                    { id: 13, min_value: 85, max_value: 100, score: 4.0, grade_label: 'Sangat Baik (A)' },
                    { id: 14, min_value: 70, max_value: 84.99, score: 3.0, grade_label: 'Baik (B)' },
                    { id: 15, min_value: 50, max_value: 69.99, score: 2.0, grade_label: 'Cukup (C)' },
                    { id: 16, min_value: 0, max_value: 49.99, score: 1.0, grade_label: 'Kurang (D)' }
                  ]
                },
                scoresByUnit: {
                  'UNIT-150': {
                    auditee_submitted_value: '',
                    auditee_narrative: '',
                    evidences: [],
                    is_auditee_submitted: false,
                    auditor_verified_value: '',
                    final_score: 1.0,
                    is_manual_override: false,
                    finding_type: 'SESUAI',
                    auditor_notes: '',
                    is_auditor_verified: false,
                    revision_requested: false,
                    revision_instruction: '',
                    evaluator_decision: 'BELUM_DIEVALUASI',
                    evaluator_notes: '',
                    is_evaluator_approved: false,
                    last_updated: 'Belum diisi'
                  },
                  'UNIT-135': {
                    auditee_submitted_value: 90,
                    auditee_narrative: 'Sebagian besar PkM terintegrasi dengan kuliah proyek.',
                    evidences: [
                      {
                        id: 'EV-301',
                        title: 'Laporan Akhir PkM 2025',
                        url: 'https://spmi.itb.ac.id/vault/unit-135/pkm-2025.pdf',
                        doc_type: 'PDF',
                        uploaded_at: '1 hari lalu'
                      }
                    ],
                    is_auditee_submitted: true,
                    auditor_verified_value: 90,
                    final_score: 4.0,
                    is_manual_override: false,
                    finding_type: 'SESUAI',
                    auditor_notes: 'Dokumentasi lengkap.',
                    is_auditor_verified: true,
                    revision_requested: false,
                    revision_instruction: '',
                    evaluator_decision: 'DISETUJUI',
                    evaluator_notes: '',
                    is_evaluator_approved: true,
                    last_updated: 'Kemarin'
                  }
                }
              }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 2,
    code: 'SPMI-KHUSUS',
    name: 'Standar Khusus Tata Kelola, Sarana & Budaya Mutu ITB',
    standards: [
      {
        id: 4,
        code: 'STD-TNA',
        name: 'Standar Sarana Prasarana & K3L Laboratorium',
        scope: 'TNA',
        items: [
          {
            id: 401,
            code: 'TNA-01',
            statement:
              'Seluruh laboratorium pendidikan dan riset memenuhi standar keselamatan kerja (K3L) serta memiliki jadwal kalibrasi peralatan yang terdokumentasi.',
            weight: 2.5,
            indicators: [
              {
                id: 4001,
                code: 'IND-TNA-01.1',
                title: 'Status pemenuhan standar K3L dan kalibrasi peralatan laboratorium',
                target_value: '100% Terkalibrasi & Layak K3L',
                unit_label: 'status',
                field: {
                  id: 5,
                  field_key: 'lab_k3l_status',
                  label: 'Tingkat Pemenuhan K3L & Kalibrasi Alat Lab',
                  input_type: 'SELECT',
                  is_auto: false,
                  thresholds: [],
                  options: [
                    {
                      id: 1,
                      option_key: 'OPT_FULL',
                      label: '100% Laboratorium memenuhi K3L dan seluruh alat terkalibrasi aktif',
                      score_value: 4.0
                    },
                    {
                      id: 2,
                      option_key: 'OPT_PARTIAL_CAL',
                      label: 'K3L terpenuhi, namun sebagian kecil alat masih dalam proses kalibrasi',
                      score_value: 3.0
                    },
                    {
                      id: 3,
                      option_key: 'OPT_MINOR_GAP',
                      label: 'Ditemukan APAR/perlengkapan K3L kedaluwarsa atau belum dikalibrasi',
                      score_value: 2.0
                    },
                    {
                      id: 4,
                      option_key: 'OPT_NONE',
                      label: 'Belum memiliki dokumen inspeksi K3L dan log kalibrasi',
                      score_value: 1.0
                    }
                  ]
                },
                scoresByUnit: {
                  'UNIT-150': {
                    auditee_submitted_value: 'OPT_PARTIAL_CAL',
                    auditee_narrative:
                      'Inspeksi K3L rutin dilakukan per semester, 2 unit alat uji tekan sedang antre kalibrasi eksternal.',
                    evidences: [
                      {
                        id: 'EV-401',
                        title: 'Log Inspeksi K3L & Jadwal Kalibrasi Lab FTSL',
                        url: 'https://spmi.itb.ac.id/vault/unit-150/k3l-lab.pdf',
                        doc_type: 'PDF',
                        uploaded_at: '3 hari lalu'
                      }
                    ],
                    is_auditee_submitted: true,
                    auditor_verified_value: 'OPT_MINOR_GAP',
                    final_score: 2.0,
                    is_manual_override: false,
                    finding_type: 'KTS_RINGAN',
                    auditor_notes:
                      'Saat pengecekan dokumen ditemukan 2 tabung APAR di Lab Mekanika Tanah melewati batas masa berlaku.',
                    is_auditor_verified: true,
                    revision_requested: false,
                    revision_instruction: '',
                    evaluator_decision: 'BELUM_DIEVALUASI',
                    evaluator_notes: '',
                    is_evaluator_approved: false,
                    last_updated: 'Kemarin, 16:40 WIB'
                  },
                  'UNIT-135': {
                    auditee_submitted_value: 'OPT_FULL',
                    auditee_narrative: 'Seluruh ruang server dan lab komputer telah diinspeksi K3L.',
                    evidences: [
                      {
                        id: 'EV-402',
                        title: 'Berita Acara Inspeksi K3L STEI',
                        url: 'https://spmi.itb.ac.id/vault/unit-135/k3l-stei.pdf',
                        doc_type: 'PDF',
                        uploaded_at: '4 hari lalu'
                      }
                    ],
                    is_auditee_submitted: true,
                    auditor_verified_value: 'OPT_FULL',
                    final_score: 4.0,
                    is_manual_override: false,
                    finding_type: 'SESUAI',
                    auditor_notes: 'Sangat tertib dan lengkap.',
                    is_auditor_verified: true,
                    revision_requested: false,
                    revision_instruction: '',
                    evaluator_decision: 'DISETUJUI',
                    evaluator_notes: '',
                    is_evaluator_approved: true,
                    last_updated: '3 hari lalu'
                  }
                }
              }
            ]
          }
        ]
      }
    ]
  }
];

function getIndicatorCompletionStatus(
  rec: AmiScoreRecord | undefined,
  roleMode: RoleMode
): { isFilled: boolean; missingReasons: string[]; needsRevision: boolean } {
  const missingReasons: string[] = [];
  if (!rec) {
    return { isFilled: false, missingReasons: ['Data belum tersedia'], needsRevision: false };
  }

  if (roleMode === 'AUDITEE') {
    if (rec.revision_requested) {
      missingReasons.push('Perlu Perbaikan sesuai catatan Auditor');
      return { isFilled: false, missingReasons, needsRevision: true };
    }

    const hasVal =
      rec.auditee_submitted_value !== '' &&
      rec.auditee_submitted_value !== null &&
      rec.auditee_submitted_value !== undefined;
    const hasEv = rec.evidences && rec.evidences.length > 0;

    if (!hasVal) missingReasons.push('Angka capaian kosong');
    if (!hasEv) missingReasons.push('Dokumen bukti dukung kosong');
    if (hasVal && hasEv && !rec.is_auditee_submitted) {
      missingReasons.push('Belum klik Kirim Isian');
    }
    return { isFilled: missingReasons.length === 0, missingReasons, needsRevision: false };
  }

  if (roleMode === 'AUDITOR') {
    if (rec.revision_requested) {
      missingReasons.push('Menunggu Revisi Auditee');
      return { isFilled: false, missingReasons, needsRevision: true };
    }

    const hasVerVal =
      rec.auditor_verified_value !== '' &&
      rec.auditor_verified_value !== null &&
      rec.auditor_verified_value !== undefined;
    const needsNotes = rec.finding_type !== 'SESUAI';
    const hasNotes = rec.auditor_notes && rec.auditor_notes.trim().length >= 10;

    if (!hasVerVal) missingReasons.push('Angka pemeriksaan belum diisi');
    if (needsNotes && !hasNotes) {
      missingReasons.push(`Catatan ${rec.finding_type.replace('_', ' ')} wajib diisi`);
    }
    if (hasVerVal && (!needsNotes || hasNotes) && !rec.is_auditor_verified) {
      missingReasons.push('Belum disahkan Auditor');
    }
    return { isFilled: missingReasons.length === 0, missingReasons, needsRevision: false };
  }

  if (roleMode === 'EVALUATOR') {
    if (!rec.is_evaluator_approved || rec.evaluator_decision === 'BELUM_DIEVALUASI') {
      missingReasons.push('Belum diverifikasi Evaluator');
      return { isFilled: false, missingReasons, needsRevision: false };
    }
    return { isFilled: true, missingReasons: [], needsRevision: false };
  }

  // ADMIN_SPM
  return { isFilled: true, missingReasons: [], needsRevision: false };
}

function computeScoreFromField(
  field: IndicatorField,
  rawValue: number | string
): { score: number; gradeLabel: string } {
  if (field.input_type === 'SELECT' && field.options) {
    const matchedOpt = field.options.find((o) => o.option_key === String(rawValue));
    if (matchedOpt) {
      return {
        score: matchedOpt.score_value,
        gradeLabel:
          matchedOpt.score_value >= 4
            ? 'Sangat Baik (A)'
            : matchedOpt.score_value >= 3
            ? 'Baik (B)'
            : matchedOpt.score_value >= 2
            ? 'Cukup (C)'
            : 'Kurang (D)'
      };
    }
    return { score: 1.0, gradeLabel: 'Belum Dipilih' };
  }

  const numVal = Number(rawValue);
  if (isNaN(numVal)) return { score: 1.0, gradeLabel: 'Belum Valid' };

  for (const t of field.thresholds) {
    if (numVal >= t.min_value && numVal <= t.max_value) {
      return { score: t.score, gradeLabel: t.grade_label };
    }
  }
  return { score: 1.0, gradeLabel: 'Di Bawah Ambang (D)' };
}

// ============================================================================
// 4. MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  // Role & Cycle State
  const [roleMode, setRoleMode] = useState<RoleMode>('AUDITEE');
  // viewingStageId diatur ke Tahap 11 (Form 13 - RTL) sesuai kondisi siklus yang sedang berjalan
  const [viewingStageId, setViewingStageId] = useState<number>(11);
  // stageStatuses adalah status resmi tiap tahapan siklus (HANYA bisa diubah oleh Admin SPM)
  const [stageStatuses, setStageStatuses] = useState<Record<number, OfficialStageStatus>>(
    INITIAL_STAGE_STATUSES
  );
  const [selectedCycleId, setSelectedCycleId] = useState<number>(1);
  const [selectedUnitId, setSelectedUnitId] = useState<string>('UNIT-150');

  // State khusus untuk Form-form tahapan lanjutan (Form 6, 7, 10, 13, 2A, 2B)
  const [form6Checklist, setForm6Checklist] = useState<
    Record<number, { docComplete: boolean; fieldVisitNeeded: boolean; question: string }>
  >({
    101: {
      docComplete: true,
      fieldVisitNeeded: false,
      question: 'Bagaimana mekanisme evaluasi ketercapaian CPL pada mata kuliah pilihan?'
    },
    102: {
      docComplete: true,
      fieldVisitNeeded: true,
      question: 'Mohon tunjukkan log perwalian mahasiswa angkatan 2021 yang melewati semester 8.'
    },
    201: {
      docComplete: false,
      fieldVisitNeeded: true,
      question: 'Klarifikasi 3 artikel prosiding yang ikut terhitung pada klaim publikasi Q1/Q2.'
    },
    301: {
      docComplete: false,
      fieldVisitNeeded: false,
      question: 'Unit belum mengunggah daftar judul kegiatan pengabdian masyarakat.'
    },
    401: {
      docComplete: true,
      fieldVisitNeeded: true,
      question: 'Cek fisik sertifikat kalibrasi alat uji dan masa berlaku APAR di Lab Mekanika Tanah.'
    }
  });

  const [form7Agenda, setForm7Agenda] = useState<
    { id: string; time: string; topic: string; pic: string; location: string }[]
  >([
    {
      id: 'AG-1',
      time: '08:30 – 09:30 WIB',
      topic: 'Pembukaan Audit Lapangan & Paparan Umum Kaprodi (DIK-01, DIK-02)',
      pic: 'Kaprodi & Tim Gugus Kendali Mutu Prodi',
      location: 'Ruang Rapat Gedung Teknik Sipil Lt. 2'
    },
    {
      id: 'AG-2',
      time: '09:30 – 11:00 WIB',
      topic: 'Verifikasi Publikasi Riset & Pengabdian Masyarakat (LIT-01, PKM-01)',
      pic: 'Koordinator Riset & KK FTSL',
      location: 'Ruang Rapat Gedung Teknik Sipil Lt. 2'
    },
    {
      id: 'AG-3',
      time: '11:00 – 12:00 WIB',
      topic: 'Kunjungan Fisik Laboratorium & Inspeksi K3L / Kalibrasi Alat (TNA-01)',
      pic: 'Kepala Laboratorium & Pranata Lab (PLP)',
      location: 'Lab Mekanika Tanah & Lab Struktur FTSL'
    }
  ]);

  const [form10Data, setForm10Data] = useState<
    Record<
      number,
      {
        rootCause: string;
        alVerified: boolean;
        auditeeResponse: string;
        finalDecision: 'DISETUJUI_SESUAI_AL' | 'DITETAPKAN_KTS' | 'DITUTUP_SAAT_AL';
      }
    >
  >({
    201: {
      rootCause: 'Belum ada pemilahan otomatis antara jurnal Q1/Q2 dan prosiding terindeks Scopus di tingkat prodi.',
      alVerified: true,
      auditeeResponse: 'Prodi menyetujui hasil verifikasi 0,85 dan akan menyusun SOP rekap publikasi berbasis data LPPM.',
      finalDecision: 'DITETAPKAN_KTS'
    },
    401: {
      rootCause: 'Jadwal kalibrasi alat uji belum terintegrasi dengan pengingat anggaran tahunan fakultas.',
      alVerified: true,
      auditeeResponse: 'Pengajuan pengisian ulang APAR dan kalibrasi alat telah diajukan ke Wakil Dekan Sumber Daya.',
      finalDecision: 'DITETAPKAN_KTS'
    }
  });

  const [form13RtlData, setForm13RtlData] = useState<
    Record<
      number,
      {
        correctiveAction: string;
        picName: string;
        targetDate: string;
        realizationPct: number;
        realizationReport: string;
        realizationEvidence: string;
        finalSignedOff: boolean;
      }
    >
  >({
    201: {
      correctiveAction: '',
      picName: '',
      targetDate: '2026-09-30',
      realizationPct: 0,
      realizationReport: '',
      realizationEvidence: '',
      finalSignedOff: false
    },
    401: {
      correctiveAction: 'Penggantian seluruh tabung APAR kedaluwarsa di 8 laboratorium dan pelaksanaan kalibrasi alat uji Lab Mekanika Tanah.',
      picName: 'Kepala Laboratorium K3L FTSL (Ir. Ahmad Fauzi, M.T.)',
      targetDate: '2026-06-15',
      realizationPct: 100,
      realizationReport: 'Seluruh 12 unit APAR telah diisi ulang dan sertifikat kalibrasi alat uji telah terbit dari lembaga terakreditasi.',
      realizationEvidence: 'Sertifikat_Kalibrasi_dan_Berita_Acara_Inspeksi_K3L_2026.pdf',
      finalSignedOff: true
    }
  });

  // Deadline Window Control (Simulasi Waktu Pengisian Masih Dibuka vs Sudah Ditutup)
  const [isSubmissionWindowOpen, setIsSubmissionWindowOpen] = useState<boolean>(true);

  // Master Data & Scores State
  const [standardGroups, setStandardGroups] = useState<StandardGroup[]>(INITIAL_STANDARD_GROUPS);
  const [selectedItemId, setSelectedItemId] = useState<number>(101);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [completionFilter, setCompletionFilter] = useState<CompletionFilter>('ALL');
  const [expandedStandards, setExpandedStandards] = useState<Record<number, boolean>>({
    1: true,
    2: true,
    3: true,
    4: true
  });

  // Validation & Loading States
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [isSyncingApi, setIsSyncingApi] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Evidence Input State
  const [newEvidenceTitle, setNewEvidenceTitle] = useState<Record<number, string>>({});
  const [newEvidenceUrl, setNewEvidenceUrl] = useState<Record<number, string>>({});

  // Revision Request Draft State (Auditor -> Auditee)
  const [revisionDraftByInd, setRevisionDraftByInd] = useState<Record<number, string>>({});

  // Modal & Toast States
  const [previewDoc, setPreviewDoc] = useState<EvidenceDoc | null>(null);
  const [showDevModal, setShowDevModal] = useState<boolean>(false);
  const [showGlossaryModal, setShowGlossaryModal] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = (type: ToastMessage['type'], title: string, message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  // Derived Context Objects
  const selectedCycle = useMemo(
    () => CYCLES.find((c) => c.id === selectedCycleId) || CYCLES[0],
    [selectedCycleId]
  );

  const selectedUnit = useMemo(
    () => UNITS.find((u) => u.id === selectedUnitId) || UNITS[0],
    [selectedUnitId]
  );

  const currentViewingStep = useMemo(
    () => AMI_WORKFLOW_STEPS.find((s) => s.step === viewingStageId) || AMI_WORKFLOW_STEPS[0],
    [viewingStageId]
  );

  const currentOfficialStageStatus: OfficialStageStatus =
    stageStatuses[viewingStageId] || 'NOT_STARTED';

  // Handler khusus Admin SPM untuk mengubah status resmi tahapan di timeline
  const handleAdminChangeStageStatus = (step: number, nextStatus: OfficialStageStatus) => {
    if (roleMode !== 'ADMIN_SPM') return;
    setStageStatuses((prev) => ({
      ...prev,
      [step]: nextStatus
    }));
    const targetStep = AMI_WORKFLOW_STEPS.find((s) => s.step === step);
    pushToast(
      'success',
      `Status Tahap #${step} Diperbarui`,
      `${targetStep?.formCode || 'Tahap'} kini berstatus: ${
        nextStatus === 'COMPLETED'
          ? 'Selesai (Terkunci)'
          : nextStatus === 'ACTIVE'
          ? 'Sedang Berjalan'
          : 'Belum Dimulai'
      }.`
    );
  };

  // Cek apakah user saat ini boleh MENGEDIT form pada tahapan yang sedang dilihat
  const canCurrentRoleEditViewingStage = useMemo(() => {
    if (roleMode === 'ADMIN_SPM') return true;
    if (currentViewingStep.actorRole === 'AUTO') return false;
    if (currentViewingStep.actorRole !== roleMode) return false;
    if (currentOfficialStageStatus === 'ACTIVE') return true;
    if (
      roleMode === 'AUDITEE' &&
      (viewingStageId === 1 || viewingStageId === 6) &&
      isSubmissionWindowOpen
    ) {
      return true;
    }
    return false;
  }, [
    roleMode,
    currentViewingStep,
    currentOfficialStageStatus,
    viewingStageId,
    isSubmissionWindowOpen
  ]);

  const allItems = useMemo(() => {
    const items: { group: StandardGroup; standard: Standard; item: StandardItem }[] = [];
    standardGroups.forEach((g) => {
      g.standards.forEach((s) => {
        s.items.forEach((it) => {
          items.push({ group: g, standard: s, item: it });
        });
      });
    });
    return items;
  }, [standardGroups]);

  const activeEntry = useMemo(() => {
    return allItems.find((entry) => entry.item.id === selectedItemId) || allItems[0];
  }, [allItems, selectedItemId]);

  // Real-time KPI Metrics Calculation (Role-Aware Visibility!)
  const kpiSummary = useMemo(() => {
    let totalIndicators = 0;
    let filledCount = 0;
    let unfilledCount = 0;
    let revisionCount = 0;
    let autoApiCount = 0;
    let weightedScoreSum = 0;
    let totalWeight = 0;

    const findings: Record<FindingType, number> = {
      SESUAI: 0,
      OBSERVASI: 0,
      KTS_RINGAN: 0,
      KTS_BERAT: 0
    };

    allItems.forEach(({ item }) => {
      let itemScoreSum = 0;
      item.indicators.forEach((ind) => {
        totalIndicators += 1;
        if (ind.field.is_auto) autoApiCount += 1;
        const rec = ind.scoresByUnit[selectedUnitId];
        if (rec) {
          const effectiveScore =
            roleMode === 'AUDITEE'
              ? computeScoreFromField(ind.field, rec.auditee_submitted_value).score
              : rec.final_score;

          itemScoreSum += effectiveScore;
          findings[rec.finding_type] = (findings[rec.finding_type] || 0) + 1;
          if (rec.revision_requested) revisionCount += 1;

          const status = getIndicatorCompletionStatus(rec, roleMode);
          if (status.isFilled) {
            filledCount += 1;
          } else {
            unfilledCount += 1;
          }
        }
      });
      const itemAvg = item.indicators.length > 0 ? itemScoreSum / item.indicators.length : 0;
      weightedScoreSum += itemAvg * item.weight;
      totalWeight += item.weight;
    });

    const weightedAvg = totalWeight > 0 ? weightedScoreSum / totalWeight : 0;
    const completionPct =
      totalIndicators > 0 ? Math.round((filledCount / totalIndicators) * 100) : 0;

    return {
      totalIndicators,
      filledCount,
      unfilledCount,
      revisionCount,
      completionPct,
      autoApiCount,
      weightedAvg,
      findings
    };
  }, [allItems, selectedUnitId, roleMode]);

  // Jump to next unfilled Standard Item (sekaligus berpindah ke Form terkait & scroll halus)
  const handleJumpToNextUnfilled = () => {
    const getItemActionMeta = (item: StandardItem) => {
      const indStatuses = item.indicators.map((ind) =>
        getIndicatorCompletionStatus(ind.scoresByUnit[selectedUnitId], roleMode)
      );
      const hasKts = item.indicators.some((ind) => {
        const ft = ind.scoresByUnit[selectedUnitId]?.finding_type;
        return ft === 'KTS_RINGAN' || ft === 'KTS_BERAT';
      });
      const rtl = form13RtlData[item.id];
      const isRtlIncomplete =
        hasKts && (!rtl || !rtl.correctiveAction.trim() || !rtl.picName.trim());
      const isBaseIncomplete = indStatuses.some((s) => !s.isFilled);

      return {
        needsAction: isBaseIncomplete || isRtlIncomplete,
        targetStage: isRtlIncomplete
          ? 11
          : isBaseIncomplete
          ? roleMode === 'AUDITOR'
            ? 4
            : roleMode === 'EVALUATOR'
            ? 13
            : 1
          : viewingStageId
      };
    };

    const unfilledEntries = allItems.filter(({ item }) => getItemActionMeta(item).needsAction);

    if (unfilledEntries.length === 0) {
      pushToast(
        'success',
        'Semua Butir & Form Sudah Lengkap!',
        `Seluruh butir standar dan Form 13 (RTL) pada ${selectedUnit.code} telah lengkap terisi.`
      );
      return;
    }

    const currentIdx = unfilledEntries.findIndex((entry) => entry.item.id === selectedItemId);
    const nextEntry = unfilledEntries[(currentIdx + 1) % unfilledEntries.length];
    const meta = getItemActionMeta(nextEntry.item);

    setExpandedStandards((prev) => ({ ...prev, [nextEntry.standard.id]: true }));
    setSelectedItemId(nextEntry.item.id);
    setViewingStageId(meta.targetStage);
    setValidationErrors({});

    setTimeout(() => {
      const el = document.getElementById(`workspace-item-${nextEntry.item.id}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);

    const targetStepObj = AMI_WORKFLOW_STEPS.find((s) => s.step === meta.targetStage);
    pushToast(
      'info',
      `Menuju ${nextEntry.item.code} (${targetStepObj?.formCode || 'Form'})`,
      `Membuka ${targetStepObj?.title || 'formulir terkait'} untuk melengkapi butir "${
        nextEntry.standard.name
      }".`
    );
  };

  // Update Score Record Handler
  const updateIndicatorScore = (
    indicatorId: number,
    updater: (prev: AmiScoreRecord, indicator: Indicator) => AmiScoreRecord
  ) => {
    setStandardGroups((prevGroups) =>
      prevGroups.map((g) => ({
        ...g,
        standards: g.standards.map((s) => ({
          ...s,
          items: s.items.map((it) => ({
            ...it,
            indicators: it.indicators.map((ind) => {
              if (ind.id !== indicatorId) return ind;
              const currentRec = ind.scoresByUnit[selectedUnitId];
              const updatedRec = updater(currentRec, ind);
              return {
                ...ind,
                scoresByUnit: {
                  ...ind.scoresByUnit,
                  [selectedUnitId]: updatedRec
                }
              };
            })
          }))
        }))
      }))
    );
  };

  // Auditor Requests Revision from Auditee
  const handleRequestRevisionFromAuditee = (indicatorId: number) => {
    const rec = activeEntry.item.indicators.find((i) => i.id === indicatorId)?.scoresByUnit[
      selectedUnitId
    ];
    const instruction = (
      revisionDraftByInd[indicatorId] ??
      rec?.revision_instruction ??
      rec?.auditor_notes ??
      ''
    ).trim();

    if (instruction.length < 10) {
      setValidationErrors((prev) => ({
        ...prev,
        [`rev_${indicatorId}`]:
          'Tuliskan catatan kekurangan minimal 10 karakter agar Unit Terperiksa tahu bagian mana yang harus diperbaiki.'
      }));
      pushToast(
        'error',
        'Catatan Kekurangan Belum Diisi',
        'Mohon tulis instruksi perbaikan yang jelas untuk Unit Terperiksa terlebih dahulu.'
      );
      return;
    }

    setValidationErrors((prev) => {
      const copy = { ...prev };
      delete copy[`rev_${indicatorId}`];
      return copy;
    });

    updateIndicatorScore(indicatorId, (prev) => ({
      ...prev,
      revision_requested: true,
      revision_instruction: instruction,
      revision_requested_at: 'Baru saja (Dibuka oleh Auditor)',
      is_auditor_verified: false,
      last_updated: 'Menunggu Perbaikan Auditee'
    }));

    pushToast(
      'warning',
      'Akses Perbaikan Dibuka untuk Auditee',
      `Butir indikator dikembalikan ke ${selectedUnit.code}. Auditee kini dapat melihat catatan kekurangan dan memperbaiki isiannya.`
    );
  };

  // Admin Threshold Update
  const updateThresholdRow = (
    indicatorId: number,
    thresholdId: number,
    key: 'min_value' | 'max_value' | 'score',
    val: number
  ) => {
    setStandardGroups((prevGroups) =>
      prevGroups.map((g) => ({
        ...g,
        standards: g.standards.map((s) => ({
          ...s,
          items: s.items.map((it) => ({
            ...it,
            indicators: it.indicators.map((ind) => {
              if (ind.id !== indicatorId) return ind;
              const updatedThresholds = ind.field.thresholds.map((t) =>
                t.id === thresholdId ? { ...t, [key]: val } : t
              );
              const updatedField = { ...ind.field, thresholds: updatedThresholds };
              const currRec = ind.scoresByUnit[selectedUnitId];
              const computed = computeScoreFromField(updatedField, currRec.auditor_verified_value);
              return {
                ...ind,
                field: updatedField,
                scoresByUnit: {
                  ...ind.scoresByUnit,
                  [selectedUnitId]: {
                    ...currRec,
                    final_score: currRec.is_manual_override ? currRec.final_score : computed.score
                  }
                }
              };
            })
          }))
        }))
      }))
    );
  };

  const toggleIndicatorAutoApi = (indicatorId: number) => {
    setStandardGroups((prevGroups) =>
      prevGroups.map((g) => ({
        ...g,
        standards: g.standards.map((s) => ({
          ...s,
          items: s.items.map((it) => ({
            ...it,
            indicators: it.indicators.map((ind) => {
              if (ind.id !== indicatorId) return ind;
              const nextAuto = !ind.field.is_auto;
              return {
                ...ind,
                field: {
                  ...ind.field,
                  is_auto: nextAuto,
                  api_source_endpoint: nextAuto
                    ? ind.field.api_source_endpoint || '/api/v1/spmi-gateway/sync-metric'
                    : undefined,
                  api_system_name: nextAuto
                    ? ind.field.api_system_name || 'Sistem Terintegrasi ITB'
                    : undefined
                }
              };
            })
          }))
        }))
      }))
    );
    pushToast(
      'info',
      'Sumber Data Diperbarui',
      'Pengaturan tarik data otomatis dari sistem ITB berhasil diubah.'
    );
  };

  // Simulate Axios API Sync
  const handleSyncApiItb = () => {
    setIsSyncingApi(true);
    setTimeout(() => {
      setStandardGroups((prevGroups) =>
        prevGroups.map((g) => ({
          ...g,
          standards: g.standards.map((s) => ({
            ...s,
            items: s.items.map((it) => ({
              ...it,
              indicators: it.indicators.map((ind) => {
                if (!ind.field.is_auto) return ind;
                const rec = ind.scoresByUnit[selectedUnitId];
                let syncedVal = Number(rec.api_synced_value ?? rec.auditee_submitted_value ?? 0);
                if (ind.field.input_type === 'PERCENTAGE') {
                  syncedVal = Math.min(100, Number((syncedVal + 1.5).toFixed(1)));
                } else if (ind.field.input_type === 'NUMBER') {
                  syncedVal = Number((syncedVal + 0.15).toFixed(2));
                }
                const computed = computeScoreFromField(ind.field, syncedVal);
                return {
                  ...ind,
                  scoresByUnit: {
                    ...ind.scoresByUnit,
                    [selectedUnitId]: {
                      ...rec,
                      api_synced_value: syncedVal,
                      auditor_verified_value:
                        roleMode === 'AUDITOR' ? syncedVal : rec.auditor_verified_value,
                      final_score:
                        roleMode === 'AUDITOR' && !rec.is_manual_override
                          ? computed.score
                          : rec.final_score,
                      last_updated: 'Baru saja (Tarik Data Sistem ITB)'
                    }
                  }
                };
              })
            }))
          }))
        }))
      );
      setIsSyncingApi(false);
      pushToast(
        'success',
        'Tarik Data Otomatis Berhasil',
        `Angka terbaru dari SIX Akademik & LPPM untuk ${selectedUnit.code} telah diperbarui.`
      );
    }, 850);
  };

  // Validate & Save Handler
  const handleValidateAndSave = (isDraft: boolean) => {
    const errors: Record<string, string> = {};

    if (!isDraft && activeEntry) {
      activeEntry.item.indicators.forEach((ind) => {
        const rec = ind.scoresByUnit[selectedUnitId];

        if (roleMode === 'AUDITEE') {
          const canEditThis = isSubmissionWindowOpen || rec.revision_requested;
          if (!canEditThis) {
            errors[`lock_${ind.id}`] = 'Batas waktu pengisian sudah ditutup.';
            return;
          }

          const val = rec.auditee_submitted_value;
          if (val === '' || val === null || val === undefined) {
            errors[`val_${ind.id}`] = 'Angka capaian wajib diisi sebelum mengirim isian.';
          } else if (ind.field.input_type === 'PERCENTAGE' && (Number(val) < 0 || Number(val) > 100)) {
            errors[`val_${ind.id}`] = 'Nilai persentase harus berada di antara 0% sampai 100%.';
          } else if (ind.field.input_type === 'NUMBER' && Number(val) < 0) {
            errors[`val_${ind.id}`] = 'Nilai tidak boleh kurang dari 0.';
          }

          if (rec.evidences.length === 0) {
            errors[`ev_${ind.id}`] = 'Minimal 1 dokumen bukti dukung wajib dilampirkan.';
          }
        }

        if (roleMode === 'AUDITOR') {
          const val = rec.auditor_verified_value;
          if (val === '' || val === null || val === undefined) {
            errors[`ver_${ind.id}`] = 'Angka hasil pemeriksaan auditor wajib diisi.';
          } else if (ind.field.input_type === 'PERCENTAGE' && (Number(val) < 0 || Number(val) > 100)) {
            errors[`ver_${ind.id}`] = 'Persentase pemeriksaan harus 0% sampai 100%.';
          }

          if (
            rec.finding_type !== 'SESUAI' &&
            (!rec.auditor_notes || rec.auditor_notes.trim().length < 15)
          ) {
            errors[`notes_${ind.id}`] = `Catatan pemeriksaan wajib diisi minimal 15 karakter untuk hasil ${rec.finding_type.replace('_', ' ')}.`;
          }
        }
      });
    }

    setValidationErrors(errors);

    if (Object.keys(errors).length > 0) {
      pushToast(
        'error',
        'Isian Belum Lengkap / Perlu Diperbaiki',
        `Terdapat ${Object.keys(errors).length} kolom yang belum memenuhi syarat pengisian.`
      );
      return;
    }

    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      if (isDraft) {
        pushToast(
          'info',
          'Draf Sementara Tersimpan',
          `Perubahan pada butir ${activeEntry.item.code} berhasil disimpan sebagai draf.`
        );
      } else {
        activeEntry.item.indicators.forEach((ind) => {
          updateIndicatorScore(ind.id, (prev) => ({
            ...prev,
            is_auditee_submitted: roleMode === 'AUDITEE' ? true : prev.is_auditee_submitted,
            revision_requested: roleMode === 'AUDITEE' ? false : prev.revision_requested,
            is_auditor_verified: roleMode === 'AUDITOR' ? true : prev.is_auditor_verified,
            is_evaluator_approved: roleMode === 'EVALUATOR' ? true : prev.is_evaluator_approved,
            evaluator_decision:
              roleMode === 'EVALUATOR' && prev.evaluator_decision === 'BELUM_DIEVALUASI'
                ? 'DISETUJUI'
                : prev.evaluator_decision,
            last_updated: 'Baru saja (Tersimpan)'
          }));
        });

        const msg =
          roleMode === 'AUDITEE'
            ? isSubmissionWindowOpen
              ? `Isian butir ${activeEntry.item.code} berhasil dikirim. Anda masih dapat mengeditnya kembali sebelum batas waktu pengisian berakhir.`
              : `Hasil perbaikan pada butir ${activeEntry.item.code} telah dikirim kembali ke Tim Auditor.`
            : roleMode === 'AUDITOR'
            ? `Hasil pemeriksaan & skor mutu (1,00–4,00) pada butir ${activeEntry.item.code} berhasil disahkan.`
            : roleMode === 'EVALUATOR'
            ? `Verifikasi akhir Evaluator untuk butir ${activeEntry.item.code} berhasil disimpan.`
            : `Panduan rentang skor & pengaturan standar ${activeEntry.item.code} telah diperbarui.`;

        pushToast('success', 'Berhasil Disimpan', msg);
      }
    }, 500);
  };

  // Add & Remove Evidence
  const handleAddEvidence = (indicatorId: number) => {
    const title = (newEvidenceTitle[indicatorId] || '').trim();
    const url = (newEvidenceUrl[indicatorId] || '').trim();
    if (!title) {
      pushToast(
        'warning',
        'Nama Dokumen Kosong',
        'Tuliskan judul dokumen bukti dukung terlebih dahulu.'
      );
      return;
    }

    const newDoc: EvidenceDoc = {
      id: `EV-${Date.now().toString().slice(-4)}`,
      title,
      url:
        url ||
        `https://spmi.itb.ac.id/vault/${selectedUnit.code.toLowerCase()}/${title
          .toLowerCase()
          .replace(/\s+/g, '-')}.pdf`,
      doc_type: url.includes('six.itb') ? 'LINK_SIX' : 'PDF',
      uploaded_at: 'Baru saja'
    };

    updateIndicatorScore(indicatorId, (prev) => ({
      ...prev,
      evidences: [...prev.evidences, newDoc]
    }));

    setNewEvidenceTitle((prev) => ({ ...prev, [indicatorId]: '' }));
    setNewEvidenceUrl((prev) => ({ ...prev, [indicatorId]: '' }));
    setValidationErrors((prev) => {
      const copy = { ...prev };
      delete copy[`ev_${indicatorId}`];
      return copy;
    });
    pushToast('success', 'Bukti Dukung Ditambahkan', `"${title}" berhasil dilampirkan.`);
  };

  const handleRemoveEvidence = (indicatorId: number, evId: string) => {
    updateIndicatorScore(indicatorId, (prev) => ({
      ...prev,
      evidences: prev.evidences.filter((e) => e.id !== evId)
    }));
    pushToast('info', 'Lampiran Dihapus', 'Dokumen bukti dukung telah dihapus dari daftar.');
  };

  // Technical JSONB Preview
  const generatedJsonbPreview = useMemo(() => {
    if (!activeEntry) return '{}';
    const payloadObj = {
      cycle_id: selectedCycle.id,
      submission_window_open: isSubmissionWindowOpen,
      unit_code: selectedUnit.code,
      standard_item: activeEntry.item.code,
      indicators: activeEntry.item.indicators.map((ind) => {
        const rec = ind.scoresByUnit[selectedUnitId];
        return {
          indicator_code: ind.code,
          auditee_data: {
            value: rec.auditee_submitted_value,
            narrative: rec.auditee_narrative,
            evidences: rec.evidences,
            revision_requested: rec.revision_requested
          },
          auditor_data: {
            verified_value: rec.auditor_verified_value,
            final_score: rec.final_score,
            finding_type: rec.finding_type,
            auditor_notes: rec.auditor_notes
          },
          evaluator_data: {
            decision: rec.evaluator_decision,
            notes: rec.evaluator_notes
          }
        };
      })
    };
    return JSON.stringify(payloadObj, null, 2);
  }, [activeEntry, selectedCycle, isSubmissionWindowOpen, selectedUnit, selectedUnitId]);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 font-sans flex flex-col">
      {/* ===================================================================== */}
      {/* NOTIFIKASI TOAST (Pojok Kanan Atas)                                   */}
      {/* ===================================================================== */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl shadow-lg border bg-white transition-all duration-300 ${
              t.type === 'success'
                ? 'border-l-4 border-l-emerald-600 border-slate-200'
                : t.type === 'error'
                ? 'border-l-4 border-l-rose-600 border-slate-200'
                : t.type === 'warning'
                ? 'border-l-4 border-l-amber-500 border-slate-200'
                : 'border-l-4 border-l-[#005AAB] border-slate-200'
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {t.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
              {t.type === 'error' && <AlertCircle className="w-5 h-5 text-rose-600" />}
              {t.type === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-500" />}
              {t.type === 'info' && <Info className="w-5 h-5 text-[#005AAB]" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-slate-900">{t.title}</p>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{t.message}</p>
            </div>
            <button
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* ===================================================================== */}
      {/* 1. HEADER INSTITUSIONAL & SWITCHER 4 PERAN PENGGUNA                   */}
      {/* ===================================================================== */}
      <header className="bg-gradient-to-r from-[#002B5B] via-[#004488] to-[#005AAB] text-white shadow-md">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3.5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3.5">
          {/* Brand & Title */}
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-white/15 backdrop-blur-sm border border-white/25 flex items-center justify-center shrink-0 shadow-inner">
              <ShieldCheck className="w-6 h-6 text-sky-200" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold tracking-wider uppercase px-2 py-0.5 rounded bg-sky-400/20 text-sky-100 border border-sky-300/30">
                  Satuan Penjaminan Mutu • ITB
                </span>
                <button
                  type="button"
                  onClick={() => setShowGlossaryModal(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-400/20 hover:bg-amber-400/30 text-amber-100 border border-amber-300/40 transition-colors cursor-pointer"
                >
                  <BookOpen className="w-3 h-3" />
                  <span>Panduan Istilah & Kategori Hasil Audit</span>
                </button>
              </div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-white mt-0.5">
                Pengukuran Standar Mutu & Audit Mutu Internal (AMI) ITB
              </h1>
            </div>
          </div>

          {/* 4 Strict Role Switcher Tabs + Technical Inspector */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="bg-[#001F42]/80 p-1 rounded-xl border border-white/15 flex flex-wrap items-center gap-1">
              <button
                onClick={() => {
                  setRoleMode('AUDITEE');
                  setViewingStageId(11);
                  setValidationErrors({});
                  setCompletionFilter('ALL');
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  roleMode === 'AUDITEE'
                    ? 'bg-white text-[#004488] shadow-sm'
                    : 'text-sky-100 hover:bg-white/10'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>1. Auditee</span>
              </button>

              <button
                onClick={() => {
                  setRoleMode('AUDITOR');
                  setViewingStageId(4);
                  setValidationErrors({});
                  setCompletionFilter('ALL');
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  roleMode === 'AUDITOR'
                    ? 'bg-white text-[#004488] shadow-sm'
                    : 'text-sky-100 hover:bg-white/10'
                }`}
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>2. Tim Auditor</span>
              </button>

              <button
                onClick={() => {
                  setRoleMode('EVALUATOR');
                  setViewingStageId(13);
                  setValidationErrors({});
                  setCompletionFilter('ALL');
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  roleMode === 'EVALUATOR'
                    ? 'bg-white text-[#004488] shadow-sm'
                    : 'text-sky-100 hover:bg-white/10'
                }`}
              >
                <UserCog className="w-3.5 h-3.5" />
                <span>3. Evaluator</span>
              </button>

              <button
                onClick={() => {
                  setRoleMode('ADMIN_SPM');
                  setValidationErrors({});
                  setCompletionFilter('ALL');
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  roleMode === 'ADMIN_SPM'
                    ? 'bg-white text-[#004488] shadow-sm'
                    : 'text-sky-100 hover:bg-white/10'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>4. Admin SPM</span>
              </button>
            </div>

            {roleMode === 'ADMIN_SPM' && (
              <button
                onClick={() => setShowDevModal(true)}
                title="Lihat Struktur Data Sistem (Teknis)"
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-white/10 hover:bg-white/20 text-sky-100 border border-white/20 transition-colors cursor-pointer"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>Data Teknis</span>
              </button>
            )}
          </div>
        </div>

        {/* Context Bar (Siklus, Unit Terperiksa, & Status Batas Waktu Pengisian) */}
        <div className="bg-[#001F42]/65 border-t border-white/10">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
            {/* Cycle Selector */}
            <div className="lg:col-span-4 flex items-center gap-2">
              <div className="flex items-center gap-1.5 text-sky-200 text-xs font-medium shrink-0">
                <Calendar className="w-4 h-4 text-sky-300" />
                <span>Periode:</span>
              </div>
              <div className="relative flex-1">
                <select
                  value={selectedCycleId}
                  onChange={(e) => setSelectedCycleId(Number(e.target.value))}
                  className="w-full appearance-none bg-white/95 text-slate-800 text-xs font-semibold rounded-lg pl-3 pr-8 py-1.5 border border-sky-300/40 focus:outline-none focus:ring-2 focus:ring-sky-400 cursor-pointer"
                >
                  {CYCLES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Unit Selector */}
            <div className="lg:col-span-4 flex items-center gap-2">
              <div className="flex items-center gap-1.5 text-sky-200 text-xs font-medium shrink-0">
                <Building2 className="w-4 h-4 text-sky-300" />
                <span>Auditee:</span>
              </div>
              <div className="relative flex-1">
                <select
                  value={selectedUnitId}
                  onChange={(e) => {
                    setSelectedUnitId(e.target.value);
                    setValidationErrors({});
                  }}
                  className="w-full appearance-none bg-white/95 text-slate-800 text-xs font-semibold rounded-lg pl-3 pr-8 py-1.5 border border-sky-300/40 focus:outline-none focus:ring-2 focus:ring-sky-400 cursor-pointer"
                >
                  {UNITS.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.code}: {u.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Deadline Status & Simulation Toggle */}
            <div className="lg:col-span-4 flex flex-wrap items-center justify-start lg:justify-end gap-2">
              <div
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                  isSubmissionWindowOpen
                    ? 'bg-emerald-500/20 text-emerald-100 border-emerald-400/40'
                    : 'bg-rose-500/25 text-rose-100 border-rose-400/40'
                }`}
              >
                {isSubmissionWindowOpen ? (
                  <>
                    <Unlock className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Batas Waktu: MASIH DIBUKA (s.d. 30 Nov)</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 text-rose-300" />
                    <span>Batas Waktu: SUDAH DITUTUP</span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  const next = !isSubmissionWindowOpen;
                  setIsSubmissionWindowOpen(next);
                  pushToast(
                    next ? 'info' : 'warning',
                    next
                      ? 'Simulasi: Masa Pengisian Dibuka'
                      : 'Simulasi: Masa Pengisian Ditutup',
                    next
                      ? 'Unit Terperiksa dapat mengisi dan mengubah kembali isiannya sebelum batas waktu berakhir.'
                      : 'Isian Unit Terperiksa terkunci otomatis, kecuali butir yang dibuka akses revisinya oleh Auditor.'
                  );
                }}
                title="Tombol simulasi untuk demo rapat: uji perilaku saat batas waktu dibuka vs ditutup"
                className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white border border-white/25 transition-colors cursor-pointer"
              >
                {isSubmissionWindowOpen ? 'Simulasi Tutup Waktu' : 'Simulasi Buka Waktu'}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* 1.5 TIMELINE ALUR PENGERJAAN AMI (15 TAHAP spmi.itb.ac.id)            */}
      {/* Status Selesai/Aktif HANYA dikontrol Admin SPM. Klik = Ganti Form!    */}
      {/* ===================================================================== */}
      <section className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 pt-5">
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm p-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#005AAB]">
                <Clock className="w-4 h-4" />
                <span>Tahapan Alur Pengerjaan Audit Mutu (spmi.itb.ac.id)</span>
              </span>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#005AAB] text-white">
                Form Dibuka Saat Ini: Tahap #{viewingStageId} — {currentViewingStep.title}
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap text-xs">
              {/* Legenda Status Resmi vs Form yang Sedang Dilihat */}
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-semibold">
                <CheckCircle2 className="w-3 h-3" /> Selesai (Admin)
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-200 font-semibold">
                <Clock className="w-3 h-3" /> Sedang Berjalan
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 font-semibold">
                <Lock className="w-3 h-3" />
                {roleMode === 'ADMIN_SPM'
                  ? 'Mode Admin: Anda dapat mengubah status tahapan'
                  : 'Status tahapan dikunci & diatur Admin SPM'}
              </span>
            </div>
          </div>

          {/* Horizontal Scrollable 15-Stage Stepper */}
          <div className="mt-3 overflow-x-auto pb-1.5">
            <div className="flex items-stretch gap-2 min-w-max">
              {AMI_WORKFLOW_STEPS.map((st, idx) => {
                const officialStatus = stageStatuses[st.step] || 'NOT_STARTED';
                const isOfficialCompleted = officialStatus === 'COMPLETED';
                const isOfficialActive = officialStatus === 'ACTIVE';
                const isViewingThisForm = st.step === viewingStageId;

                // Aturan visibilitas ketat:
                // - Auditee hanya bisa membuka Form milik Unit Terperiksa & Form 12 (Rekap)
                // - Auditor bisa membuka Form milik Auditor, Form 1 (baca), dan Form 12
                // - Evaluator bisa membuka Form milik Evaluator, Form 1/9/10 (baca), dan Form 12
                // - Admin SPM bisa membuka semua
                const canOpenForm =
                  roleMode === 'ADMIN_SPM' ||
                  st.actorRole === 'AUTO' ||
                  st.actorRole === roleMode ||
                  (roleMode === 'AUDITOR' && st.actorRole === 'AUDITEE') ||
                  (roleMode === 'EVALUATOR' &&
                    (st.actorRole === 'AUDITEE' || st.actorRole === 'AUDITOR'));

                return (
                  <React.Fragment key={st.step}>
                    <div
                      className={`group relative flex flex-col justify-between w-48 p-2.5 rounded-xl border transition-all ${
                        !canOpenForm
                          ? 'bg-slate-100/90 border-slate-200 opacity-55'
                          : isViewingThisForm
                          ? 'bg-sky-50 border-[#005AAB] ring-2 ring-[#005AAB]/35 shadow-sm'
                          : isOfficialCompleted
                          ? 'bg-emerald-50/45 border-emerald-200/90 hover:bg-emerald-50/80'
                          : isOfficialActive
                          ? 'bg-amber-50/40 border-amber-300 hover:bg-amber-50/70'
                          : 'bg-white border-slate-200/90 hover:bg-slate-50'
                      }`}
                    >
                      <button
                        type="button"
                        disabled={!canOpenForm}
                        onClick={() => {
                          if (!canOpenForm) return;
                          // PENTING: Hanya mengganti tampilan Form (viewingStageId), TIDAK mengubah status selesai!
                          setViewingStageId(st.step);
                          setValidationErrors({});
                          pushToast(
                            'info',
                            `Membuka Tampilan ${st.title}`,
                            `Menampilkan lembar kerja ${st.formCode} (${st.note}). Status resmi tahapan tetap mengikuti pengaturan Admin SPM.`
                          );
                        }}
                        className={`text-left w-full flex-1 flex flex-col justify-between ${
                          canOpenForm ? 'cursor-pointer' : 'cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          {/* Ikon Status Resmi (Hanya Admin SPM yang bisa mengubah) */}
                          <span
                            title={
                              isOfficialCompleted
                                ? 'Status Resmi: Selesai (Ditetapkan Admin SPM)'
                                : isOfficialActive
                                ? 'Status Resmi: Sedang Berjalan'
                                : 'Status Resmi: Belum Dimulai'
                            }
                            className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-extrabold ${
                              !canOpenForm
                                ? 'bg-slate-300 text-slate-600'
                                : isOfficialCompleted
                                ? 'bg-emerald-600 text-white'
                                : isOfficialActive
                                ? 'bg-amber-500 text-white'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {!canOpenForm ? (
                              <Lock className="w-2.5 h-2.5" />
                            ) : isOfficialCompleted ? (
                              <Check className="w-3 h-3" />
                            ) : (
                              st.step
                            )}
                          </span>

                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              st.actorRole === 'AUDITEE'
                                ? 'bg-blue-100/80 text-blue-800'
                                : st.actorRole === 'AUDITOR'
                                ? 'bg-indigo-100/80 text-indigo-800'
                                : st.actorRole === 'EVALUATOR'
                                ? 'bg-purple-100/80 text-purple-800'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {st.actor}
                          </span>
                        </div>

                        <p
                          className={`text-xs font-bold mt-2 leading-snug line-clamp-2 ${
                            !canOpenForm
                              ? 'text-slate-500'
                              : isViewingThisForm
                              ? 'text-[#004488]'
                              : 'text-slate-800'
                          }`}
                        >
                          {st.title}
                        </p>

                        <div className="mt-1.5 flex items-center justify-between gap-1">
                          <span className="text-[10px] text-slate-500 truncate">
                            {!canOpenForm ? 'Khusus peran lain' : st.note}
                          </span>
                          {isViewingThisForm && (
                            <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-[#005AAB] text-white shrink-0">
                              Dibuka
                            </span>
                          )}
                        </div>
                      </button>

                      {/* Kontrol Pengubah Status Resmi — HANYA MUNCUL UNTUK ADMIN SPM */}
                      {roleMode === 'ADMIN_SPM' && (
                        <div className="mt-2 pt-1.5 border-t border-slate-200/80 flex items-center justify-between gap-1">
                          <span className="text-[9px] font-bold text-slate-500">Status:</span>
                          <select
                            value={officialStatus}
                            onChange={(e) =>
                              handleAdminChangeStageStatus(
                                st.step,
                                e.target.value as OfficialStageStatus
                              )
                            }
                            className="text-[10px] font-bold bg-white border border-slate-300 rounded px-1.5 py-0.5 text-slate-800 cursor-pointer focus:outline-none focus:border-[#005AAB]"
                          >
                            <option value="NOT_STARTED">Belum Mulai</option>
                            <option value="ACTIVE">Sedang Berjalan</option>
                            <option value="COMPLETED">Selesai ✓</option>
                          </select>
                        </div>
                      )}
                    </div>

                    {idx < AMI_WORKFLOW_STEPS.length - 1 && (
                      <div className="flex items-center text-slate-300 shrink-0">
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 2. SUMMARY KPI CARDS (Role-Specific Visibility!)                      */}
      {/* ===================================================================== */}
      <section className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 pt-4">
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            roleMode === 'AUDITEE' ? 'lg:grid-cols-3' : 'lg:grid-cols-4'
          } gap-4`}
        >
          {/* Card 1: Kelengkapan Pengisian (Sudah Diisi vs Belum Diisi) */}
          <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-sm flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Progres Pengisian Anda
                </p>
                <div className="flex items-baseline gap-2 mt-1">
                  <h3 className="text-2xl font-extrabold text-emerald-600">
                    {kpiSummary.filledCount}
                  </h3>
                  <span className="text-xs font-semibold text-slate-500">
                    / {kpiSummary.totalIndicators} Sudah Diisi ({kpiSummary.completionPct}%)
                  </span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-100">
                <ListChecks className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1 font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                <AlertTriangle className="w-3 h-3 text-amber-600" />
                {kpiSummary.unfilledCount} Belum Selesai
              </span>
              <button
                type="button"
                onClick={handleJumpToNextUnfilled}
                className="font-bold text-[#005AAB] hover:underline cursor-pointer"
              >
                Lompat ke yang Kosong →
              </button>
            </div>
          </div>

          {/* Card 2: Skor Rata-rata Terbobot */}
          <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-sm flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  {roleMode === 'AUDITEE'
                    ? 'Estimasi Skor Capaian Mandiri'
                    : 'Indeks Skor Hasil Audit (Terbobot)'}
                </p>
                <div className="flex items-baseline gap-2 mt-1">
                  <h3 className="text-2xl font-extrabold text-[#005AAB]">
                    {kpiSummary.weightedAvg.toFixed(2)}
                  </h3>
                  <span className="text-xs font-semibold text-slate-400">/ 4.00</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center border border-indigo-100">
                <Award className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">Kategori Mutu:</span>
              <span
                className={`font-bold px-2 py-0.5 rounded-full ${
                  kpiSummary.weightedAvg >= 3.5
                    ? 'bg-emerald-50 text-emerald-700'
                    : kpiSummary.weightedAvg >= 2.75
                    ? 'bg-sky-50 text-sky-700'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                {kpiSummary.weightedAvg >= 3.5
                  ? 'Sangat Baik'
                  : kpiSummary.weightedAvg >= 2.75
                  ? 'Baik (Memenuhi Standar)'
                  : 'Perlu Peningkatan'}
              </span>
            </div>
          </div>

          {/* Card 3: Integrasi Data Sistem ITB */}
          <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-sm flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Data Otomatis Sistem ITB
                </p>
                <h3 className="text-2xl font-extrabold text-slate-900 mt-1">
                  {kpiSummary.autoApiCount}{' '}
                  <span className="text-sm font-medium text-slate-500">
                    / {kpiSummary.totalIndicators} Indikator
                  </span>
                </h3>
              </div>
              <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-100">
                <Server className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500 truncate">SIX Akademik • LPPM</span>
              <button
                onClick={handleSyncApiItb}
                disabled={isSyncingApi}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#005AAB] hover:bg-[#004488] text-white transition-colors disabled:opacity-60 cursor-pointer shrink-0"
              >
                <RefreshCw className={`w-3 h-3 ${isSyncingApi ? 'animate-spin' : ''}`} />
                <span>{isSyncingApi ? 'Menarik...' : 'Tarik Data Terbaru'}</span>
              </button>
            </div>
          </div>

          {/* Card 4: Rekap Hasil Pemeriksaan (HIDDEN FOR AUDITEE!) */}
          {roleMode !== 'AUDITEE' && (
            <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-sm flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div className="w-full">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Rekap Hasil Pemeriksaan
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowGlossaryModal(true)}
                      className="text-[11px] font-semibold text-[#005AAB] hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      <HelpCircle className="w-3 h-3" />
                      <span>Arti Istilah</span>
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-2">
                    <div className="text-center">
                      <span className="text-lg font-extrabold text-emerald-600">
                        {kpiSummary.findings.SESUAI}
                      </span>
                      <p className="text-[10px] font-semibold text-slate-500">Sesuai</p>
                    </div>
                    <div className="h-6 w-px bg-slate-200" />
                    <div className="text-center">
                      <span className="text-lg font-extrabold text-sky-600">
                        {kpiSummary.findings.OBSERVASI}
                      </span>
                      <p className="text-[10px] font-semibold text-slate-500">OB (Saran)</p>
                    </div>
                    <div className="h-6 w-px bg-slate-200" />
                    <div className="text-center">
                      <span className="text-lg font-extrabold text-amber-600">
                        {kpiSummary.findings.KTS_RINGAN}
                      </span>
                      <p className="text-[10px] font-semibold text-slate-500">KTS Ringan</p>
                    </div>
                    <div className="h-6 w-px bg-slate-200" />
                    <div className="text-center">
                      <span className="text-lg font-extrabold text-rose-600">
                        {kpiSummary.findings.KTS_BERAT}
                      </span>
                      <p className="text-[10px] font-semibold text-slate-500">KTS Berat</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">Wajib Rencana Perbaikan:</span>
                <span className="font-bold text-rose-600">
                  {kpiSummary.findings.KTS_RINGAN + kpiSummary.findings.KTS_BERAT} Butir KTS
                </span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 3. SPLIT-VIEW WORKSPACE (Panel Kiri Daftar Butir + Panel Kanan Form)  */}
      {/* ===================================================================== */}
      <main className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ------------------------------------------------------------------- */}
        {/* LEFT PANEL: NAVIGASI STANDAR & FILTER STATUS PENGISIAN              */}
        {/* ------------------------------------------------------------------- */}
        <aside className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden lg:sticky lg:top-4">
          <div className="p-4 bg-slate-50 border-b border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-[#005AAB]" />
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                  Daftar Standar & Butir Mutu
                </h2>
              </div>
              <button
                type="button"
                onClick={handleJumpToNextUnfilled}
                className="text-[11px] font-bold text-[#005AAB] hover:underline cursor-pointer"
              >
                Lompat Kosong →
              </button>
            </div>

            {/* Search Input */}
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

            {/* Filter Pills: Semua / Sudah Diisi / Belum Diisi / Revisi */}
            <div className="grid grid-cols-4 gap-1 bg-slate-200/70 p-1 rounded-lg text-[11px] font-bold">
              {(
                [
                  { id: 'ALL', label: 'Semua' },
                  { id: 'FILLED', label: 'Sudah' },
                  { id: 'UNFILLED', label: 'Belum' },
                  { id: 'REVISION', label: 'Revisi' }
                ] as { id: CompletionFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCompletionFilter(tab.id)}
                  className={`py-1 rounded-md transition-colors cursor-pointer ${
                    completionFilter === tab.id
                      ? 'bg-white text-[#005AAB] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[68vh] overflow-y-auto">
            {standardGroups.map((group) => (
              <div key={group.id} className="p-3 space-y-2">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-1">
                  {group.name}
                </p>

                {group.standards.map((std) => {
                  const isExpanded = expandedStandards[std.id] ?? true;
                  const filteredItems = std.items.filter((it) => {
                    const matchesSearch =
                      searchQuery.trim() === '' ||
                      it.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      it.statement.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      it.indicators.some((ind) =>
                        ind.title.toLowerCase().includes(searchQuery.toLowerCase())
                      );

                    if (!matchesSearch) return false;

                    const statuses = it.indicators.map((ind) =>
                      getIndicatorCompletionStatus(ind.scoresByUnit[selectedUnitId], roleMode)
                    );
                    const allFilled = statuses.every((s) => s.isFilled);
                    const hasRevision = statuses.some((s) => s.needsRevision);

                    if (completionFilter === 'FILLED') return allFilled;
                    if (completionFilter === 'UNFILLED') return !allFilled;
                    if (completionFilter === 'REVISION') return hasRevision;
                    return true;
                  });

                  if (filteredItems.length === 0) return null;

                  return (
                    <div
                      key={std.id}
                      className="rounded-xl border border-slate-200/80 overflow-hidden bg-white"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedStandards((prev) => ({ ...prev, [std.id]: !isExpanded }))
                        }
                        className="w-full px-3 py-2.5 bg-slate-50/90 hover:bg-slate-100/80 flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <div>
                          <span className="text-[10px] font-extrabold text-[#005AAB]">
                            {std.code}
                          </span>
                          <p className="text-xs font-bold text-slate-800">{std.name}</p>
                        </div>
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                      </button>

                      {isExpanded && (
                        <div className="divide-y divide-slate-100">
                          {filteredItems.map((it) => {
                            const isSelected = it.id === selectedItemId;
                            const statuses = it.indicators.map((ind) =>
                              getIndicatorCompletionStatus(
                                ind.scoresByUnit[selectedUnitId],
                                roleMode
                              )
                            );
                            const hasKts = it.indicators.some((ind) => {
                              const ft = ind.scoresByUnit[selectedUnitId]?.finding_type;
                              return ft === 'KTS_RINGAN' || ft === 'KTS_BERAT';
                            });
                            const rtlEntry = form13RtlData[it.id];
                            const isRtlIncomplete =
                              hasKts &&
                              (!rtlEntry ||
                                !rtlEntry.correctiveAction.trim() ||
                                !rtlEntry.picName.trim());

                            const allFilled =
                              statuses.every((s) => s.isFilled) && !isRtlIncomplete;
                            const hasRevision = statuses.some((s) => s.needsRevision);

                            // Tentukan Form yang relevan saat butir ini diklik
                            const associatedStageId = isRtlIncomplete
                              ? 11
                              : !statuses.every((s) => s.isFilled)
                              ? roleMode === 'AUDITOR'
                                ? 4
                                : roleMode === 'EVALUATOR'
                                ? 13
                                : 1
                              : hasKts
                              ? 11
                              : 1;
                            const associatedFormLabel =
                              associatedStageId === 11
                                ? 'Form 13 (RTL)'
                                : associatedStageId === 4
                                ? 'Form 9 (Audit)'
                                : associatedStageId === 13
                                ? 'Form 2B'
                                : 'Form 1 (Evaluasi Diri)';

                            return (
                              <button
                                key={it.id}
                                type="button"
                                onClick={() => {
                                  setSelectedItemId(it.id);
                                  setViewingStageId(associatedStageId);
                                  setValidationErrors({});
                                  setTimeout(() => {
                                    const el = document.getElementById(
                                      `workspace-item-${it.id}`
                                    );
                                    if (el) {
                                      el.scrollIntoView({
                                        behavior: 'smooth',
                                        block: 'center'
                                      });
                                    }
                                  }, 100);
                                }}
                                className={`w-full p-3 text-left transition-all border-l-4 cursor-pointer ${
                                  isSelected
                                    ? 'bg-sky-50/90 border-l-[#005AAB]'
                                    : hasRevision || isRtlIncomplete
                                    ? 'bg-rose-50/30 border-l-rose-500 hover:bg-rose-50/60'
                                    : allFilled
                                    ? 'bg-white border-l-emerald-500 hover:bg-slate-50'
                                    : 'bg-amber-50/30 border-l-amber-500 hover:bg-amber-50/60'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-xs font-extrabold text-slate-900">
                                      {it.code}
                                    </span>
                                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-[#005AAB] border border-slate-200">
                                      {associatedFormLabel}
                                    </span>
                                  </div>

                                  {isRtlIncomplete ? (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                                      <AlertTriangle className="w-2.5 h-2.5" />
                                      RTL Belum Diisi
                                    </span>
                                  ) : hasRevision ? (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                                      <RotateCcw className="w-2.5 h-2.5" />
                                      Perlu Revisi
                                    </span>
                                  ) : allFilled ? (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                      <CheckCircle2 className="w-2.5 h-2.5" />
                                      Sudah Diisi
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                                      <AlertTriangle className="w-2.5 h-2.5" />
                                      Belum Diisi
                                    </span>
                                  )}
                                </div>

                                <p className="text-[11px] text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                                  {it.statement}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </aside>

        {/* ------------------------------------------------------------------- */}
        {/* RIGHT PANEL: MEASUREMENT & STAGE-SPECIFIC FORM WORKSPACE            */}
        {/* ------------------------------------------------------------------- */}
        <section className="lg:col-span-8 space-y-4">
          {/* ================================================================= */}
          {/* BANNER IDENTITAS FORM AKTIF (BERBEDA UNTUK SETIAP 15 TAHAPAN!)    */}
          {/* ================================================================= */}
          <div className="bg-white rounded-xl border-2 border-[#005AAB]/30 shadow-sm p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-black px-2.5 py-1 rounded-md bg-[#005AAB] text-white">
                    TAHAP #{viewingStageId} • {currentViewingStep.formCode}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                      currentOfficialStageStatus === 'COMPLETED'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : currentOfficialStageStatus === 'ACTIVE'
                        ? 'bg-amber-50 text-amber-900 border-amber-300'
                        : 'bg-slate-100 text-slate-700 border-slate-300'
                    }`}
                  >
                    {currentOfficialStageStatus === 'COMPLETED'
                      ? 'Status Resmi: Selesai / Terkunci (Admin SPM)'
                      : currentOfficialStageStatus === 'ACTIVE'
                      ? 'Status Resmi: Sedang Berjalan (Aktif)'
                      : 'Status Resmi: Belum Dimulai'}
                  </span>
                </div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  {currentViewingStep.title}
                </h2>
              </div>

              {/* Indikator Mode Baca vs Mode Edit pada Form ini */}
              <div className="shrink-0">
                {canCurrentRoleEditViewingStage ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-300">
                    <Unlock className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Mode Pengisian Aktif (Dapat Diedit)</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 border border-slate-300">
                    <Lock className="w-3.5 h-3.5 text-slate-500" />
                    <span>Mode Pratinjau / Hanya Baca</span>
                  </span>
                )}
              </div>
            </div>

            <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">
              {viewingStageId === 1 &&
                'Lembar Evaluasi Diri Auditee (Form 1): Auditee mengisi angka capaian per indikator, menarik data otomatis dari SIX/LPPM, dan melampirkan dokumen bukti dukung.'}
              {viewingStageId === 2 &&
                'Lembar Telaah Dokumen Auditor (Form 6): Tim Auditor memeriksa kelengkapan dokumen Form 1 sebelum kunjungan lapangan dan menyusun daftar pertanyaan klarifikasi.'}
              {viewingStageId === 3 &&
                'Lembar Daftar Pertanyaan & Agenda Audit Lapangan (Form 7): Tim Auditor menyusun jadwal sesi kunjungan lapangan, lokasi verifikasi fisik, serta narasumber Auditee.'}
              {viewingStageId === 4 &&
                'Lembar Penilaian Pemeriksaan Dokumen / Desk Evaluation (Form 9 Auditor): Tim Auditor membandingkan klaim unit dengan data sistem ITB, menetapkan skor 1,00–4,00, dan mencatat temuan awal.'}
              {viewingStageId === 5 &&
                'Lembar Rekonsiliasi Form 9 (Auditor): Ringkasan selisih angka klaim awal Auditee vs hasil verifikasi Auditor sebelum dibawa ke forum rekonsiliasi.'}
              {viewingStageId === 6 &&
                'Lembar Tanggapan & Perbaikan Auditee (Form 9 Auditee): Auditee menanggapi catatan pemeriksaan awal Auditor dan mengunggah dokumen bukti tambahan.'}
              {viewingStageId === 7 &&
                'Lembar Berita Acara Audit Lapangan / AL (Form 10 Auditor): Penetapan temuan lapangan (Sesuai, OB, KTS Ringan, KTS Berat) beserta akar penyebab masalah.'}
              {viewingStageId === 8 &&
                'Lembar Tanggapan Auditee atas Berita Acara AL (Form 10 Tanggapan): Auditee memberikan persetujuan atau tanggapan resmi atas temuan kunjungan lapangan.'}
              {viewingStageId === 9 &&
                'Lembar Keputusan Akhir Temuan Audit Lapangan (Form 10 Keputusan Auditor): Penetapan akhir status temuan yang wajib ditindaklanjuti pada Form 13.'}
              {viewingStageId === 10 &&
                'Lembar Rekapitulasi Evaluasi Mutu Otomatis (Form 12): Dihitung dan dikompilasi otomatis oleh sistem tanpa input manual dari hasil Form 1 sampai Form 10.'}
              {viewingStageId === 11 &&
                'Matriks Rencana Tindak Lanjut / RTL (Form 13 Auditee): Auditee menyusun langkah perbaikan, penanggung jawab (PIC), dan target waktu penyelesaian untuk setiap temuan.'}
              {viewingStageId === 12 &&
                'Laporan Pelaksanaan & Bukti Realisasi Perbaikan (Form 2A Auditee): Auditee melaporkan persentase kemajuan perbaikan beserta dokumen bukti realisasinya.'}
              {viewingStageId === 13 &&
                'Lembar Verifikasi Realisasi Tindak Lanjut (Form 2B Evaluator): Evaluator ITB menilai efektivitas perbaikan yang dilaporkan pada Form 2A.'}
              {viewingStageId === 14 &&
                'Lembar Rekonsiliasi & Rekomendasi Strategis Institusi (Rekonsiliasi 2B Evaluator): Penetapan arahan peningkatan mutu berkelanjutan tingkat institut.'}
              {viewingStageId === 15 &&
                'Lembar Pengesahan Penutupan Siklus AMI (Rekonsiliasi 2B Auditee): Persetujuan akhir hasil evaluasi dan penutupan siklus AMI oleh Auditee.'}
            </p>
          </div>

          {/* ================================================================= */}
          {/* KONTEN DINAMIS SESUAI FORM YANG DIPILIH PADA TIMELINE 15 TAHAP    */}
          {/* ================================================================= */}

          {/* KASUS A: FORM 6 (TELAAH DOKUMEN & DAFTAR TILIK AUDITOR) */}
          {viewingStageId === 2 && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-[#005AAB]" />
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Form 6 — Daftar Tilik Kelengkapan Dokumen & Pertanyaan Awal Auditor
                  </h3>
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  Unit: {selectedUnit.name}
                </span>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <tr>
                      <th className="px-3.5 py-2.5 w-24">Butir</th>
                      <th className="px-3.5 py-2.5">Pernyataan Standar</th>
                      <th className="px-3.5 py-2.5 w-36 text-center">Dokumen Lengkap?</th>
                      <th className="px-3.5 py-2.5 w-36 text-center">Cek saat Kunjungan?</th>
                      <th className="px-3.5 py-2.5">Pertanyaan Klarifikasi Auditor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {allItems.map(({ item }) => {
                      const chk = form6Checklist[item.id] || {
                        docComplete: false,
                        fieldVisitNeeded: true,
                        question: ''
                      };
                      return (
                        <tr key={item.id} className="hover:bg-slate-50/70 align-top">
                          <td className="px-3.5 py-3 font-extrabold text-[#005AAB]">
                            {item.code}
                          </td>
                          <td className="px-3.5 py-3 text-slate-700 leading-relaxed">
                            {item.statement}
                          </td>
                          <td className="px-3.5 py-3 text-center">
                            <input
                              type="checkbox"
                              disabled={!canCurrentRoleEditViewingStage}
                              checked={chk.docComplete}
                              onChange={(e) =>
                                setForm6Checklist((prev) => ({
                                  ...prev,
                                  [item.id]: { ...chk, docComplete: e.target.checked }
                                }))
                              }
                              className="w-4 h-4 accent-[#005AAB] cursor-pointer"
                            />
                          </td>
                          <td className="px-3.5 py-3 text-center">
                            <input
                              type="checkbox"
                              disabled={!canCurrentRoleEditViewingStage}
                              checked={chk.fieldVisitNeeded}
                              onChange={(e) =>
                                setForm6Checklist((prev) => ({
                                  ...prev,
                                  [item.id]: { ...chk, fieldVisitNeeded: e.target.checked }
                                }))
                              }
                              className="w-4 h-4 accent-amber-600 cursor-pointer"
                            />
                          </td>
                          <td className="px-3.5 py-3">
                            <textarea
                              rows={2}
                              disabled={!canCurrentRoleEditViewingStage}
                              value={chk.question}
                              onChange={(e) =>
                                setForm6Checklist((prev) => ({
                                  ...prev,
                                  [item.id]: { ...chk, question: e.target.value }
                                }))
                              }
                              placeholder="Tuliskan pertanyaan klarifikasi untuk unit..."
                              className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white disabled:bg-slate-100"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {canCurrentRoleEditViewingStage && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      pushToast(
                        'success',
                        'Form 6 Tersimpan',
                        'Daftar tilik dan pertanyaan awal pemeriksaan dokumen berhasil disimpan.'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#005AAB] hover:bg-[#004488] text-white cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Simpan Daftar Tilik Form 6</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* KASUS B: FORM 7 (JADWAL & AGENDA KUNJUNGAN LAPANGAN) */}
          {viewingStageId === 3 && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <CalendarClock className="w-4 h-4 text-[#005AAB]" />
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Form 7 — Jadwal & Agenda Kunjungan Lapangan (Audit Lapangan)
                  </h3>
                </div>
                {canCurrentRoleEditViewingStage && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm7Agenda((prev) => [
                        ...prev,
                        {
                          id: `AG-${Date.now()}`,
                          time: '13:00 – 14:00 WIB',
                          topic: 'Wawancara Mahasiswa & Alumni Terkait Layanan Akademik',
                          pic: 'Perwakilan Himpunan Mahasiswa & Wali Akademik',
                          location: 'Ruang Rapat Prodi'
                        }
                      ])
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 text-white hover:bg-slate-900 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Sesi Kunjungan</span>
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {form7Agenda.map((ag, idx) => (
                  <div
                    key={ag.id}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
                  >
                    <div className="md:col-span-3">
                      <span className="text-[10px] font-bold text-[#005AAB] uppercase">
                        Sesi #{idx + 1} • Waktu
                      </span>
                      <input
                        type="text"
                        disabled={!canCurrentRoleEditViewingStage}
                        value={ag.time}
                        onChange={(e) =>
                          setForm7Agenda((prev) =>
                            prev.map((item) =>
                              item.id === ag.id ? { ...item, time: e.target.value } : item
                            )
                          )
                        }
                        className="w-full mt-1 text-xs font-bold bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 disabled:bg-slate-100"
                      />
                    </div>
                    <div className="md:col-span-5">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">
                        Agenda & Butir Standar yang Diperiksa
                      </span>
                      <input
                        type="text"
                        disabled={!canCurrentRoleEditViewingStage}
                        value={ag.topic}
                        onChange={(e) =>
                          setForm7Agenda((prev) =>
                            prev.map((item) =>
                              item.id === ag.id ? { ...item, topic: e.target.value } : item
                            )
                          )
                        }
                        className="w-full mt-1 text-xs font-semibold bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 disabled:bg-slate-100"
                      />
                    </div>
                    <div className="md:col-span-4">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">
                        Narasumber & Lokasi
                      </span>
                      <p className="text-xs font-semibold text-slate-800 mt-1">{ag.pic}</p>
                      <p className="text-[11px] text-slate-500">{ag.location}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* KASUS C: FORM 12 (REKAPITULASI OTOMATIS TANPA INPUT MANUAL) */}
          {viewingStageId === 10 && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#005AAB]" />
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Form 12 — Kompilasi & Rekapitulasi Evaluasi Mutu (Otomatis Sistem)
                  </h3>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-teal-50 text-teal-800 border border-teal-200">
                  Dihitung Otomatis • Tidak Perlu Pengisian Manual
                </span>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <tr>
                      <th className="px-3.5 py-2.5">Kode</th>
                      <th className="px-3.5 py-2.5">Indikator Mutu</th>
                      <th className="px-3.5 py-2.5 text-center">Klaim Unit</th>
                      <th className="px-3.5 py-2.5 text-center">Hasil Auditor</th>
                      <th className="px-3.5 py-2.5 text-center">Skor Akhir</th>
                      <th className="px-3.5 py-2.5">Kategori Hasil</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {allItems.flatMap(({ item }) =>
                      item.indicators.map((ind) => {
                        const r = ind.scoresByUnit[selectedUnitId];
                        const fMeta =
                          FINDING_OPTIONS.find((f) => f.value === r.finding_type) ||
                          FINDING_OPTIONS[0];
                        return (
                          <tr key={ind.id} className="hover:bg-slate-50">
                            <td className="px-3.5 py-2.5 font-bold text-[#005AAB]">{ind.code}</td>
                            <td className="px-3.5 py-2.5 text-slate-700">{ind.title}</td>
                            <td className="px-3.5 py-2.5 text-center font-semibold">
                              {r.auditee_submitted_value || '-'}
                            </td>
                            <td className="px-3.5 py-2.5 text-center font-bold">
                              {r.auditor_verified_value || '-'}
                            </td>
                            <td className="px-3.5 py-2.5 text-center font-extrabold text-[#005AAB]">
                              {r.final_score.toFixed(2)}
                            </td>
                            <td className="px-3.5 py-2.5">
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded border ${fMeta.badgeClass}`}
                              >
                                {fMeta.shortLabel}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* KASUS D: FORM 10 (BERITA ACARA KUNJUNGAN LAPANGAN, TANGGAPAN & KEPUTUSAN) */}
          {(viewingStageId === 7 || viewingStageId === 8 || viewingStageId === 9) && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-[#005AAB]" />
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {viewingStageId === 7 &&
                      'Form 10 — Berita Acara & Akar Masalah Temuan Kunjungan Lapangan (Auditor)'}
                    {viewingStageId === 8 &&
                      'Form 10 — Tanggapan Resmi Auditee atas Berita Acara Lapangan'}
                    {viewingStageId === 9 &&
                      'Form 10 — Keputusan Akhir Temuan Audit Lapangan oleh Tim Auditor'}
                  </h3>
                </div>
              </div>

              <div className="space-y-3">
                {allItems
                  .filter(({ item }) =>
                    item.indicators.some(
                      (ind) => ind.scoresByUnit[selectedUnitId]?.finding_type !== 'SESUAI'
                    )
                  )
                  .map(({ item }) => {
                    const f10 = form10Data[item.id] || {
                      rootCause: '',
                      alVerified: true,
                      auditeeResponse: '',
                      finalDecision: 'DITETAPKAN_KTS'
                    };
                    const mainInd = item.indicators[0];
                    const rec = mainInd.scoresByUnit[selectedUnitId];
                    const fMeta =
                      FINDING_OPTIONS.find((f) => f.value === rec.finding_type) ||
                      FINDING_OPTIONS[0];

                    return (
                      <div
                        id={`workspace-item-${item.id}`}
                        key={item.id}
                        className={`p-4 rounded-xl border transition-all space-y-3 ${
                          item.id === selectedItemId
                            ? 'border-[#005AAB] bg-sky-50/40 ring-2 ring-[#005AAB]/20'
                            : 'border-slate-200 bg-slate-50/70'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#005AAB]">
                            {item.code} — {mainInd.title}
                          </span>
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded border ${fMeta.badgeClass}`}
                          >
                            {fMeta.shortLabel}
                          </span>
                        </div>

                        <p className="text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200">
                          <strong>Uraian Temuan Auditor:</strong> {rec.auditor_notes}
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                              Analisis Akar Penyebab Masalah (Diisi saat Kunjungan Lapangan):
                            </label>
                            <textarea
                              rows={2}
                              disabled={!(viewingStageId === 7 && canCurrentRoleEditViewingStage)}
                              value={f10.rootCause}
                              onChange={(e) =>
                                setForm10Data((prev) => ({
                                  ...prev,
                                  [item.id]: { ...f10, rootCause: e.target.value }
                                }))
                              }
                              className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2.5 disabled:bg-slate-100"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                              Tanggapan Auditee (Form 10 Tanggapan):
                            </label>
                            <textarea
                              rows={2}
                              disabled={!(viewingStageId === 8 && canCurrentRoleEditViewingStage)}
                              value={f10.auditeeResponse}
                              onChange={(e) =>
                                setForm10Data((prev) => ({
                                  ...prev,
                                  [item.id]: { ...f10, auditeeResponse: e.target.value }
                                }))
                              }
                              placeholder="Tanggapan Auditee atas temuan lapangan..."
                              className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2.5 disabled:bg-slate-100"
                            />
                          </div>
                        </div>

                        {viewingStageId === 9 && (
                          <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-indigo-900">
                              Keputusan Final Tim Auditor:
                            </span>
                            <select
                              disabled={!canCurrentRoleEditViewingStage}
                              value={f10.finalDecision}
                              onChange={(e) =>
                                setForm10Data((prev) => ({
                                  ...prev,
                                  [item.id]: {
                                    ...f10,
                                    finalDecision: e.target.value as typeof f10.finalDecision
                                  }
                                }))
                              }
                              className="text-xs font-bold bg-white border border-indigo-300 rounded-lg px-3 py-1.5 disabled:bg-slate-100"
                            >
                              <option value="DITETAPKAN_KTS">
                                Ditetapkan sebagai Temuan — Wajib Rencana Perbaikan (Form 13)
                              </option>
                              <option value="DITUTUP_SAAT_AL">
                                Bukti Lengkap saat Kunjungan — Temuan Ditutup
                              </option>
                            </select>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* KASUS E: FORM 13, FORM 2A, FORM 2B & REKONSILIASI 2B (TAHAP 11 - 15) */}
          {viewingStageId >= 11 && viewingStageId <= 15 && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  {viewingStageId === 15 ? (
                    <Stamp className="w-4 h-4 text-[#005AAB]" />
                  ) : (
                    <ClipboardList className="w-4 h-4 text-[#005AAB]" />
                  )}
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {viewingStageId === 11 &&
                      'Form 13 — Matriks Rencana Tindak Lanjut / Perbaikan (Auditee)'}
                    {viewingStageId === 12 &&
                      'Form 2A — Laporan Kemajuan & Bukti Realisasi Perbaikan (Auditee)'}
                    {viewingStageId === 13 &&
                      'Form 2B — Verifikasi Realisasi Perbaikan oleh Evaluator'}
                    {viewingStageId === 14 &&
                      'Rekonsiliasi 2B — Penetapan Rekomendasi Peningkatan Mutu (Evaluator)'}
                    {viewingStageId === 15 &&
                      'Rekonsiliasi 2B — Pengesahan Akhir & Penutupan Siklus AMI (Auditee)'}
                  </h3>
                </div>
              </div>

              <div className="space-y-4">
                {allItems
                  .filter(({ item }) =>
                    item.indicators.some(
                      (ind) =>
                        ind.scoresByUnit[selectedUnitId]?.finding_type === 'KTS_RINGAN' ||
                        ind.scoresByUnit[selectedUnitId]?.finding_type === 'KTS_BERAT'
                    )
                  )
                  .map(({ item }) => {
                    const rtl = form13RtlData[item.id] || {
                      correctiveAction: '',
                      picName: '',
                      targetDate: '2026-09-30',
                      realizationPct: 0,
                      realizationReport: '',
                      realizationEvidence: '',
                      finalSignedOff: false
                    };
                    const mainInd = item.indicators[0];
                    const rec = mainInd.scoresByUnit[selectedUnitId];
                    const fMeta =
                      FINDING_OPTIONS.find((f) => f.value === rec.finding_type) ||
                      FINDING_OPTIONS[0];

                    return (
                      <div
                        key={item.id}
                        className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#005AAB]">
                            Temuan pada {item.code}: {mainInd.title}
                          </span>
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded border ${fMeta.badgeClass}`}
                          >
                            {fMeta.shortLabel}
                          </span>
                        </div>

                        {/* Bagian Form 13: Rencana Perbaikan */}
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-white p-3.5 rounded-xl border border-slate-200">
                          <div className="md:col-span-6">
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                              Rencana Langkah Perbaikan (Form 13):{' '}
                              <span className="text-rose-500">*</span>
                            </label>
                            <textarea
                              rows={2}
                              placeholder="Wajib diisi rencana perbaikan temuan..."
                              disabled={!(viewingStageId === 11 && canCurrentRoleEditViewingStage)}
                              value={rtl.correctiveAction}
                              onChange={(e) =>
                                setForm13RtlData((prev) => ({
                                  ...prev,
                                  [item.id]: { ...rtl, correctiveAction: e.target.value }
                                }))
                              }
                              className={`w-full text-xs border rounded-lg p-2 disabled:bg-slate-100 ${
                                !rtl.correctiveAction.trim()
                                  ? 'border-dashed border-amber-500 bg-amber-50/50'
                                  : 'border-slate-300 bg-white'
                              }`}
                            />
                          </div>
                          <div className="md:col-span-4">
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                              Penanggung Jawab (PIC): <span className="text-rose-500">*</span>
                            </label>
                            <input
                              type="text"
                              placeholder="Nama & Jabatan PIC..."
                              disabled={!(viewingStageId === 11 && canCurrentRoleEditViewingStage)}
                              value={rtl.picName}
                              onChange={(e) =>
                                setForm13RtlData((prev) => ({
                                  ...prev,
                                  [item.id]: { ...rtl, picName: e.target.value }
                                }))
                              }
                              className={`w-full text-xs border rounded-lg p-2 disabled:bg-slate-100 ${
                                !rtl.picName.trim()
                                  ? 'border-dashed border-amber-500 bg-amber-50/50'
                                  : 'border-slate-300 bg-white'
                              }`}
                            />
                          </div>
                          <div className="md:col-span-2">
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                              Target Selesai:
                            </label>
                            <input
                              type="date"
                              disabled={!(viewingStageId === 11 && canCurrentRoleEditViewingStage)}
                              value={rtl.targetDate}
                              onChange={(e) =>
                                setForm13RtlData((prev) => ({
                                  ...prev,
                                  [item.id]: { ...rtl, targetDate: e.target.value }
                                }))
                              }
                              className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white disabled:bg-slate-100"
                            />
                          </div>
                        </div>

                        {/* Bagian Form 2A: Realisasi Perbaikan */}
                        {viewingStageId >= 12 && (
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-sky-50/70 p-3.5 rounded-xl border border-sky-200">
                            <div className="md:col-span-3">
                              <label className="block text-[11px] font-bold text-[#005AAB] mb-1">
                                Progres Realisasi (Form 2A):
                              </label>
                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  disabled={
                                    !(viewingStageId === 12 && canCurrentRoleEditViewingStage)
                                  }
                                  value={rtl.realizationPct}
                                  onChange={(e) =>
                                    setForm13RtlData((prev) => ({
                                      ...prev,
                                      [item.id]: {
                                        ...rtl,
                                        realizationPct: Number(e.target.value)
                                      }
                                    }))
                                  }
                                  className="w-20 text-sm font-extrabold border border-sky-300 rounded-lg px-2.5 py-1.5 bg-white disabled:bg-slate-100"
                                />
                                <span className="text-xs font-bold text-slate-600">% Selesai</span>
                              </div>
                            </div>

                            <div className="md:col-span-5">
                              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                Uraian Realisasi Perbaikan:
                              </label>
                              <input
                                type="text"
                                disabled={
                                  !(viewingStageId === 12 && canCurrentRoleEditViewingStage)
                                }
                                value={rtl.realizationReport}
                                onChange={(e) =>
                                  setForm13RtlData((prev) => ({
                                    ...prev,
                                    [item.id]: { ...rtl, realizationReport: e.target.value }
                                  }))
                                }
                                className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white disabled:bg-slate-100"
                              />
                            </div>

                            <div className="md:col-span-4">
                              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                Dokumen Bukti Realisasi:
                              </label>
                              <input
                                type="text"
                                disabled={
                                  !(viewingStageId === 12 && canCurrentRoleEditViewingStage)
                                }
                                value={rtl.realizationEvidence}
                                onChange={(e) =>
                                  setForm13RtlData((prev) => ({
                                    ...prev,
                                    [item.id]: { ...rtl, realizationEvidence: e.target.value }
                                  }))
                                }
                                className="w-full text-xs font-medium text-[#005AAB] border border-slate-300 rounded-lg p-2 bg-white disabled:bg-slate-100"
                              />
                            </div>
                          </div>
                        )}

                        {/* Bagian Form 2B & Rekonsiliasi 2B */}
                        {viewingStageId >= 13 && (
                          <div className="p-3.5 rounded-xl bg-purple-50/70 border border-purple-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="text-xs">
                              <p className="font-bold text-purple-950">
                                Keputusan Evaluator (Form 2B):{' '}
                                <span className="underline">
                                  {rec.evaluator_decision === 'BELUM_DIEVALUASI'
                                    ? 'Menunggu Verifikasi Evaluator'
                                    : rec.evaluator_decision.replace('_', ' ')}
                                </span>
                              </p>
                              <p className="text-slate-600 mt-0.5">
                                {rec.evaluator_notes ||
                                  'Rekomendasi tindak lanjut telah dicatat untuk peningkatan mutu berkelanjutan.'}
                              </p>
                            </div>

                            {viewingStageId === 15 && (
                              <label className="inline-flex items-center gap-2 text-xs font-bold text-emerald-900 bg-white px-3 py-2 rounded-lg border border-emerald-300 cursor-pointer shrink-0">
                                <input
                                  type="checkbox"
                                  disabled={!canCurrentRoleEditViewingStage}
                                  checked={rtl.finalSignedOff}
                                  onChange={(e) =>
                                    setForm13RtlData((prev) => ({
                                      ...prev,
                                      [item.id]: { ...rtl, finalSignedOff: e.target.checked }
                                    }))
                                  }
                                  className="w-4 h-4 accent-emerald-600"
                                />
                                <span>Auditee Menyetujui Penutupan</span>
                              </label>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>

              {canCurrentRoleEditViewingStage && (
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      pushToast(
                        'success',
                        `${currentViewingStep.formCode} Berhasil Disimpan`,
                        `Data pada ${currentViewingStep.title} telah tersimpan ke sistem.`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#005AAB] hover:bg-[#004488] text-white cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Simpan & Kirim {currentViewingStep.formCode}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* KASUS F: FORM 1, FORM 9 (AUDITOR / REKONSILIASI / TANGGAPAN AUDITEE) & ADMIN SPM */}
          {(viewingStageId === 1 ||
            viewingStageId === 4 ||
            viewingStageId === 5 ||
            viewingStageId === 6 ||
            roleMode === 'ADMIN_SPM') &&
            activeEntry && (
              <>
                {/* Standard Item Header Card */}
                <div
                  id={`workspace-item-${activeEntry.item.id}`}
                  className="bg-white rounded-xl border border-slate-200 shadow-sm p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-[#005AAB] text-white">
                        {activeEntry.standard.code} • {activeEntry.item.code}
                      </span>
                      <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md">
                        {activeEntry.group.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs">
                      <span className="text-slate-500">
                        Bobot Butir:{' '}
                        <strong className="text-slate-900">
                          {activeEntry.item.weight.toFixed(2)}
                        </strong>
                      </span>
                      <span className="text-slate-300">|</span>
                      <span className="text-slate-500">
                        Auditee:{' '}
                        <strong className="text-[#005AAB]">{selectedUnit.code}</strong>
                      </span>
                    </div>
                  </div>

                <div className="mt-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Pernyataan Standar Mutu ITB
                  </p>
                  <p className="text-sm sm:text-[15px] font-medium text-slate-800 mt-1 leading-relaxed">
                    “{activeEntry.item.statement}”
                  </p>
                </div>

                {/* Role Context & Access Rules Banner */}
                <div
                  className={`mt-4 p-3 rounded-lg border text-xs flex items-start sm:items-center justify-between gap-3 ${
                    roleMode === 'AUDITEE'
                      ? 'bg-sky-50/80 border-sky-200 text-sky-950'
                      : roleMode === 'AUDITOR'
                      ? 'bg-indigo-50/80 border-indigo-200 text-indigo-950'
                      : roleMode === 'EVALUATOR'
                      ? 'bg-purple-50/80 border-purple-200 text-purple-950'
                      : 'bg-amber-50/80 border-amber-200 text-amber-950'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {roleMode === 'AUDITEE' && (
                      <>
                        <UserCheck className="w-4 h-4 text-[#005AAB] shrink-0 mt-0.5" />
                        <span>
                          <strong>Peran Auditee:</strong> Anda hanya dapat melihat dan mengisi bagian evaluasi diri & dokumen bukti dukung unit Anda. Bagian penilaian internal Auditor & Evaluator disembunyikan.{' '}
                          {isSubmissionWindowOpen
                            ? 'Selama batas waktu pengisian masih dibuka, Anda bebas mengubah kembali isian Anda.'
                            : 'Batas waktu pengisian sudah ditutup; Anda hanya dapat mengedit butir yang diminta perbaikan oleh Auditor.'}
                        </span>
                      </>
                    )}
                    {roleMode === 'AUDITOR' && (
                      <>
                        <ClipboardCheck className="w-4 h-4 text-indigo-700 shrink-0 mt-0.5" />
                        <span>
                          <strong>Peran Tim Auditor:</strong> Anda dapat melihat isian & bukti dukung Auditee (<em>Hanya Baca / tidak dapat diubah</em>), memberikan skor pemeriksaan, serta mengembalikan butir ke Auditee jika ada kekurangan. Bagian Evaluator tidak ditampilkan.
                        </span>
                      </>
                    )}
                    {roleMode === 'EVALUATOR' && (
                      <>
                        <UserCog className="w-4 h-4 text-purple-700 shrink-0 mt-0.5" />
                        <span>
                          <strong>Peran Evaluator:</strong> Anda dapat meninjau isian Auditee maupun hasil pemeriksaan Tim Auditor secara <em>Hanya Baca</em>, lalu mengisi keputusan & rekomendasi peningkatan mutu berkelanjutan (Form 2B).
                        </span>
                      </>
                    )}
                    {roleMode === 'ADMIN_SPM' && (
                      <>
                        <Sliders className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                        <span>
                          <strong>Peran Admin SPM ITB:</strong> Kelola integrasi tarik data otomatis dari sistem ITB dan sesuaikan panduan rentang nilai ke skor (1,00 – 4,00).
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Indicators Cards List */}
              <div className="space-y-4">
                {activeEntry.item.indicators.map((ind, idx) => {
                  const rec = ind.scoresByUnit[selectedUnitId];
                  const completionStatus = getIndicatorCompletionStatus(rec, roleMode);
                  const valError = validationErrors[`val_${ind.id}`];
                  const verError = validationErrors[`ver_${ind.id}`];
                  const notesError = validationErrors[`notes_${ind.id}`];
                  const evError = validationErrors[`ev_${ind.id}`];
                  const revError = validationErrors[`rev_${ind.id}`];

                  const computedAuditee = computeScoreFromField(
                    ind.field,
                    rec.auditee_submitted_value
                  );
                  const computedAuditor = computeScoreFromField(
                    ind.field,
                    rec.auditor_verified_value
                  );

                  const activeFindingMeta =
                    FINDING_OPTIONS.find((f) => f.value === rec.finding_type) ||
                    FINDING_OPTIONS[0];

                  // Apakah Auditee boleh mengedit indikator ini sekarang?
                  const canAuditeeEdit = isSubmissionWindowOpen || rec.revision_requested;

                  const displayedHeaderScore =
                    roleMode === 'AUDITEE' ? computedAuditee.score : rec.final_score;

                  return (
                    <div
                      key={ind.id}
                      className={`bg-white rounded-xl border shadow-sm overflow-hidden border-l-4 transition-all ${
                        completionStatus.needsRevision
                          ? 'border-rose-300 border-l-rose-600 ring-1 ring-rose-200'
                          : completionStatus.isFilled
                          ? 'border-slate-200 border-l-emerald-500'
                          : 'border-amber-300 border-l-amber-500 ring-1 ring-amber-200/70'
                      }`}
                    >
                      {/* Indicator Card Top Header */}
                      <div
                        className={`p-4 sm:p-5 border-b flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
                          completionStatus.needsRevision
                            ? 'bg-rose-50/70 border-rose-200'
                            : completionStatus.isFilled
                            ? 'bg-slate-50/70 border-slate-200/80'
                            : 'bg-amber-50/60 border-amber-200/80'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-extrabold text-[#005AAB] bg-sky-100/80 px-2 py-0.5 rounded">
                              Indikator #{idx + 1} • {ind.code}
                            </span>

                            {/* Status Sudah Diisi vs Belum Diisi vs Perlu Perbaikan */}
                            {completionStatus.needsRevision ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300">
                                <RotateCcw className="w-3.5 h-3.5 text-rose-600" />
                                {roleMode === 'AUDITEE'
                                  ? 'Diminta Perbaikan oleh Auditor'
                                  : 'Menunggu Revisi Auditee'}
                              </span>
                            ) : completionStatus.isFilled ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                Sudah Diisi Lengkap
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-400">
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                                Belum Diisi • {completionStatus.missingReasons.join(' & ')}
                              </span>
                            )}

                            {ind.field.is_auto ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                                <Sparkles className="w-3 h-3" />
                                Tarik Data Otomatis: {ind.field.api_system_name}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-700">
                                Isian Manual Unit
                              </span>
                            )}

                            <span className="text-[11px] font-semibold text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                              Target ITB: <strong>{ind.target_value}</strong>
                            </span>
                          </div>

                          <h3 className="text-sm font-bold text-slate-900 leading-snug">
                            {ind.title}
                          </h3>
                        </div>

                        {/* Live Score Box */}
                        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center bg-white px-3.5 py-2 rounded-xl border border-slate-200 shrink-0">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {roleMode === 'AUDITEE' ? 'Estimasi Skor' : 'Skor Akhir Audit'}
                          </span>
                          <div className="flex items-baseline gap-1 mt-0.5">
                            <span
                              className={`text-xl font-black ${
                                displayedHeaderScore >= 3.5
                                  ? 'text-emerald-600'
                                  : displayedHeaderScore >= 2.5
                                  ? 'text-[#005AAB]'
                                  : 'text-rose-600'
                              }`}
                            >
                              {displayedHeaderScore.toFixed(2)}
                            </span>
                            <span className="text-xs text-slate-400 font-semibold">/ 4.00</span>
                          </div>
                        </div>
                      </div>

                      {/* ===================================================== */}
                      {/* TAMPILAN 1: KHUSUS AUDITEE                            */}
                      {/* (Tidak melihat panel Auditor maupun Evaluator)        */}
                      {/* ===================================================== */}
                      {roleMode === 'AUDITEE' && (
                        <div className="p-4 sm:p-5 space-y-5">
                          {/* CALLOUT BANNER JIKA AUDITOR MEMINTA PERBAIKAN */}
                          {rec.revision_requested && (
                            <div className="p-4 rounded-xl bg-rose-50 border-2 border-rose-300 space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-rose-800">
                                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                                  <span>Auditor Meminta Perbaikan pada Butir Ini</span>
                                </span>
                                <span className="text-[11px] font-semibold text-rose-700 bg-white px-2 py-0.5 rounded border border-rose-200">
                                  Akses Edit Dibuka
                                </span>
                              </div>
                              <p className="text-xs text-slate-800 leading-relaxed bg-white p-3 rounded-lg border border-rose-200">
                                <strong className="text-rose-800">
                                  Catatan Kekurangan dari Tim Auditor:
                                </strong>{' '}
                                “{rec.revision_instruction}”
                              </p>
                              <p className="text-[11px] text-rose-700">
                                Silakan perbaiki angka capaian, penjelasan, atau dokumen bukti dukung di bawah ini, lalu klik tombol <strong>“Kirim Hasil Perbaikan”</strong>.
                              </p>
                            </div>
                          )}

                          {/* Status Lock Banner jika batas waktu sudah tutup & tidak ada permintaan revisi */}
                          {!canAuditeeEdit && (
                            <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-300 flex items-center gap-2.5 text-xs text-slate-700">
                              <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                              <span>
                                <strong>Pengisian Sudah Ditutup:</strong> Batas waktu pengisian periode ini telah berakhir, sehingga data tidak dapat diubah lagi. Jika Auditor memerlukan perbaikan, akses edit akan dibuka kembali pada butir terkait.
                              </span>
                            </div>
                          )}

                          {/* Status Editable Info jika sudah pernah submit tapi batas waktu masih buka */}
                          {canAuditeeEdit &&
                            !rec.revision_requested &&
                            rec.is_auditee_submitted && (
                              <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 flex items-center justify-between gap-2 text-xs text-emerald-900">
                                <span className="flex items-center gap-2">
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                  <span>
                                    <strong>Data Sudah Terkirim</strong> — Anda masih diperbolehkan memperbarui angka atau menambah bukti dukung sebelum batas waktu pengisian ditutup.
                                  </span>
                                </span>
                              </div>
                            )}

                          {/* Form Input Capaian Unit Terperiksa */}
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                            <div className="md:col-span-7 space-y-2">
                              <label className="block text-xs font-bold text-slate-700">
                                {ind.field.label} <span className="text-rose-500">*</span>
                              </label>

                              {ind.field.input_type === 'SELECT' && ind.field.options ? (
                                <select
                                  disabled={!canAuditeeEdit}
                                  value={String(rec.auditee_submitted_value)}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    updateIndicatorScore(ind.id, (prev) => ({
                                      ...prev,
                                      auditee_submitted_value: val
                                    }));
                                  }}
                                  className={`w-full text-xs font-medium border rounded-lg px-3 py-2.5 focus:outline-none ${
                                    !canAuditeeEdit
                                      ? 'bg-slate-100 border-slate-200 text-slate-600 cursor-not-allowed'
                                      : 'bg-white border-slate-300 focus:ring-2 focus:ring-[#005AAB]/30 focus:border-[#005AAB]'
                                  }`}
                                >
                                  {ind.field.options.map((opt) => (
                                    <option key={opt.id} value={opt.option_key}>
                                      [Skor {opt.score_value.toFixed(2)}] — {opt.label}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <div className="relative">
                                  <input
                                    type="number"
                                    step="0.01"
                                    disabled={!canAuditeeEdit}
                                    placeholder="Wajib diisi..."
                                    value={rec.auditee_submitted_value}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      updateIndicatorScore(ind.id, (prev) => ({
                                        ...prev,
                                        auditee_submitted_value: val === '' ? '' : Number(val)
                                      }));
                                    }}
                                    className={`w-full text-sm font-bold rounded-lg px-3.5 py-2 border focus:outline-none ${
                                      !canAuditeeEdit
                                        ? 'bg-slate-100 border-slate-200 text-slate-600 cursor-not-allowed'
                                        : valError
                                        ? 'border-rose-500 bg-rose-50/40 focus:ring-2 focus:ring-rose-200'
                                        : rec.auditee_submitted_value === ''
                                        ? 'border-dashed border-amber-500 bg-amber-50/50 focus:ring-2 focus:ring-amber-200'
                                        : 'border-slate-300 bg-white focus:ring-2 focus:ring-[#005AAB]/30 focus:border-[#005AAB]'
                                    }`}
                                  />
                                  <span className="text-xs font-semibold text-slate-400 absolute right-3 top-1/2 -translate-y-1/2">
                                    {ind.unit_label}
                                  </span>
                                </div>
                              )}

                              {valError && (
                                <p className="text-xs font-medium text-rose-600 flex items-center gap-1">
                                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                  <span>{valError}</span>
                                </p>
                              )}

                              {ind.field.is_auto && (
                                <p className="text-[11px] text-teal-800 bg-teal-50/80 px-2.5 py-1.5 rounded-md border border-teal-200 flex items-center justify-between gap-2">
                                  <span>
                                    Data dari {ind.field.api_system_name}:{' '}
                                    <strong>
                                      {rec.api_synced_value} {ind.unit_label}
                                    </strong>
                                  </span>
                                  {canAuditeeEdit && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const synced = rec.api_synced_value ?? 0;
                                        updateIndicatorScore(ind.id, (prev) => ({
                                          ...prev,
                                          auditee_submitted_value: synced
                                        }));
                                        pushToast(
                                          'info',
                                          'Menggunakan Data Sistem ITB',
                                          'Angka capaian diisi sesuai data resmi dari sistem ITB.'
                                        );
                                      }}
                                      className="underline font-bold hover:text-teal-950 shrink-0 cursor-pointer"
                                    >
                                      Pakai Angka Ini
                                    </button>
                                  )}
                                </p>
                              )}
                            </div>

                            {/* Keterangan & Penjelasan Capaian Unit */}
                            <div className="md:col-span-5 space-y-2">
                              <label className="block text-xs font-bold text-slate-700">
                                Penjelasan / Keterangan Capaian Unit
                              </label>
                              <textarea
                                rows={3}
                                disabled={!canAuditeeEdit}
                                value={rec.auditee_narrative}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  updateIndicatorScore(ind.id, (prev) => ({
                                    ...prev,
                                    auditee_narrative: val
                                  }));
                                }}
                                placeholder="Jelaskan ringkasan pencapaian atau kendala pada indikator ini..."
                                className={`w-full text-xs leading-relaxed rounded-lg p-2.5 border focus:outline-none ${
                                  !canAuditeeEdit
                                    ? 'bg-slate-100 border-slate-200 text-slate-600 cursor-not-allowed'
                                    : 'bg-white border-slate-300 focus:ring-2 focus:ring-[#005AAB]/30 focus:border-[#005AAB]'
                                }`}
                              />
                            </div>
                          </div>

                          {/* Dokumen Bukti Dukung */}
                          <div className="pt-4 border-t border-slate-100 space-y-3">
                            <div className="flex items-center justify-between">
                              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                                <LinkIcon className="w-3.5 h-3.5 text-[#005AAB]" />
                                <span>
                                  Dokumen Bukti Dukung <span className="text-rose-500">*</span>
                                </span>
                              </label>
                              <span className="text-[11px] text-slate-500">
                                {rec.evidences.length} Dokumen Terlampir
                              </span>
                            </div>

                            {rec.evidences.length > 0 && (
                              <div className="space-y-2">
                                {rec.evidences.map((ev) => (
                                  <div
                                    key={ev.id}
                                    className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200/90 text-xs"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <span className="px-1.5 py-0.5 rounded bg-sky-100 text-[#005AAB] font-bold text-[10px] shrink-0">
                                        {ev.doc_type}
                                      </span>
                                      <div className="min-w-0">
                                        <p className="font-semibold text-slate-800 truncate">
                                          {ev.title}
                                        </p>
                                        <p className="text-[11px] text-slate-400 truncate">
                                          {ev.url} • Diunggah {ev.uploaded_at}
                                        </p>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => setPreviewDoc(ev)}
                                        className="p-1.5 rounded-md text-slate-600 hover:bg-white hover:text-[#005AAB] border border-transparent hover:border-slate-200 cursor-pointer"
                                        title="Lihat Dokumen"
                                      >
                                        <Eye className="w-3.5 h-3.5" />
                                      </button>
                                      {canAuditeeEdit && (
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveEvidence(ind.id, ev.id)}
                                          className="p-1.5 rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                                          title="Hapus Lampiran"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}

                            {canAuditeeEdit && (
                              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                                <input
                                  type="text"
                                  placeholder="Judul dokumen bukti (misal: SK Dekan / Rekapitulasi)..."
                                  value={newEvidenceTitle[ind.id] || ''}
                                  onChange={(e) =>
                                    setNewEvidenceTitle((prev) => ({
                                      ...prev,
                                      [ind.id]: e.target.value
                                    }))
                                  }
                                  className="sm:col-span-5 text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-[#005AAB]"
                                />
                                <input
                                  type="text"
                                  placeholder="Tautan file / Google Drive / SIX ITB (opsional)..."
                                  value={newEvidenceUrl[ind.id] || ''}
                                  onChange={(e) =>
                                    setNewEvidenceUrl((prev) => ({
                                      ...prev,
                                      [ind.id]: e.target.value
                                    }))
                                  }
                                  className="sm:col-span-5 text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-[#005AAB]"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleAddEvidence(ind.id)}
                                  className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-900 text-white transition-colors cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Lampirkan</span>
                                </button>
                              </div>
                            )}

                            {evError && (
                              <p className="text-xs font-medium text-rose-600 flex items-center gap-1">
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                <span>{evError}</span>
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                      {/* ===================================================== */}
                      {/* TAMPILAN 2: KHUSUS TIM AUDITOR                        */}
                      {/* (Melihat data Auditee HANYA BACA + Edit Penilaian +   */}
                      {/*  Minta Perbaikan ke Auditee. Tidak lihat Evaluator)   */}
                      {/* ===================================================== */}
                      {roleMode === 'AUDITOR' && (
                        <div className="p-4 sm:p-5 space-y-5">
                          {/* BLOK A: DATA ISIAN AUDITEE (READ-ONLY / HANYA BACA) */}
                          <div className="p-4 rounded-xl bg-slate-100/90 border border-slate-300/90 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                                <Lock className="w-3.5 h-3.5 text-slate-500" />
                                <span>Data Isian Auditee (Hanya Baca — Tidak Dapat Diubah Auditor)</span>
                              </span>
                              <span className="text-[11px] font-semibold text-slate-600 bg-white px-2.5 py-0.5 rounded border border-slate-200">
                                Estimasi Klaim Unit: {computedAuditee.score.toFixed(2)}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-white p-3 rounded-lg border border-slate-200">
                              <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-100 pb-2 md:pb-0 md:pr-3">
                                <p className="text-[11px] font-semibold text-slate-500">
                                  Angka Laporan Auditee:
                                </p>
                                <p className="text-base font-extrabold text-slate-900 mt-0.5">
                                  {rec.auditee_submitted_value === ''
                                    ? 'Belum diisi oleh Auditee'
                                    : ind.field.input_type === 'SELECT'
                                    ? ind.field.options?.find(
                                        (o) => o.option_key === rec.auditee_submitted_value
                                      )?.label || rec.auditee_submitted_value
                                    : `${rec.auditee_submitted_value} ${ind.unit_label}`}
                                </p>
                              </div>

                              <div className="md:col-span-8">
                                <p className="text-[11px] font-semibold text-slate-500">
                                  Keterangan Auditee:
                                </p>
                                <p className="text-xs text-slate-700 mt-0.5 leading-relaxed">
                                  {rec.auditee_narrative || (
                                    <span className="italic text-slate-400">
                                      Tidak ada keterangan tambahan.
                                    </span>
                                  )}
                                </p>
                              </div>
                            </div>

                            {/* Dokumen Bukti Dukung Auditee (Read-only Inspection) */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              <span className="text-xs font-semibold text-slate-600">
                                Dokumen Bukti Dukung ({rec.evidences.length} berkas):
                              </span>
                              <div className="flex flex-wrap items-center gap-2">
                                {rec.evidences.length === 0 ? (
                                  <span className="text-xs text-rose-600 font-semibold">
                                    Unit belum melampirkan dokumen bukti dukung
                                  </span>
                                ) : (
                                  rec.evidences.map((ev) => (
                                    <button
                                      key={ev.id}
                                      type="button"
                                      onClick={() => setPreviewDoc(ev)}
                                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white hover:bg-sky-50 text-slate-700 hover:text-[#005AAB] border border-slate-300 transition-colors cursor-pointer"
                                    >
                                      <ExternalLink className="w-3 h-3" />
                                      <span className="max-w-[220px] truncate">{ev.title}</span>
                                    </button>
                                  ))
                                )}
                              </div>
                            </div>
                          </div>

                          {/* BLOK B: PANEL PEMERIKSAAN & PENILAIAN TIM AUDITOR (EDITABLE) */}
                          <div className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                              {/* Pembanding Data Otomatis Sistem ITB */}
                              <div className="md:col-span-5 p-3.5 rounded-xl bg-teal-50/70 border border-teal-200/90">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-teal-800">
                                  Data Pembanding Sistem ITB
                                </span>
                                {ind.field.is_auto ? (
                                  <>
                                    <p className="text-lg font-extrabold text-teal-950 mt-1">
                                      {rec.api_synced_value ?? '-'} {ind.unit_label}
                                    </p>
                                    <p className="text-[11px] text-teal-700 mt-0.5">
                                      Sumber: {ind.field.api_system_name}
                                    </p>
                                  </>
                                ) : (
                                  <>
                                    <p className="text-sm font-bold text-slate-600 mt-1.5">
                                      Pemeriksaan Manual Dokumen
                                    </p>
                                    <p className="text-[11px] text-slate-500 mt-0.5">
                                      Periksa langsung dokumen PDF/lapangan
                                    </p>
                                  </>
                                )}
                              </div>

                              {/* Input Nilai Terverifikasi Auditor */}
                              <div className="md:col-span-7 p-3.5 rounded-xl bg-sky-50/70 border border-sky-200">
                                <label className="block text-xs font-bold text-[#005AAB]">
                                  Angka Hasil Pemeriksaan Tim Auditor{' '}
                                  <span className="text-rose-500">*</span>
                                </label>

                                {ind.field.input_type === 'SELECT' && ind.field.options ? (
                                  <select
                                    value={String(rec.auditor_verified_value)}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      const comp = computeScoreFromField(ind.field, val);
                                      updateIndicatorScore(ind.id, (prev) => ({
                                        ...prev,
                                        auditor_verified_value: val,
                                        final_score: prev.is_manual_override
                                          ? prev.final_score
                                          : comp.score
                                      }));
                                    }}
                                    className="w-full mt-1.5 text-xs font-bold bg-white border border-sky-300 rounded-lg px-2.5 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#005AAB]"
                                  >
                                    <option value="">-- Pilih Hasil Pemeriksaan --</option>
                                    {ind.field.options.map((opt) => (
                                      <option key={opt.id} value={opt.option_key}>
                                        [Skor {opt.score_value.toFixed(2)}] {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                ) : (
                                  <div className="relative mt-1.5">
                                    <input
                                      type="number"
                                      step="0.01"
                                      placeholder="Masukkan angka hasil pemeriksaan..."
                                      value={rec.auditor_verified_value}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        const comp = computeScoreFromField(ind.field, val);
                                        updateIndicatorScore(ind.id, (prev) => ({
                                          ...prev,
                                          auditor_verified_value:
                                            val === '' ? '' : Number(val),
                                          final_score: prev.is_manual_override
                                            ? prev.final_score
                                            : comp.score
                                        }));
                                      }}
                                      className={`w-full text-base font-extrabold rounded-lg px-3 py-1.5 bg-white border focus:outline-none focus:ring-2 ${
                                        verError
                                          ? 'border-rose-500 focus:ring-rose-200'
                                          : rec.auditor_verified_value === ''
                                          ? 'border-dashed border-amber-500 bg-amber-50/60 focus:ring-amber-200'
                                          : 'border-sky-300 focus:ring-[#005AAB]'
                                      }`}
                                    />
                                    <span className="text-xs font-semibold text-slate-400 absolute right-3 top-1/2 -translate-y-1/2">
                                      {ind.unit_label}
                                    </span>
                                  </div>
                                )}
                                {verError && (
                                  <p className="text-[11px] font-medium text-rose-600 mt-1">
                                    {verError}
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Skor Akhir & Kategori Hasil Audit (Sesuai, OB, KTS Ringan, KTS Berat) */}
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                              {/* Skor Akhir */}
                              <div className="md:col-span-5 bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-bold text-slate-700">
                                    Skor Mutu (1,00 – 4,00)
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      updateIndicatorScore(ind.id, (prev) => {
                                        const nextOverride = !prev.is_manual_override;
                                        return {
                                          ...prev,
                                          is_manual_override: nextOverride,
                                          final_score: nextOverride
                                            ? prev.final_score
                                            : computedAuditor.score
                                        };
                                      });
                                    }}
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#005AAB] hover:underline cursor-pointer"
                                  >
                                    {rec.is_manual_override ? (
                                      <>
                                        <Unlock className="w-3 h-3" />
                                        <span>Kembalikan ke Otomatis</span>
                                      </>
                                    ) : (
                                      <>
                                        <Lock className="w-3 h-3" />
                                        <span>Ubah Manual?</span>
                                      </>
                                    )}
                                  </button>
                                </div>

                                <div className="flex items-center gap-3">
                                  <select
                                    disabled={!rec.is_manual_override}
                                    value={rec.final_score.toFixed(2)}
                                    onChange={(e) => {
                                      const s = Number(e.target.value);
                                      updateIndicatorScore(ind.id, (prev) => ({
                                        ...prev,
                                        final_score: s
                                      }));
                                    }}
                                    className={`text-sm font-extrabold rounded-lg px-3 py-2 border ${
                                      rec.is_manual_override
                                        ? 'bg-white border-amber-400 text-slate-900 cursor-pointer'
                                        : 'bg-slate-100 border-slate-200 text-slate-700 cursor-not-allowed'
                                    }`}
                                  >
                                    <option value="4.00">4,00 (Sangat Baik)</option>
                                    <option value="3.50">3,50 (Baik Sekali)</option>
                                    <option value="3.00">3,00 (Baik)</option>
                                    <option value="2.50">2,50 (Cukup Baik)</option>
                                    <option value="2.00">2,00 (Cukup)</option>
                                    <option value="1.50">1,50 (Kurang)</option>
                                    <option value="1.00">1,00 (Sangat Kurang)</option>
                                  </select>

                                  <div className="text-xs">
                                    <p className="font-bold text-slate-800">
                                      {computedAuditor.gradeLabel}
                                    </p>
                                    <p className="text-[11px] text-slate-500">
                                      {rec.is_manual_override
                                        ? 'Penyesuaian Auditor'
                                        : 'Otomatis sesuai panduan'}
                                    </p>
                                  </div>
                                </div>
                              </div>

                              {/* Kategori Hasil Pemeriksaan dengan Penjelasan Lengkap */}
                              <div className="md:col-span-7 space-y-2">
                                <div className="flex items-center justify-between">
                                  <label className="text-xs font-bold text-slate-700">
                                    Kategori Hasil Pemeriksaan
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() => setShowGlossaryModal(true)}
                                    className="text-[11px] font-semibold text-[#005AAB] hover:underline flex items-center gap-1 cursor-pointer"
                                  >
                                    <HelpCircle className="w-3 h-3" />
                                    <span>Bandingkan Keempat Kategori</span>
                                  </button>
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                  {FINDING_OPTIONS.map((opt) => {
                                    const active = rec.finding_type === opt.value;
                                    return (
                                      <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => {
                                          updateIndicatorScore(ind.id, (prev) => ({
                                            ...prev,
                                            finding_type: opt.value
                                          }));
                                          setValidationErrors((prev) => {
                                            const copy = { ...prev };
                                            delete copy[`notes_${ind.id}`];
                                            return copy;
                                          });
                                        }}
                                        className={`p-2 rounded-lg border text-left transition-all flex items-center gap-2 cursor-pointer ${
                                          active
                                            ? `${opt.badgeClass} ring-2 ring-offset-1 ring-slate-400/50 font-bold`
                                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 font-medium'
                                        }`}
                                      >
                                        <span
                                          className={`w-2.5 h-2.5 rounded-full shrink-0 ${opt.dotColor}`}
                                        />
                                        <span className="text-[11px] leading-tight">
                                          {opt.shortLabel}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>

                                {/* Kotak Penjelasan Kategori Terpilih dalam Bahasa Sehari-hari */}
                                <div
                                  className={`p-2.5 rounded-lg border text-xs leading-relaxed ${activeFindingMeta.badgeClass}`}
                                >
                                  <p className="font-bold">
                                    {activeFindingMeta.plainTitle} ({activeFindingMeta.shortLabel}):
                                  </p>
                                  <p className="mt-0.5 text-[11px]">
                                    {activeFindingMeta.description}{' '}
                                    <strong>{activeFindingMeta.actionRequired}</strong>
                                  </p>
                                </div>
                              </div>
                            </div>

                            {/* Catatan Pemeriksaan Auditor */}
                            <div className="space-y-1.5">
                              <label className="block text-xs font-bold text-slate-700">
                                Catatan Hasil Pemeriksaan & Rekomendasi Auditor{' '}
                                {rec.finding_type !== 'SESUAI' && (
                                  <span className="text-rose-600">* (Wajib diisi)</span>
                                )}
                              </label>
                              <textarea
                                rows={2}
                                value={rec.auditor_notes}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  updateIndicatorScore(ind.id, (prev) => ({
                                    ...prev,
                                    auditor_notes: val
                                  }));
                                }}
                                placeholder="Tuliskan catatan hasil verifikasi dokumen, temuan lapangan, atau saran perbaikan..."
                                className={`w-full text-xs leading-relaxed rounded-xl p-3 border focus:outline-none focus:ring-2 ${
                                  notesError
                                    ? 'border-rose-500 bg-rose-50/40 focus:ring-rose-200'
                                    : rec.finding_type !== 'SESUAI' &&
                                      (!rec.auditor_notes || rec.auditor_notes.trim().length < 10)
                                    ? 'border-dashed border-amber-500 bg-amber-50/50 focus:ring-amber-200'
                                    : 'border-slate-300 bg-white focus:ring-[#005AAB]/30 focus:border-[#005AAB]'
                                }`}
                              />
                              {notesError && (
                                <p className="text-xs font-medium text-rose-600 flex items-center gap-1">
                                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                  <span>{notesError}</span>
                                </p>
                              )}
                            </div>

                            {/* BLOK C: KEMBALIKAN KE AUDITEE UNTUK REVISI */}
                            <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-300 space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-extrabold text-amber-950 flex items-center gap-1.5">
                                  <RotateCcw className="w-4 h-4 text-amber-700" />
                                  <span>
                                    Ada Data / Bukti yang Kurang? Kembalikan ke Auditee
                                  </span>
                                </span>
                                {rec.revision_requested && (
                                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-300">
                                    Status: Menunggu Perbaikan Auditee
                                  </span>
                                )}
                              </div>

                              <p className="text-[11px] text-amber-900 leading-relaxed">
                                Jika isian atau bukti dukung Auditee kurang lengkap, tuliskan catatan kekurangannya di bawah ini lalu klik tombol untuk membuka kembali akses edit bagi Auditee.
                              </p>

                              <div className="flex flex-col sm:flex-row gap-2">
                                <input
                                  type="text"
                                  value={
                                    revisionDraftByInd[ind.id] ?? rec.revision_instruction ?? ''
                                  }
                                  onChange={(e) =>
                                    setRevisionDraftByInd((prev) => ({
                                      ...prev,
                                      [ind.id]: e.target.value
                                    }))
                                  }
                                  placeholder="Tulis catatan kekurangan (misal: Mohon unggah SK yang sudah ditandatangani Dekan)..."
                                  className="flex-1 text-xs bg-white border border-amber-300 rounded-lg px-3 py-2 focus:outline-none focus:border-amber-600"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleRequestRevisionFromAuditee(ind.id)}
                                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white transition-colors cursor-pointer shrink-0"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  <span>Minta Perbaikan ke Auditee</span>
                                </button>
                              </div>

                              {revError && (
                                <p className="text-xs font-medium text-rose-600 flex items-center gap-1">
                                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                  <span>{revError}</span>
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* ===================================================== */}
                      {/* TAMPILAN 3: KHUSUS EVALUATOR                          */}
                      {/* (Melihat Data Auditee & Auditor HANYA BACA +          */}
                      {/*  Menilai Rekomendasi Mutu Berkelanjutan Form 2B)      */}
                      {/* ===================================================== */}
                      {roleMode === 'EVALUATOR' && (
                        <div className="p-4 sm:p-5 space-y-5">
                          {/* Ringkasan Hanya Baca: Data Auditee + Hasil Tim Auditor */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {/* Kolom 1: Data Auditee (Read-Only) */}
                            <div className="p-3.5 rounded-xl bg-slate-100/90 border border-slate-300 space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-extrabold uppercase text-slate-700 flex items-center gap-1">
                                  <Lock className="w-3 h-3 text-slate-500" />
                                  <span>Laporan Auditee (Hanya Baca)</span>
                                </span>
                              </div>
                              <p className="text-sm font-extrabold text-slate-900">
                                Capaian:{' '}
                                {rec.auditee_submitted_value === ''
                                  ? 'Belum diisi'
                                  : `${rec.auditee_submitted_value} ${ind.unit_label}`}
                              </p>
                              <p className="text-xs text-slate-600 leading-relaxed">
                                {rec.auditee_narrative || 'Tidak ada keterangan unit.'}
                              </p>
                              <div className="pt-1 flex flex-wrap gap-1.5">
                                {rec.evidences.map((ev) => (
                                  <button
                                    key={ev.id}
                                    type="button"
                                    onClick={() => setPreviewDoc(ev)}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white text-[11px] font-semibold text-[#005AAB] border border-slate-300 cursor-pointer"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                    <span className="truncate max-w-[160px]">{ev.title}</span>
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Kolom 2: Hasil Pemeriksaan Tim Auditor (Read-Only) */}
                            <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-extrabold uppercase text-indigo-900 flex items-center gap-1">
                                  <Lock className="w-3 h-3 text-indigo-600" />
                                  <span>Hasil Tim Auditor (Hanya Baca)</span>
                                </span>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded border ${activeFindingMeta.badgeClass}`}
                                >
                                  {activeFindingMeta.shortLabel}
                                </span>
                              </div>
                              <p className="text-sm font-extrabold text-indigo-950">
                                Nilai Terverifikasi:{' '}
                                {rec.auditor_verified_value === ''
                                  ? '-'
                                  : `${rec.auditor_verified_value} ${ind.unit_label}`}{' '}
                                • Skor: {rec.final_score.toFixed(2)}
                              </p>
                              <p className="text-xs text-slate-700 leading-relaxed">
                                {rec.auditor_notes || (
                                  <span className="italic text-slate-400">
                                    Belum ada catatan dari Tim Auditor.
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>

                          {/* Panel Keputusan Evaluator (Editable) */}
                          <div className="p-4 rounded-xl bg-purple-50/70 border border-purple-200 space-y-3">
                            <h4 className="text-xs font-extrabold uppercase tracking-wider text-purple-950">
                              Keputusan & Rekomendasi Evaluator (Form 2B)
                            </h4>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                  Status Keputusan Evaluasi
                                </label>
                                <select
                                  value={rec.evaluator_decision}
                                  onChange={(e) =>
                                    updateIndicatorScore(ind.id, (prev) => ({
                                      ...prev,
                                      evaluator_decision: e.target
                                        .value as AmiScoreRecord['evaluator_decision']
                                    }))
                                  }
                                  className="w-full text-xs font-bold bg-white border border-purple-300 rounded-lg px-3 py-2 text-slate-800"
                                >
                                  <option value="BELUM_DIEVALUASI">-- Pilih Keputusan --</option>
                                  <option value="DISETUJUI">
                                    Disetujui — Hasil Audit Sah & Diterima
                                  </option>
                                  <option value="PERLU_PEMANTAUAN">
                                    Perlu Pemantauan Khusus Pimpinan ITB
                                  </option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                  Catatan / Arahan Peningkatan Mutu Institusi
                                </label>
                                <input
                                  type="text"
                                  value={rec.evaluator_notes}
                                  onChange={(e) =>
                                    updateIndicatorScore(ind.id, (prev) => ({
                                      ...prev,
                                      evaluator_notes: e.target.value
                                    }))
                                  }
                                  placeholder="Tuliskan arahan kebijakan atau dukungan institusi..."
                                  className="w-full text-xs bg-white border border-purple-300 rounded-lg px-3 py-2"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* ===================================================== */}
                      {/* TAMPILAN 4: KHUSUS ADMIN SPM (Panduan Rubrik & API)   */}
                      {/* ===================================================== */}
                      {roleMode === 'ADMIN_SPM' && (
                        <div className="p-4 sm:p-5 space-y-4">
                          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-slate-800">
                                  Tarik Data Otomatis dari Sistem ITB
                                </span>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                    ind.field.is_auto
                                      ? 'bg-teal-100 text-teal-800'
                                      : 'bg-slate-200 text-slate-600'
                                  }`}
                                >
                                  {ind.field.is_auto ? 'AKTIF' : 'NON-AKTIF (MANUAL)'}
                                </span>
                              </div>
                              {ind.field.is_auto && (
                                <p className="text-xs font-mono text-slate-600 mt-1">
                                  Sumber: {ind.field.api_system_name} ({ind.field.api_source_endpoint})
                                </p>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => toggleIndicatorAutoApi(ind.id)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer shrink-0 ${
                                ind.field.is_auto
                                  ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                                  : 'bg-[#005AAB] border-[#005AAB] text-white hover:bg-[#004488]'
                              }`}
                            >
                              {ind.field.is_auto
                                ? 'Ubah ke Isian Manual'
                                : 'Aktifkan Tarik Data Otomatis'}
                            </button>
                          </div>

                          {ind.field.thresholds.length > 0 ? (
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <h4 className="text-xs font-bold text-slate-700">
                                  Panduan Rentang Nilai ke Skor Mutu (1,00 – 4,00)
                                </h4>
                                <span className="text-[11px] text-slate-500">
                                  Ubah batas angka untuk menyesuaikan rubrik tahun berjalan
                                </span>
                              </div>

                              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                                <table className="w-full text-xs text-left">
                                  <thead className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200">
                                    <tr>
                                      <th className="px-3 py-2">Kategori Nilai</th>
                                      <th className="px-3 py-2">Batas Bawah</th>
                                      <th className="px-3 py-2">Batas Atas</th>
                                      <th className="px-3 py-2">Skor Konversi</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {ind.field.thresholds.map((th) => (
                                      <tr key={th.id} className="hover:bg-slate-50/70">
                                        <td className="px-3 py-2 font-semibold text-slate-800">
                                          {th.grade_label}
                                        </td>
                                        <td className="px-3 py-2">
                                          <input
                                            type="number"
                                            step="0.01"
                                            value={th.min_value}
                                            onChange={(e) =>
                                              updateThresholdRow(
                                                ind.id,
                                                th.id,
                                                'min_value',
                                                Number(e.target.value)
                                              )
                                            }
                                            className="w-24 px-2 py-1 border border-slate-300 rounded text-xs font-bold"
                                          />
                                        </td>
                                        <td className="px-3 py-2">
                                          <input
                                            type="number"
                                            step="0.01"
                                            value={th.max_value}
                                            onChange={(e) =>
                                              updateThresholdRow(
                                                ind.id,
                                                th.id,
                                                'max_value',
                                                Number(e.target.value)
                                              )
                                            }
                                            className="w-24 px-2 py-1 border border-slate-300 rounded text-xs font-bold"
                                          />
                                        </td>
                                        <td className="px-3 py-2">
                                          <span className="inline-block px-2.5 py-0.5 rounded-md font-extrabold bg-sky-50 text-[#005AAB] border border-sky-200">
                                            {th.score.toFixed(2)}
                                          </span>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-2">
                              <h4 className="text-xs font-bold text-slate-700">
                                Daftar Pilihan Jawaban & Skor
                              </h4>
                              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                                {ind.field.options?.map((opt) => (
                                  <div
                                    key={opt.id}
                                    className="p-2.5 bg-white flex items-center justify-between gap-3 text-xs"
                                  >
                                    <span className="text-slate-700">{opt.label}</span>
                                    <span className="px-2.5 py-0.5 rounded bg-sky-50 text-[#005AAB] font-extrabold shrink-0">
                                      Skor {opt.score_value.toFixed(2)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* ============================================================= */}
              {/* FOOTER TOMBOL SIMPAN & KIRIM                                  */}
              {/* ============================================================= */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">Keterangan:</span>{' '}
                  {roleMode === 'AUDITEE' &&
                    (isSubmissionWindowOpen
                      ? 'Isian dapat diubah kembali selama batas waktu pengisian belum ditutup.'
                      : 'Hanya butir dengan permintaan perbaikan Auditor yang dapat dikirim ulang.')}
                  {roleMode === 'AUDITOR' &&
                    'Pastikan angka pemeriksaan dan kategori hasil sudah sesuai sebelum disahkan.'}
                  {roleMode === 'EVALUATOR' &&
                    'Keputusan Evaluator akan menjadi dasar rekomendasi akhir SPMI ITB.'}
                  {roleMode === 'ADMIN_SPM' &&
                    'Perubahan rubrik berlaku untuk siklus berjalan.'}
                </div>

                <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => handleValidateAndSave(true)}
                    disabled={isSaving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 transition-colors cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Simpan Draf</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleValidateAndSave(false)}
                    disabled={isSaving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#005AAB] hover:bg-[#004488] text-white shadow-sm transition-colors cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      {isSaving
                        ? 'Menyimpan...'
                        : roleMode === 'AUDITEE'
                        ? activeEntry.item.indicators.some(
                            (i) => i.scoresByUnit[selectedUnitId]?.revision_requested
                          )
                          ? 'Kirim Hasil Perbaikan'
                        : 'Kirim Isian Auditee'
                        : roleMode === 'AUDITOR'
                        ? 'Sahkan Hasil Pemeriksaan'
                        : roleMode === 'EVALUATOR'
                        ? 'Simpan Keputusan Evaluator'
                        : 'Terbitkan Panduan Skor'}
                    </span>
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </main>

      {/* ===================================================================== */}
      {/* MODAL 1: PANDUAN ISTILAH & PENJELASAN KATEGORI HASIL AUDIT            */}
      {/* ===================================================================== */}
      {showGlossaryModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[88vh]">
            <div className="px-5 py-4 bg-[#004488] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-sky-200" />
                <h3 className="text-sm sm:text-base font-bold">
                  Panduan Istilah & Kategori Hasil Audit Mutu Internal (AMI) ITB
                </h3>
              </div>
              <button
                onClick={() => setShowGlossaryModal(false)}
                className="text-sky-200 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-6">
              {/* Bagian 1: 4 Kategori Hasil Pemeriksaan */}
              <div className="space-y-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#005AAB] border-b border-slate-200 pb-1.5">
                  1. Penjelasan 4 Kategori Hasil Pemeriksaan (Sesuai, OB, KTS Ringan, KTS Berat)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {FINDING_OPTIONS.map((f) => (
                    <div
                      key={f.value}
                      className={`p-3.5 rounded-xl border space-y-1.5 ${f.badgeClass}`}
                    >
                      <div className="flex items-center gap-2">
                        <span className={`w-3 h-3 rounded-full ${f.dotColor}`} />
                        <span className="text-xs font-extrabold">{f.shortLabel}</span>
                      </div>
                      <p className="text-xs font-bold">{f.plainTitle}</p>
                      <p className="text-[11px] leading-relaxed opacity-95">{f.description}</p>
                      <p className="text-[11px] font-bold pt-1 border-t border-current/15">
                        Tindak Lanjut: {f.actionRequired}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bagian 2: Kamus Istilah Umum */}
              <div className="space-y-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#005AAB] border-b border-slate-200 pb-1.5">
                  2. Padanan Istilah Audit ke Bahasa Sehari-hari
                </h4>
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                  {GLOSSARY_TERMS.map((g, index) => (
                    <div key={index} className="p-3 bg-white hover:bg-slate-50 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold">
                          {g.term}
                        </span>
                        <span className="text-slate-400">→</span>
                        <span className="font-extrabold text-[#005AAB]">{g.commonName}</span>
                      </div>
                      <p className="text-slate-600 mt-1 leading-relaxed">{g.explanation}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
              <button
                onClick={() => setShowGlossaryModal(false)}
                className="px-4 py-1.5 rounded-lg text-xs font-bold bg-[#005AAB] text-white hover:bg-[#004488] cursor-pointer"
              >
                Saya Mengerti
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: PRATINJAU DOKUMEN BUKTI DUKUNG                               */}
      {/* ===================================================================== */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#005AAB]" />
                <h3 className="text-sm font-bold text-slate-900">
                  Pratinjau Dokumen Bukti Dukung
                </h3>
              </div>
              <button
                onClick={() => setPreviewDoc(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200/80 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#005AAB] text-white">
                  {previewDoc.doc_type}
                </span>
                <h4 className="text-sm font-bold text-slate-900">{previewDoc.title}</h4>
                <p className="text-xs font-mono text-slate-600 break-all">{previewDoc.url}</p>
                <p className="text-[11px] text-slate-500">
                  Diunggah oleh Auditee ({selectedUnit.code}) • {previewDoc.uploaded_at}
                </p>
              </div>

              <div className="h-40 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center text-center p-4">
                <ShieldCheck className="w-9 h-9 text-slate-400 mb-2" />
                <p className="text-xs font-semibold text-slate-700">
                  Terhubung dengan Penyimpanan Dokumen & SSO ITB
                </p>
                <p className="text-[11px] text-slate-500 mt-1 max-w-xs">
                  Berkas PDF atau tautan laporan sistem ITB dapat dibuka langsung dari jendela ini tanpa meninggalkan halaman audit.
                </p>
              </div>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setPreviewDoc(null)}
                className="px-4 py-1.5 rounded-lg text-xs font-bold bg-[#005AAB] text-white hover:bg-[#004488] cursor-pointer"
              >
                Tutup Pratinjau
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 3: STRUKTUR DATA TEKNIS (KHUSUS ADMIN SPM)                      */}
      {/* ===================================================================== */}
      {showDevModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 text-slate-100 rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-700 overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-800 border-b border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Code2 className="w-4 h-4 text-sky-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300">
                  Struktur Data Sistem (JSONB & Database PostgreSQL)
                </h3>
              </div>
              <button
                onClick={() => setShowDevModal(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3 max-h-[75vh] overflow-y-auto">
              <p className="text-xs text-slate-300 leading-relaxed">
                Struktur penyimpanan data untuk butir <strong>{activeEntry?.item.code}</strong>:
              </p>

              <pre className="text-[11px] font-mono bg-slate-950 text-emerald-300 p-4 rounded-xl border border-slate-800 overflow-x-auto leading-relaxed">
                {generatedJsonbPreview}
              </pre>
            </div>

            <div className="px-5 py-3 bg-slate-800 border-t border-slate-700 flex justify-end">
              <button
                onClick={() => setShowDevModal(false)}
                className="px-4 py-1.5 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}