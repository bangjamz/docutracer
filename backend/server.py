from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import base64
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone, date, timedelta
import json

from emergentintegrations.llm.chat import LlmChat, UserMessage


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

GEMINI_API_KEY = os.environ.get('GEMINI_API_KEY', '')
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

app = FastAPI(title="Dokutrace Maker API")
api_router = APIRouter(prefix="/api")


# ============================
# Models
# ============================

class Signer(BaseModel):
    name: str = "Dr. Indra Surya Permana, MM., M.Kom."
    title: str = "Ketua Program Studi"
    nip: str = ""
    signature_base64: Optional[str] = None  # Optional digital signature image


class StudyProgram(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str


class Faculty(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    study_programs: List[StudyProgram] = Field(default_factory=list)


class OrgUnit(BaseModel):
    """Non-faculty unit such as LPPM, Perpustakaan, Biro Akademik, etc."""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    type: str = "unit"  # e.g., "lembaga", "biro", "unit", "upt"


class ThemeColors(BaseModel):
    primary: str = "#1e40af"
    secondary: str = "#475569"
    accent: str = "#f59e0b"


class Settings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    campus_name: str = "Universitas Contoh"
    governance_level: Literal["Rektorat", "Fakultas", "Program Studi"] = "Program Studi"
    # Legacy single-string fields (kept for backwards compat / quick reference)
    faculty_name: str = "Fakultas Teknik"
    study_program: str = "Teknik Informatika"
    # New dynamic structure
    faculties: List[Faculty] = Field(default_factory=list)
    org_units: List[OrgUnit] = Field(default_factory=list)
    custom_tags: List[str] = Field(default_factory=list)  # User-customizable activity tags
    address: str = "Jl. Contoh No. 1, Kota Contoh"
    signers: List[Signer] = Field(default_factory=lambda: [Signer()])
    theme: ThemeColors = Field(default_factory=ThemeColors)
    logo_base64: Optional[str] = None
    letterhead_base64: Optional[str] = None
    language: Literal["id", "en"] = "id"
    document_number_format: str = "{seq}/UN/{type}/{month_roman}/{year}"
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class Document(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    event_name: str
    document_type: Literal["undangan", "berita_acara", "daftar_hadir"]
    final_date: str  # ISO format
    calculated_date: str  # ISO format - actual date for this document
    document_number: str = ""
    content_html: str = ""
    stakeholders: List[str] = Field(default_factory=list)
    tags: List[str] = Field(default_factory=list)  # Custom tags for filtering
    settings_snapshot: dict = Field(default_factory=dict)
    batch_id: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class DocumentCreate(BaseModel):
    title: str
    event_name: str
    document_type: Literal["undangan", "berita_acara", "daftar_hadir"]
    final_date: str
    calculated_date: str
    document_number: str = ""
    content_html: str = ""
    stakeholders: List[str] = Field(default_factory=list)
    tags: List[str] = Field(default_factory=list)
    settings_snapshot: dict = Field(default_factory=dict)
    batch_id: Optional[str] = None


class DocumentUpdate(BaseModel):
    title: Optional[str] = None
    event_name: Optional[str] = None
    content_html: Optional[str] = None
    document_number: Optional[str] = None
    stakeholders: Optional[List[str]] = None
    tags: Optional[List[str]] = None


class TemplateModel(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str = ""
    document_type: Literal["undangan", "berita_acara", "daftar_hadir"]
    content_html: str
    event_category: str = "general"  # AMI, Monev, Rapat, etc
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class TemplateCreate(BaseModel):
    name: str
    description: str = ""
    document_type: Literal["undangan", "berita_acara", "daftar_hadir"]
    content_html: str
    event_category: str = "general"


class DateCalcRequest(BaseModel):
    final_date: str  # ISO date


class StakeholderRequest(BaseModel):
    event_name: str
    faculty: str = ""
    study_program: str = ""
    campus: str = ""
    governance_level: str = "Program Studi"
    count: int = 10
    # Context: full institution org structure (for institution-wide events)
    faculties: List[dict] = Field(default_factory=list)
    org_units: List[dict] = Field(default_factory=list)
    include_all_units: bool = False  # If True, include all faculties+units in context


class AIDraftRequest(BaseModel):
    event_name: str
    document_type: Literal["undangan", "berita_acara", "daftar_hadir"]
    final_date: str
    calculated_date: str
    stakeholders: List[str] = Field(default_factory=list)
    settings: dict = Field(default_factory=dict)


class UploadRequest(BaseModel):
    image_base64: str
    image_type: Literal["logo", "letterhead"]


# ============================
# Date utility functions
# ============================

def parse_iso_date(s: str) -> date:
    """Parse ISO date string to date object."""
    if 'T' in s:
        return datetime.fromisoformat(s.replace('Z', '+00:00')).date()
    return date.fromisoformat(s)


def subtract_working_days(d: date, days: int) -> date:
    """Subtract working days (skip Sat/Sun)."""
    current = d
    while days > 0:
        current = current - timedelta(days=1)
        if current.weekday() < 5:  # 0-4 are Mon-Fri
            days -= 1
    return current


def calculate_document_dates(final_date_str: str) -> dict:
    """
    Calculate dates for all 3 documents.
    - Berita Acara & Daftar Hadir = H-3 working days from final date
    - Undangan = H-7 working days from Berita Acara date
    """
    final_d = parse_iso_date(final_date_str)
    berita_acara_d = subtract_working_days(final_d, 3)
    daftar_hadir_d = berita_acara_d  # same as berita acara
    undangan_d = subtract_working_days(berita_acara_d, 7)
    return {
        "final_date": final_d.isoformat(),
        "undangan_date": undangan_d.isoformat(),
        "berita_acara_date": berita_acara_d.isoformat(),
        "daftar_hadir_date": daftar_hadir_d.isoformat(),
    }


def month_to_roman(month: int) -> str:
    romans = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"]
    return romans[month - 1]


def format_indonesian_date(d: date) -> str:
    months_id = ["Januari", "Februari", "Maret", "April", "Mei", "Juni",
                 "Juli", "Agustus", "September", "Oktober", "November", "Desember"]
    return f"{d.day} {months_id[d.month - 1]} {d.year}"


# ============================
# AI Functions
# ============================

async def gemini_chat(system_message: str, user_message: str) -> str:
    """Call Gemini via emergentintegrations using user's Gemini API key."""
    api_key = GEMINI_API_KEY if GEMINI_API_KEY else EMERGENT_LLM_KEY
    session_id = f"dokutrace-{uuid.uuid4()}"

    chat = LlmChat(
        api_key=api_key,
        session_id=session_id,
        system_message=system_message,
    ).with_model("gemini", "gemini-2.5-flash")

    response = await chat.send_message(UserMessage(text=user_message))
    return response


# ============================
# Routes - General
# ============================

@api_router.get("/")
async def root():
    return {"message": "Dokutrace Maker API"}


@api_router.post("/calculate-dates")
async def calc_dates(req: DateCalcRequest):
    return calculate_document_dates(req.final_date)


# ============================
# Routes - Settings
# ============================

@api_router.get("/settings")
async def get_settings():
    doc = await db.settings.find_one({}, {"_id": 0})
    if not doc:
        default = Settings()
        await db.settings.insert_one(default.model_dump())
        return default.model_dump()
    return doc


@api_router.put("/settings")
async def update_settings(settings: Settings):
    settings.updated_at = datetime.now(timezone.utc).isoformat()
    data = settings.model_dump()
    await db.settings.update_one({}, {"$set": data}, upsert=True)
    return data


@api_router.post("/settings/upload")
async def upload_image(req: UploadRequest):
    """Upload logo or letterhead as base64."""
    field = "logo_base64" if req.image_type == "logo" else "letterhead_base64"
    await db.settings.update_one({}, {"$set": {field: req.image_base64}}, upsert=True)
    return {"success": True, "type": req.image_type}


# ============================
# Routes - AI
# ============================

@api_router.post("/ai/stakeholders")
async def ai_stakeholders(req: StakeholderRequest):
    """Generate list of relevant stakeholders for an event."""
    system_msg = (
        "Anda adalah ahli tata kelola institusi pendidikan tinggi Indonesia. "
        "Tugas Anda menghasilkan daftar pemangku kepentingan (stakeholder) yang relevan "
        "untuk sebuah kegiatan akademik. Berikan jawaban dalam format JSON array string."
    )

    # Build context based on include_all_units flag
    structure_text = ""
    if req.include_all_units:
        if req.faculties:
            fac_lines = []
            for f in req.faculties:
                fac_name = f.get("name", "")
                progs = f.get("study_programs", [])
                prog_names = ", ".join([p.get("name", "") for p in progs]) if progs else ""
                fac_lines.append(f"  - {fac_name}" + (f" (Prodi: {prog_names})" if prog_names else ""))
            structure_text += "\nFakultas yang harus diundang:\n" + "\n".join(fac_lines)
        if req.org_units:
            unit_lines = [f"  - {u.get('name','')} ({u.get('type','unit')})" for u in req.org_units]
            structure_text += "\nUnit Kerja/Lembaga yang harus diundang:\n" + "\n".join(unit_lines)

    user_msg = (
        f"Kegiatan: {req.event_name}\n"
        f"Kampus: {req.campus}\n"
        f"Fakultas: {req.faculty}\n"
        f"Program Studi: {req.study_program}\n"
        f"Tingkat: {req.governance_level}\n"
        f"{structure_text}\n\n"
        f"Berikan {req.count} nama jabatan/pemangku kepentingan yang relevan untuk diundang. "
        f"{'Sertakan pejabat dari setiap fakultas dan unit kerja yang disebutkan di atas. ' if req.include_all_units else ''}"
        f"Format jawaban HANYA sebagai JSON array string seperti: "
        f'["Dekan Fakultas Teknik", "Ketua Program Studi Teknik Informatika", ...]. '
        f"Tidak perlu penjelasan lain."
    )
    try:
        response = await gemini_chat(system_msg, user_msg)
        # Try to extract JSON array
        text = response.strip()
        # remove markdown code fences
        if text.startswith("```"):
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
            text = text.strip()
        if text.endswith("```"):
            text = text[:-3].strip()
        stakeholders = json.loads(text)
        if not isinstance(stakeholders, list):
            raise ValueError("Not a list")
        return {"stakeholders": stakeholders}
    except Exception as e:
        logger.error(f"AI stakeholders error: {e}")
        # Fallback list - smarter based on include_all_units
        fallback = []
        if req.include_all_units and (req.faculties or req.org_units):
            for f in req.faculties:
                fallback.append(f"Dekan {f.get('name','')}")
            for u in req.org_units:
                fallback.append(f"Ketua {u.get('name','')}")
        else:
            fallback = [
                f"Dekan {req.faculty}" if req.faculty else "Dekan Fakultas",
                f"Wakil Dekan I {req.faculty}" if req.faculty else "Wakil Dekan I",
                f"Wakil Dekan II {req.faculty}" if req.faculty else "Wakil Dekan II",
                f"Ketua Program Studi {req.study_program}" if req.study_program else "Ketua Program Studi",
                f"Sekretaris Program Studi {req.study_program}" if req.study_program else "Sekretaris Program Studi",
                "Kepala Bagian Akademik",
                "Kepala Bagian Kemahasiswaan",
                "Koordinator Penjaminan Mutu",
                "Perwakilan Dosen",
                "Perwakilan Tenaga Kependidikan",
            ]
        return {"stakeholders": fallback[:max(req.count, len(fallback))], "fallback": True, "error": str(e)}


@api_router.post("/ai/draft")
async def ai_draft(req: AIDraftRequest):
    """Generate document draft content."""
    type_label = {
        "undangan": "Surat Undangan",
        "berita_acara": "Berita Acara",
        "daftar_hadir": "Daftar Hadir",
    }[req.document_type]

    settings_info = (
        f"Kampus: {req.settings.get('campus_name', '')}\n"
        f"Fakultas: {req.settings.get('faculty_name', '')}\n"
        f"Program Studi: {req.settings.get('study_program', '')}\n"
        f"Alamat: {req.settings.get('address', '')}\n"
    )

    system_msg = (
        "Anda adalah ahli tata naskah dinas resmi Indonesia. Buat konten dokumen formal "
        "dalam format HTML semantik yang siap diedit di rich text editor. Gunakan tag "
        "<h1>, <h2>, <p>, <table>, <ul>, <strong> sesuai kebutuhan. JANGAN gunakan inline style."
    )

    if req.document_type == "undangan":
        user_msg = (
            f"Buat draf Surat Undangan untuk kegiatan: {req.event_name}\n"
            f"Tanggal kegiatan: {req.final_date}\n"
            f"Tanggal surat: {req.calculated_date}\n"
            f"Pemangku kepentingan: {', '.join(req.stakeholders)}\n"
            f"{settings_info}\n"
            f"Format: kop surat (nama institusi), nomor surat placeholder, perihal, "
            f"kepada Yth (daftar nama), isi undangan (waktu, tempat, agenda), penutup, "
            f"tanda tangan. Output HANYA HTML konten body (tanpa <html> atau <body> wrapper)."
        )
    elif req.document_type == "berita_acara":
        user_msg = (
            f"Buat draf Berita Acara untuk kegiatan: {req.event_name}\n"
            f"Tanggal kegiatan/berita acara: {req.calculated_date}\n"
            f"Peserta hadir: {', '.join(req.stakeholders)}\n"
            f"{settings_info}\n"
            f"Format: judul BERITA ACARA, nomor placeholder, paragraf pembuka tentang "
            f"hari/tanggal/tempat, daftar peserta dalam <ul>, agenda dan hasil rapat, "
            f"penutup, tanda tangan. Output HANYA HTML konten body."
        )
    else:  # daftar_hadir
        rows = ""
        for i, s in enumerate(req.stakeholders, 1):
            rows += f"<tr><td>{i}</td><td>{s}</td><td>&nbsp;</td><td>&nbsp;</td></tr>"
        user_msg = (
            f"Buat draf Daftar Hadir untuk kegiatan: {req.event_name}\n"
            f"Tanggal: {req.calculated_date}\n"
            f"Peserta: {', '.join(req.stakeholders)}\n"
            f"{settings_info}\n"
            f"Format: judul DAFTAR HADIR, informasi kegiatan, tabel dengan kolom No, "
            f"Nama/Jabatan, Instansi, Tanda Tangan. Isi nama-nama peserta. "
            f"Output HANYA HTML konten body."
        )

    try:
        response = await gemini_chat(system_msg, user_msg)
        # Clean markdown code fences
        text = response.strip()
        if text.startswith("```"):
            text = text.split("```", 1)[1]
            if text.lower().startswith("html"):
                text = text[4:]
            text = text.strip()
        if text.endswith("```"):
            text = text[:-3].strip()
        return {"content_html": text, "type": req.document_type}
    except Exception as e:
        logger.error(f"AI draft error: {e}")
        # Fallback template
        fallback_html = generate_fallback_template(req, type_label)
        return {"content_html": fallback_html, "type": req.document_type, "fallback": True}


def generate_fallback_template(req: AIDraftRequest, type_label: str) -> str:
    """Generate fallback boilerplate when AI fails."""
    s = req.settings
    cal_date = parse_iso_date(req.calculated_date)
    final_date = parse_iso_date(req.final_date)
    cal_fmt = format_indonesian_date(cal_date)
    final_fmt = format_indonesian_date(final_date)

    institution = s.get('faculty_name') or s.get('campus_name', 'Institusi')
    prodi = s.get('study_program', '')

    stake_list = "".join([f"<li>Yth. {s}</li>" for s in req.stakeholders])
    stake_rows = "".join([
        f"<tr><td>{i+1}</td><td>{name}</td><td></td><td></td></tr>"
        for i, name in enumerate(req.stakeholders)
    ])

    if req.document_type == "undangan":
        return f"""
<h2 style="text-align:center"><strong>SURAT UNDANGAN</strong></h2>
<p style="text-align:center">Nomor: ___/UN/{prodi}/___/{cal_date.year}</p>
<br/>
<table style="width:100%;border:none"><tr>
<td style="width:120px;border:none">Perihal</td><td style="border:none">: Undangan {req.event_name}</td>
</tr><tr>
<td style="border:none">Tanggal</td><td style="border:none">: {cal_fmt}</td>
</tr></table>
<br/>
<p>Kepada Yth.</p>
<ul>{stake_list}</ul>
<p>di Tempat</p>
<br/>
<p>Dengan hormat,</p>
<p>Sehubungan dengan akan diadakannya kegiatan <strong>{req.event_name}</strong>, dengan ini kami mengundang Bapak/Ibu untuk hadir pada:</p>
<table style="margin-left:30px;border:none"><tr>
<td style="border:none">Hari/Tanggal</td><td style="border:none">: {final_fmt}</td>
</tr><tr>
<td style="border:none">Waktu</td><td style="border:none">: 09.00 WIB - selesai</td>
</tr><tr>
<td style="border:none">Tempat</td><td style="border:none">: Ruang Rapat {institution}</td>
</tr><tr>
<td style="border:none">Agenda</td><td style="border:none">: {req.event_name}</td>
</tr></table>
<br/>
<p>Demikian undangan ini disampaikan. Atas perhatian dan kehadirannya, kami ucapkan terima kasih.</p>
<br/><br/>
<p style="text-align:right">Hormat kami,</p>
<p style="text-align:right">{s.get('signers', [{}])[0].get('title', 'Ketua') if s.get('signers') else 'Ketua'}</p>
<br/><br/><br/>
<p style="text-align:right"><strong><u>{s.get('signers', [{}])[0].get('name', '') if s.get('signers') else ''}</u></strong></p>
<p style="text-align:right">NIP. {s.get('signers', [{}])[0].get('nip', '') if s.get('signers') else ''}</p>
""".strip()

    elif req.document_type == "berita_acara":
        return f"""
<h2 style="text-align:center"><strong>BERITA ACARA</strong></h2>
<h3 style="text-align:center">{req.event_name.upper()}</h3>
<p style="text-align:center">Nomor: ___/BA/{prodi}/___/{cal_date.year}</p>
<br/>
<p>Pada hari ini, {cal_fmt}, bertempat di {institution}, telah dilaksanakan kegiatan <strong>{req.event_name}</strong> yang dihadiri oleh:</p>
<ul>{stake_list}</ul>
<br/>
<p><strong>Agenda Kegiatan:</strong></p>
<ol>
<li>Pembukaan</li>
<li>Pembahasan {req.event_name}</li>
<li>Diskusi dan tanya jawab</li>
<li>Penutup</li>
</ol>
<br/>
<p><strong>Hasil dan Kesimpulan:</strong></p>
<p>[Isi dengan hasil pembahasan dan kesimpulan kegiatan]</p>
<br/>
<p>Demikian berita acara ini dibuat dengan sebenar-benarnya untuk dapat dipergunakan sebagaimana mestinya.</p>
<br/><br/>
<p style="text-align:right">{institution}, {cal_fmt}</p>
<p style="text-align:right">{s.get('signers', [{}])[0].get('title', 'Ketua') if s.get('signers') else 'Ketua'}</p>
<br/><br/><br/>
<p style="text-align:right"><strong><u>{s.get('signers', [{}])[0].get('name', '') if s.get('signers') else ''}</u></strong></p>
<p style="text-align:right">NIP. {s.get('signers', [{}])[0].get('nip', '') if s.get('signers') else ''}</p>
""".strip()

    else:  # daftar_hadir
        return f"""
<h2 style="text-align:center"><strong>DAFTAR HADIR</strong></h2>
<h3 style="text-align:center">{req.event_name.upper()}</h3>
<br/>
<table style="width:100%"><tr>
<td style="border:none;width:120px">Hari/Tanggal</td><td style="border:none">: {cal_fmt}</td>
</tr><tr>
<td style="border:none">Waktu</td><td style="border:none">: 09.00 WIB - selesai</td>
</tr><tr>
<td style="border:none">Tempat</td><td style="border:none">: {institution}</td>
</tr><tr>
<td style="border:none">Agenda</td><td style="border:none">: {req.event_name}</td>
</tr></table>
<br/>
<table style="width:100%;border-collapse:collapse" border="1">
<thead><tr style="background:#f1f5f9">
<th style="padding:8px">No</th>
<th style="padding:8px">Nama / Jabatan</th>
<th style="padding:8px">Instansi</th>
<th style="padding:8px">Tanda Tangan</th>
</tr></thead>
<tbody>{stake_rows}</tbody>
</table>
<br/><br/>
<p style="text-align:right">{institution}, {cal_fmt}</p>
<p style="text-align:right">{s.get('signers', [{}])[0].get('title', 'Ketua') if s.get('signers') else 'Ketua'}</p>
<br/><br/><br/>
<p style="text-align:right"><strong><u>{s.get('signers', [{}])[0].get('name', '') if s.get('signers') else ''}</u></strong></p>
<p style="text-align:right">NIP. {s.get('signers', [{}])[0].get('nip', '') if s.get('signers') else ''}</p>
""".strip()


# ============================
# Routes - Documents
# ============================

@api_router.get("/documents")
async def list_documents(
    document_type: Optional[str] = None,
    batch_id: Optional[str] = None,
    tag: Optional[str] = None,
):
    query = {}
    if document_type:
        query["document_type"] = document_type
    if batch_id:
        query["batch_id"] = batch_id
    if tag:
        query["tags"] = tag
    docs = await db.documents.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
    return docs


@api_router.get("/documents/{doc_id}")
async def get_document(doc_id: str):
    doc = await db.documents.find_one({"id": doc_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Document not found")
    return doc


@api_router.post("/documents")
async def create_document(req: DocumentCreate):
    doc = Document(**req.model_dump())
    await db.documents.insert_one(doc.model_dump())
    return doc.model_dump()


@api_router.put("/documents/{doc_id}")
async def update_document(doc_id: str, req: DocumentUpdate):
    update_data = {k: v for k, v in req.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.documents.update_one({"id": doc_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(404, "Document not found")
    doc = await db.documents.find_one({"id": doc_id}, {"_id": 0})
    return doc


@api_router.delete("/documents/{doc_id}")
async def delete_document(doc_id: str):
    result = await db.documents.delete_one({"id": doc_id})
    if result.deleted_count == 0:
        raise HTTPException(404, "Document not found")
    return {"success": True}


@api_router.post("/documents/{doc_id}/duplicate")
async def duplicate_document(doc_id: str):
    doc = await db.documents.find_one({"id": doc_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Document not found")
    doc["id"] = str(uuid.uuid4())
    doc["title"] = doc.get("title", "Untitled") + " (Copy)"
    doc["batch_id"] = None
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    doc["updated_at"] = doc["created_at"]
    await db.documents.insert_one(doc)
    doc.pop("_id", None)
    return doc


# ============================
# Routes - Auto-numbering
# ============================

@api_router.get("/documents/next-number/{document_type}")
async def next_number(document_type: str):
    """Get next sequential number for the year."""
    year = datetime.now(timezone.utc).year
    count = await db.documents.count_documents({
        "document_type": document_type,
        "created_at": {"$regex": f"^{year}"}
    })
    seq = count + 1
    settings_doc = await db.settings.find_one({}, {"_id": 0}) or {}
    fmt = settings_doc.get("document_number_format", "{seq}/UN/{type}/{month_roman}/{year}")
    type_short = {"undangan": "UND", "berita_acara": "BA", "daftar_hadir": "DH"}.get(document_type, "DOC")
    now = datetime.now(timezone.utc)
    number = fmt.format(
        seq=f"{seq:03d}",
        type=type_short,
        month_roman=month_to_roman(now.month),
        year=year,
    )
    return {"number": number, "sequence": seq}


# ============================
# Routes - Templates
# ============================

@api_router.get("/templates")
async def list_templates(document_type: Optional[str] = None):
    query = {}
    if document_type:
        query["document_type"] = document_type
    templates = await db.templates.find(query, {"_id": 0}).sort("created_at", -1).to_list(200)
    return templates


@api_router.post("/templates")
async def create_template(req: TemplateCreate):
    tpl = TemplateModel(**req.model_dump())
    await db.templates.insert_one(tpl.model_dump())
    return tpl.model_dump()


@api_router.delete("/templates/{tpl_id}")
async def delete_template(tpl_id: str):
    result = await db.templates.delete_one({"id": tpl_id})
    if result.deleted_count == 0:
        raise HTTPException(404, "Template not found")
    return {"success": True}


# ============================
# Setup
# ============================

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
