# Dokutrace Maker - PRD

## Original Problem Statement
Build "Dokutrace Maker" - a dynamic SaaS web application for generating and managing backdated documents for Indonesian academic institutions (Campus/Faculty/Study Program), with inline editing.

## User Choices
- AI: Google Gemini 3.5 Flash (mapped to `gemini-2.5-flash` via emergentintegrations)
- Design: Academic Professional (Deep Blue #1e40af + Gold accent #f59e0b) with customizable colors
- Extra: Logo upload, Letterhead (kop surat) upload
- AI key: User-provided Gemini API key (stored in backend/.env)

## Tech Stack
- Backend: FastAPI + MongoDB (motor) + emergentintegrations (Gemini)
- Frontend: React 19 + Tailwind + shadcn/ui + TipTap (rich text editor) + react-router-dom
- Export: html2pdf.js (PDF), Blob/XML MS Word, turndown (Markdown)

## Implemented Features (Phase 1 - May 2026)
- [x] Settings management (institution, signers, theme colors, language, document number format)
- [x] Logo upload (sidebar) + Letterhead upload (embedded in PDF/Word export)
- [x] Date calculation engine (skip weekends; H-3 BA & DH, H-7 Undangan from BA)
- [x] AI stakeholder generator (Gemini) with fallback list
- [x] AI draft generator for all 3 document types with HTML output
- [x] Rich Text Editor (TipTap) with full toolbar: bold/italic/underline, H1-H3, lists, alignment, table, image, undo/redo
- [x] Document Type Tabs (Undangan / Berita Acara / Daftar Hadir)
- [x] Multi-format Export: PDF, Word (.doc), Markdown
- [x] Document History (search, filter, edit, delete, duplicate)
- [x] Template Library (save & reuse, categorized)
- [x] Batch Generate (create all 3 documents at once)
- [x] Auto-numbering (configurable format with seq/type/month_roman/year)
- [x] Quick duplicate
- [x] Customizable theme colors with 5 presets + color pickers
- [x] Multi-language setting (id/en)
- [x] Footer: "Dokutrace Maker | copyright: bangjamz, 2026"

## Routes
- `/` - Workspace (form + editor)
- `/history` - Document history
- `/templates` - Template library
- `/settings` - Institution & theme settings

## Backend API
- GET/PUT `/api/settings`, POST `/api/settings/upload`
- POST `/api/calculate-dates`
- POST `/api/ai/stakeholders`, POST `/api/ai/draft`
- CRUD `/api/documents` + `/api/documents/{id}/duplicate`, `/api/documents/next-number/{type}`
- CRUD `/api/templates`

## P1/P2 Backlog (Future)
- Digital signature image attachment per signer
- English document templates
- Multi-user authentication
- Document version history (track edits)
- Print preview with letterhead overlay
- Bulk export (ZIP)
