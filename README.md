# 📄 Dokutrace Maker

> **Aplikasi web SaaS untuk men-generate dan mengelola backdated documents (dokumen pendahulu) institusi pendidikan tinggi Indonesia.**

Dirancang khusus untuk Kampus, Fakultas, Program Studi, atau Lembaga/Unit Kerja yang membutuhkan pembuatan **Surat Undangan**, **Berita Acara**, dan **Daftar Hadir** secara konsisten dengan kalkulasi tanggal mundur otomatis (skip weekend) plus integrasi AI untuk generate isi dokumen dan daftar pemangku kepentingan.

![Dokutrace Maker](https://images.pexels.com/photos/32449388/pexels-photo-32449388.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=400&w=940)

---

## ✨ Fitur Utama

### 🗓️ Mesin Kalkulasi Tanggal Otomatis
- Input: **Nama Kegiatan** + **Tanggal Final**
- Sistem otomatis menghitung:
  - **Surat Undangan** = H-7 hari kerja dari Berita Acara
  - **Berita Acara** = H-3 hari kerja dari Tanggal Final
  - **Daftar Hadir** = Sama dengan Berita Acara
- Sabtu & Minggu otomatis di-skip

### 🤖 AI-Powered Content Generation (Gemini)
- **AI Stakeholder Generator** — Hasilkan daftar pemangku kepentingan relevan otomatis berdasarkan konteks kegiatan & institusi
- **AI Document Draft** — Generate isi dokumen lengkap (kop, perihal, body, tanda tangan) dalam HTML siap edit
- **"Sertakan Semua Unit"** toggle untuk rapat tingkat institusi (mengundang semua Fakultas + Lembaga + Unit Kerja sekaligus)
- Fallback template lokal otomatis aktif jika AI gagal

### ✏️ Rich Text Editor (TipTap)
- Penyuntingan langsung (inline editing) sebelum export
- Toolbar lengkap: **Bold / Italic / Underline**, Heading H1-H3, Bullet/Numbered list, Alignment (left/center/right/justify), Insert Image, Insert Table (dengan **column resizable**), Undo/Redo
- Edit data dinamis (tanggal, nama institusi, daftar stakeholder) langsung di dokumen

### 📤 Multi-Format Export
| Format | Tombol | Catatan |
|--------|--------|---------|
| **PDF** | Export PDF | Pakai html2pdf.js, bisa sisip kop surat |
| **Word (.doc)** | Export Word | Blob XML MS Word, otomatis bersihkan `<colgroup>` agar tidak error |
| **Markdown** | Copy as Markdown | Salin ke clipboard (bukan file download) |

### 🏛️ Struktur Institusi Dinamis (Multi-Tenant Friendly)
- **Multiple Fakultas** — Tambah berapapun jumlah fakultas, masing-masing dengan beberapa **Program Studi**
- **Org Units** (non-fakultas) — LPPM, LP3M, BAU, BAAK, UPT Perpustakaan, dll. dengan klasifikasi tipe (lembaga/biro/upt/unit)
- **Scope Selector** di Workspace untuk memilih konteks Fakultas + Prodi saat generate dokumen
- **Multiple Signers** — Penandatangan bisa lebih dari satu (Nama, Gelar, Jabatan, NIP)

### 🎨 Customizable Branding & Theme
- **Logo Upload** — Tampil di sidebar aplikasi
- **Kop Surat Upload** — Disisipkan di header dokumen saat export PDF/Word (toggle on/off)
- **Theme Color Customizer** — 3 warna utama (Primary, Secondary, Accent) yang bisa diubah lewat color picker
- **5 Preset Tema** siap pakai: Academic Blue, Forest Green, Royal Purple, Crimson, Slate Pro
- Diterapkan secara real-time via CSS Variables

### 🏷️ Tags & Pencarian
- Setiap dokumen bisa diberi **multi-tag** (mis. AMI, Monev, RTM, RAPIM)
- Tag tipe dokumen (Berita Acara / Daftar Hadir / Undangan) ditambahkan otomatis
- **Custom Tag Library** di Settings → muncul sebagai saran cepat di Workspace
- Pencarian di Riwayat: filter dropdown + quick-chip tag + full-text search (judul, kegiatan, nomor, tag)

### 📚 Template Library
- Simpan dokumen sebagai template untuk dipakai ulang
- Kategorisasi per jenis kegiatan (mis. AMI, Monev, Rapat Kerja)
- Filter per tipe dokumen
- Preview & one-click apply ke editor

### 🗂️ Document History & Management
- Semua dokumen yang pernah dibuat tersimpan otomatis
- Edit inline (rich text editor) dengan tag editor
- **Quick Duplicate** — duplikasi cepat untuk kegiatan serupa
- Hapus / Export ulang dari halaman riwayat

### 🔢 Auto-Numbering
- Format placeholder fleksibel: `{seq}/UN/{type}/{month_roman}/{year}`
- Contoh output: `001/UN/BA/III/2025`
- Sequence otomatis bertambah per tahun

### 🚀 Batch Generation
- Generate **3 dokumen sekaligus** (Surat Undangan + Berita Acara + Daftar Hadir) dengan satu klik
- Otomatis disimpan ke riwayat dengan `batch_id` yang menghubungkan
- Tanggal dikalkulasi sesuai linimasa H-7 / H-3

---

## 🛠️ Tech Stack

### Frontend
- **React 19** + Create React App (CRACO)
- **Tailwind CSS** + **shadcn/ui** components (Radix UI)
- **TipTap** v3 — Rich text editor (StarterKit, Table, Image, TextAlign, Underline, Color, Link)
- **lucide-react** — Icons (stroke-width 1.5-1.7 untuk kesan academic minimal)
- **react-router-dom** v7 — Routing
- **date-fns** — Date manipulation
- **html2pdf.js** — PDF export
- **turndown** — HTML → Markdown converter
- **sonner** — Toast notifications

### Backend
- **FastAPI** (Python 3.11)
- **MongoDB** + **motor** (async driver)
- **emergentintegrations** — Universal LLM wrapper untuk Gemini 2.5 Flash
- **Pydantic v2** — Data validation & serialization
- **python-dotenv** — Env management

### Design System
- **Font Heading**: Merriweather (serif) — untuk judul dokumen & app heading
- **Font Body**: Inter (sans-serif) — untuk UI body & form
- **Default Color**: Academic Professional (Blue `#1e40af` + Gold `#f59e0b`)
- **Layout**: Master-Detail split-pane (form kiri 420px + canvas kanan responsive)

---

## 📁 Struktur Project

```
/app/
├── backend/
│   ├── server.py              # FastAPI app dengan semua endpoint
│   ├── requirements.txt       # Python deps (motor, fastapi, emergentintegrations, dll)
│   ├── .env                   # MONGO_URL, DB_NAME, GEMINI_API_KEY, EMERGENT_LLM_KEY
│   └── tests/
│       ├── backend_test.py    # 18 tests iterasi 1
│       └── backend_test_v2.py # 8 tests iterasi 2 (tags, multi-fakultas)
│
├── frontend/
│   ├── public/
│   │   └── index.html         # Title: "Dokutrace Maker"
│   ├── src/
│   │   ├── App.js             # Main app + routing
│   │   ├── index.css          # CSS vars (theme colors) + TipTap styles
│   │   ├── components/
│   │   │   ├── Sidebar.jsx           # Logo + nav + footer kampus
│   │   │   ├── RichEditor.jsx        # TipTap editor wrapper
│   │   │   ├── EditorToolbar.jsx     # Format toolbar
│   │   │   ├── ExportToolbar.jsx     # PDF/Word/Copy MD buttons
│   │   │   ├── DateInput.jsx         # Manual + calendar date input
│   │   │   ├── TagInput.jsx          # Tag chip editor reusable
│   │   │   └── ui/                    # shadcn components
│   │   ├── pages/
│   │   │   ├── Workspace.jsx         # Form kiri + editor kanan
│   │   │   ├── History.jsx           # Riwayat dokumen
│   │   │   ├── Templates.jsx         # Template library
│   │   │   └── SettingsPage.jsx      # Institusi + tema + branding
│   │   └── lib/
│   │       ├── apiClient.js          # Axios client + API functions
│   │       ├── SettingsContext.jsx   # Global settings + theme application
│   │       └── exporters.js          # cleanHtmlForWord, copyMarkdown, exportPdf
│   ├── package.json
│   └── tailwind.config.js
│
├── design_guidelines.json     # Output design_agent — color palette, typography
└── memory/
    └── PRD.md                 # Product Requirements Doc
```

---

## 🔌 API Reference

Semua endpoint dimulai dengan prefix `/api`.

### Settings
| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| GET | `/api/settings` | Ambil settings (auto-create defaults jika belum ada) |
| PUT | `/api/settings` | Update settings (institusi, faculties, org_units, signers, theme, dll) |
| POST | `/api/settings/upload` | Upload logo atau letterhead (base64) |

### Documents
| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| GET | `/api/documents?document_type=&tag=&batch_id=` | List dokumen dengan filter |
| GET | `/api/documents/{id}` | Detail dokumen |
| POST | `/api/documents` | Buat dokumen baru |
| PUT | `/api/documents/{id}` | Update dokumen (content_html, tags, dll) |
| DELETE | `/api/documents/{id}` | Hapus dokumen |
| POST | `/api/documents/{id}/duplicate` | Duplikasi dokumen |
| GET | `/api/documents/next-number/{type}` | Auto-generate nomor dokumen |

### Templates
| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| GET | `/api/templates?document_type=` | List templates |
| POST | `/api/templates` | Buat template |
| DELETE | `/api/templates/{id}` | Hapus template |

### AI (Gemini)
| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| POST | `/api/ai/stakeholders` | Generate daftar pemangku kepentingan |
| POST | `/api/ai/draft` | Generate draft HTML untuk Undangan/BA/DH |

### Utility
| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| POST | `/api/calculate-dates` | Hitung 3 tanggal dokumen dari `final_date` |

---

## 🗄️ Database Schema (MongoDB)

### Collection: `settings` (single document)
```json
{
  "campus_name": "Universitas Contoh",
  "governance_level": "Program Studi",   // "Rektorat" | "Fakultas" | "Program Studi"
  "faculties": [
    {
      "id": "uuid",
      "name": "Fakultas Teknik",
      "study_programs": [
        { "id": "uuid", "name": "Teknik Informatika" }
      ]
    }
  ],
  "org_units": [
    { "id": "uuid", "name": "LPPM", "type": "lembaga" }
  ],
  "custom_tags": ["AMI", "Monev", "RTM"],
  "signers": [
    { "name": "Dr. Indra Surya Permana, MM., M.Kom.", "title": "Ketua Prodi", "nip": "" }
  ],
  "theme": { "primary": "#1e40af", "secondary": "#475569", "accent": "#f59e0b" },
  "logo_base64": "data:image/png;base64,...",
  "letterhead_base64": "data:image/png;base64,...",
  "language": "id",
  "document_number_format": "{seq}/UN/{type}/{month_roman}/{year}"
}
```

### Collection: `documents`
```json
{
  "id": "uuid",
  "title": "Audit Mutu Internal - Berita Acara",
  "event_name": "Audit Mutu Internal 2025",
  "document_type": "berita_acara",   // "undangan" | "berita_acara" | "daftar_hadir"
  "final_date": "2025-06-20",
  "calculated_date": "2025-06-17",
  "document_number": "001/UN/BA/VI/2025",
  "content_html": "<h2>BERITA ACARA</h2>...",
  "stakeholders": ["Dekan", "Kaprodi", ...],
  "tags": ["AMI", "Berita Acara"],
  "settings_snapshot": { ... },
  "batch_id": "batch-1234",   // null jika single
  "created_at": "ISO timestamp",
  "updated_at": "ISO timestamp"
}
```

### Collection: `templates`
```json
{
  "id": "uuid",
  "name": "Template AMI 2025",
  "description": "Template Berita Acara AMI",
  "document_type": "berita_acara",
  "content_html": "<h2>BERITA ACARA AMI</h2>...",
  "event_category": "AMI",
  "created_at": "ISO timestamp"
}
```

---

## 🚀 Setup & Development

### Prerequisites
- Node.js 18+, Yarn
- Python 3.11+
- MongoDB running locally atau cloud (Atlas)
- Gemini API Key (atau Emergent Universal LLM Key)

### Environment Variables

**`backend/.env`**
```bash
MONGO_URL="mongodb://localhost:27017"
DB_NAME="dokutrace_db"
CORS_ORIGINS="*"
GEMINI_API_KEY="AIza..."
EMERGENT_LLM_KEY="sk-emergent-..."     # opsional, fallback
```

**`frontend/.env`**
```bash
REACT_APP_BACKEND_URL=https://your-backend.example.com
```

### Install & Run

```bash
# Backend
cd backend
pip install -r requirements.txt
uvicorn server:app --host 0.0.0.0 --port 8001 --reload

# Frontend
cd frontend
yarn install
yarn start
```

Buka http://localhost:3000

### Run Tests

```bash
cd backend
pytest tests/ -v
```

---

## 📐 Logika Kalkulasi Tanggal

```python
def subtract_working_days(d: date, days: int) -> date:
    """Skip Sabtu & Minggu."""
    current = d
    while days > 0:
        current -= timedelta(days=1)
        if current.weekday() < 5:  # Mon-Fri
            days -= 1
    return current

# Aturan:
# Berita Acara & Daftar Hadir = H-3 working days dari final_date
# Surat Undangan = H-7 working days dari Berita Acara
```

**Contoh:**
- `final_date = 2025-06-20` (Jumat)
- → `berita_acara_date = 2025-06-17` (Selasa)  *(H-3 working days)*
- → `undangan_date = 2025-06-06` (Jumat)  *(H-7 working days dari BA)*

---

## 🧪 Test Coverage

| Iterasi | Backend Tests | Frontend Tests |
|---------|---------------|----------------|
| Iterasi 1 (MVP) | 18/18 ✅ | All critical flows ✅ |
| Iterasi 2 (Feedback) | 8/8 ✅ | All new flows ✅ |
| **Total** | **26/26 (100%)** | **100%** |

Hasil tes lengkap di `/app/test_reports/iteration_1.json` & `iteration_2.json`.

---

## 🎯 Roadmap

### ✅ Sudah Dirilis (v1.1)
- Core engine + AI + Multi-format export
- Multi-fakultas/prodi/unit kerja dinamis
- Tags & pencarian
- Manual date input
- Theme customization

### 🔜 Roadmap Berikutnya
- [ ] **Digital Signature Upload** — Per penandatangan, embed otomatis ke dokumen saat export
- [ ] **Built-in Template Bawaan** — AMI / Monev / RTM / RAPIM siap pakai out-of-the-box
- [ ] **Bulk Export ZIP** — Download banyak dokumen sekaligus
- [ ] **English Templates** — Versi internasional
- [ ] **Multi-tenant Auth** — Login per institusi (saat ini single-tenant)
- [ ] **Print Preview** — Preview WYSIWYG sebelum export PDF
- [ ] **Audit Log** — Versi history per dokumen (siapa edit kapan)

---

## ⚖️ Lisensi

© 2026 **bangjamz**. All rights reserved.

> *"Dokutrace Maker | copyright: bangjamz, 2026"*

---

## 🤝 Credits

- Dibangun dengan ❤️ menggunakan [Emergent](https://emergent.sh)
- Powered by Google Gemini 2.5 Flash
- UI components by [shadcn/ui](https://ui.shadcn.com)
- Rich text editor by [TipTap](https://tiptap.dev)
