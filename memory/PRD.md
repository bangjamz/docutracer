# Dokutrace Maker — PRD

## Original Problem Statement
Bangun "Dokutrace Maker", aplikasi web SaaS untuk men-generate dan mengelola backdated documents (dokumen pendahulu) untuk institusi pendidikan tinggi Indonesia. Aplikasi fully customizable untuk tingkatan tata kelola (Kampus/Fakultas/Program Studi) dengan inline editing.

## User Personas
- **Staf Akademik / Sekretariat Prodi**: Membuat dokumen backdate (BA, Daftar Hadir, Undangan) untuk kegiatan AMI, Monev, rapat kerja, dll.
- **Admin Fakultas**: Mengelola template dokumen rutin & riwayat untuk audit.
- **Pimpinan Prodi**: Konfigurasi institusi, branding, penandatangan.

## Core Requirements (Static)
1. Generate 3 jenis dokumen: **Surat Undangan, Berita Acara, Daftar Hadir**
2. **Kalkulasi tanggal mundur skip weekend**: BA & Daftar Hadir = H-3 hari kerja dari tanggal final; Undangan = H-7 hari kerja dari BA
3. Fully customizable institution settings (kampus, fakultas, prodi, signers)
4. Inline rich-text editing (TipTap) dengan tabel, alignment, headings
5. Export Multi-format: PDF, Word (.doc), Markdown
6. AI Stakeholder generator via **Gemini 2.5 Flash** (user API key)
7. Color theme customization (primary/secondary/accent + preset palettes)
8. Logo upload (tampil di sidebar) + Kop Surat upload (disematkan saat export)
9. Footer: "Dokutrace Maker | copyright: bangjamz, 2026"

## Architecture
- **Backend**: FastAPI + MongoDB (motor async). All routes prefixed `/api`.
- **AI**: Gemini 2.5 Flash via `emergentintegrations` library
- **Frontend**: React + react-router-dom v7 + Tailwind + shadcn/ui
- **Editor**: TipTap with StarterKit, Table, Image, TextAlign, Underline, Color extensions
- **Export**: html2pdf.js (PDF), MS Word XML blob (.doc), turndown (.md)
- **Routes**: `/` Workspace, `/history`, `/templates`, `/settings`

## What's Implemented (2026-02-28)
### Backend Endpoints
- `GET/PUT /api/settings` — institution config + theme
- `POST /api/settings/upload` — logo/letterhead base64
- `POST /api/calculate-dates` — backdate calculation (weekend-skip)
- `POST /api/ai/stakeholders` — Gemini-powered stakeholder list (with fallback)
- `POST /api/ai/draft` — Gemini-powered Indonesian document HTML draft (with fallback boilerplate)
- `GET/POST/PUT/DELETE /api/documents` — full document CRUD
- `POST /api/documents/{id}/duplicate` — quick duplicate
- `GET /api/documents/next-number/{type}` — auto-numbering (format: 001/UN/TYPE/V/2025)
- `GET/POST/DELETE /api/templates` — template library

### Frontend Pages
- **Workspace**: split-pane (form left / canvas right), date timeline preview, AI stakeholder chip generator, TipTap editor with full toolbar (bold/italic/underline/H1-3/lists/alignment/tables/image/undo-redo), batch generate 3 docs, save-as-template, letterhead toggle, multi-format export buttons
- **Settings**: institution data, signers list (add/remove), branding upload, 5 preset color palettes + custom color pickers
- **History**: table with filter + search, edit/duplicate/delete actions, full-screen edit dialog
- **Templates**: card grid with category badges, filter/search/preview/delete

### Quality
- 100% backend test pass (18/18 pytest)
- 100% frontend critical flows verified
- Footer present on all pages
- All interactive elements have `data-testid`

## Prioritized Backlog
### P1 — High Value
- Digital signature image with placement on document
- Multi-language UI (i18n) labels (currently UI labels are Indonesian only)
- Atomic counter for document number to prevent race condition duplicates
- PDF preview before download

### P2 — Nice to Have
- User authentication (multi-user / per-user settings)
- Shared template marketplace between institutions
- Document approval workflow (draft → review → finalized)
- Email signed PDF to stakeholders directly
- CSV bulk import for stakeholders
- Document tagging system

## Known Minor Warnings (Non-blocking)
- TipTap "Duplicate extension names found" warning (StarterKit includes link/underline)
- Radix Dialog a11y warning re: missing DialogDescription
