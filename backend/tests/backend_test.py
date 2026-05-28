"""Backend tests for Dokutrace Maker API."""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL")
if not BASE_URL:
    # Read from frontend/.env directly
    env_path = "/app/frontend/.env"
    with open(env_path) as f:
        for line in f:
            if line.startswith("REACT_APP_BACKEND_URL="):
                BASE_URL = line.split("=", 1)[1].strip()
                break
BASE_URL = BASE_URL.rstrip("/")


@pytest.fixture(scope="session")
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ============= Health =============
class TestHealth:
    def test_root(self, api):
        r = api.get(f"{BASE_URL}/api/")
        assert r.status_code == 200
        assert "Dokutrace" in r.json().get("message", "")


# ============= Date Calculation =============
class TestDateCalc:
    def test_calculate_dates_weekend_skip(self, api):
        # final_date 2025-06-20 Friday => BA = 2025-06-17 Tue, Undangan = 2025-06-06 Fri
        r = api.post(f"{BASE_URL}/api/calculate-dates", json={"final_date": "2025-06-20"})
        assert r.status_code == 200
        data = r.json()
        assert data["final_date"] == "2025-06-20"
        assert data["berita_acara_date"] == "2025-06-17"
        assert data["daftar_hadir_date"] == "2025-06-17"
        assert data["undangan_date"] == "2025-06-06"

    def test_calculate_dates_monday(self, api):
        # Monday 2025-06-23 -> BA H-3 working: Fri 20, Thu 19, Wed 18 => 2025-06-18
        r = api.post(f"{BASE_URL}/api/calculate-dates", json={"final_date": "2025-06-23"})
        assert r.status_code == 200
        d = r.json()
        assert d["berita_acara_date"] == "2025-06-18"


# ============= Settings =============
class TestSettings:
    def test_get_default_settings(self, api):
        r = api.get(f"{BASE_URL}/api/settings")
        assert r.status_code == 200
        d = r.json()
        assert "campus_name" in d
        assert "theme" in d
        assert "primary" in d["theme"]

    def test_update_settings(self, api):
        # Fetch current
        cur = api.get(f"{BASE_URL}/api/settings").json()
        cur["campus_name"] = "TEST_Universitas Pengujian"
        cur["faculty_name"] = "TEST_Fakultas Tes"
        r = api.put(f"{BASE_URL}/api/settings", json=cur)
        assert r.status_code == 200
        # Verify persistence
        r2 = api.get(f"{BASE_URL}/api/settings").json()
        assert r2["campus_name"] == "TEST_Universitas Pengujian"
        assert r2["faculty_name"] == "TEST_Fakultas Tes"

    def test_upload_logo(self, api):
        # Tiny 1x1 png base64
        tiny = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
        r = api.post(f"{BASE_URL}/api/settings/upload", json={"image_base64": tiny, "image_type": "logo"})
        assert r.status_code == 200
        assert r.json().get("success") is True
        # Verify
        s = api.get(f"{BASE_URL}/api/settings").json()
        assert s.get("logo_base64") == tiny


# ============= AI =============
class TestAI:
    def test_ai_stakeholders(self, api):
        r = api.post(
            f"{BASE_URL}/api/ai/stakeholders",
            json={
                "event_name": "Audit Mutu Internal",
                "faculty": "Fakultas Teknik",
                "study_program": "Teknik Informatika",
                "campus": "Universitas Contoh",
                "governance_level": "Program Studi",
                "count": 5,
            },
            timeout=60,
        )
        assert r.status_code == 200
        d = r.json()
        assert isinstance(d.get("stakeholders"), list)
        assert len(d["stakeholders"]) > 0

    def test_ai_draft_undangan(self, api):
        r = api.post(
            f"{BASE_URL}/api/ai/draft",
            json={
                "event_name": "Rapat Koordinasi",
                "document_type": "undangan",
                "final_date": "2025-06-20",
                "calculated_date": "2025-06-06",
                "stakeholders": ["Dekan", "Kaprodi"],
                "settings": {
                    "campus_name": "Universitas Contoh",
                    "faculty_name": "Fakultas Teknik",
                    "study_program": "Teknik Informatika",
                    "signers": [{"name": "Dr. X", "title": "Kaprodi", "nip": "12345"}],
                },
            },
            timeout=60,
        )
        assert r.status_code == 200
        d = r.json()
        assert "content_html" in d
        assert len(d["content_html"]) > 50


# ============= Documents CRUD =============
class TestDocuments:
    created_id = None

    def test_next_number(self, api):
        r = api.get(f"{BASE_URL}/api/documents/next-number/undangan")
        assert r.status_code == 200
        assert "number" in r.json()
        assert "sequence" in r.json()

    def test_create_document(self, api):
        payload = {
            "title": "TEST_Doc Undangan",
            "event_name": "TEST_Event",
            "document_type": "undangan",
            "final_date": "2025-06-20",
            "calculated_date": "2025-06-06",
            "document_number": "001/UND/TEST/VI/2025",
            "content_html": "<h2>TEST UNDANGAN</h2>",
            "stakeholders": ["Dekan"],
        }
        r = api.post(f"{BASE_URL}/api/documents", json=payload)
        assert r.status_code == 200
        d = r.json()
        assert d["title"] == "TEST_Doc Undangan"
        assert "id" in d
        TestDocuments.created_id = d["id"]

        # GET verify
        g = api.get(f"{BASE_URL}/api/documents/{d['id']}")
        assert g.status_code == 200
        assert g.json()["event_name"] == "TEST_Event"

    def test_list_documents(self, api):
        r = api.get(f"{BASE_URL}/api/documents")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_list_filter_by_type(self, api):
        r = api.get(f"{BASE_URL}/api/documents?document_type=undangan")
        assert r.status_code == 200
        for d in r.json():
            assert d["document_type"] == "undangan"

    def test_update_document(self, api):
        assert TestDocuments.created_id
        r = api.put(
            f"{BASE_URL}/api/documents/{TestDocuments.created_id}",
            json={"title": "TEST_Doc Updated", "content_html": "<p>updated</p>"},
        )
        assert r.status_code == 200
        assert r.json()["title"] == "TEST_Doc Updated"

    def test_duplicate_document(self, api):
        assert TestDocuments.created_id
        r = api.post(f"{BASE_URL}/api/documents/{TestDocuments.created_id}/duplicate")
        assert r.status_code == 200
        d = r.json()
        assert d["id"] != TestDocuments.created_id
        assert "(Copy)" in d["title"]
        # cleanup duplicate
        api.delete(f"{BASE_URL}/api/documents/{d['id']}")

    def test_delete_document(self, api):
        assert TestDocuments.created_id
        r = api.delete(f"{BASE_URL}/api/documents/{TestDocuments.created_id}")
        assert r.status_code == 200
        # 404 verify
        g = api.get(f"{BASE_URL}/api/documents/{TestDocuments.created_id}")
        assert g.status_code == 404


# ============= Templates =============
class TestTemplates:
    created_id = None

    def test_create_template(self, api):
        r = api.post(
            f"{BASE_URL}/api/templates",
            json={
                "name": "TEST_Template AMI",
                "description": "Test",
                "document_type": "undangan",
                "content_html": "<h2>TEST</h2>",
                "event_category": "AMI",
            },
        )
        assert r.status_code == 200
        d = r.json()
        TestTemplates.created_id = d["id"]
        assert d["name"] == "TEST_Template AMI"

    def test_list_templates(self, api):
        r = api.get(f"{BASE_URL}/api/templates")
        assert r.status_code == 200
        assert any(t["id"] == TestTemplates.created_id for t in r.json())

    def test_delete_template(self, api):
        assert TestTemplates.created_id
        r = api.delete(f"{BASE_URL}/api/templates/{TestTemplates.created_id}")
        assert r.status_code == 200
