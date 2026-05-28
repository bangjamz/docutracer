"""Backend tests for Dokutrace Maker Iteration 2 features.

Covers:
- Settings: faculties (nested study_programs), org_units, custom_tags
- Documents: tags field create/list filter/update
- AI: stakeholders with include_all_units=True
"""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL")
if not BASE_URL:
    with open("/app/frontend/.env") as f:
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


# ============= Settings new fields =============
class TestSettingsV2:
    def test_get_settings_has_new_fields(self, api):
        r = api.get(f"{BASE_URL}/api/settings")
        assert r.status_code == 200
        d = r.json()
        # new fields must exist (defaults to lists)
        assert "faculties" in d, "faculties field missing in GET /api/settings"
        assert "org_units" in d, "org_units field missing"
        assert "custom_tags" in d, "custom_tags field missing"
        assert isinstance(d["faculties"], list)
        assert isinstance(d["org_units"], list)
        assert isinstance(d["custom_tags"], list)

    def test_put_settings_persists_faculties_and_units_and_tags(self, api):
        cur = api.get(f"{BASE_URL}/api/settings").json()
        cur["faculties"] = [
            {
                "id": "fac-1",
                "name": "TEST_Fakultas Teknik",
                "study_programs": [
                    {"id": "p-1", "name": "TEST_Teknik Informatika"},
                    {"id": "p-2", "name": "TEST_Sistem Informasi"},
                ],
            },
            {
                "id": "fac-2",
                "name": "TEST_Fakultas Ekonomi",
                "study_programs": [{"id": "p-3", "name": "TEST_Akuntansi"}],
            },
        ]
        cur["org_units"] = [
            {"id": "u-1", "name": "TEST_LPPM", "type": "lembaga"},
            {"id": "u-2", "name": "TEST_Perpustakaan", "type": "upt"},
        ]
        cur["custom_tags"] = ["TEST_AMI", "TEST_Monev", "TEST_RTM"]

        r = api.put(f"{BASE_URL}/api/settings", json=cur)
        assert r.status_code == 200, f"PUT failed: {r.text}"

        # Verify persistence
        d = api.get(f"{BASE_URL}/api/settings").json()
        assert len(d["faculties"]) == 2
        fac = next(f for f in d["faculties"] if f["name"] == "TEST_Fakultas Teknik")
        prodi_names = [p["name"] for p in fac["study_programs"]]
        assert "TEST_Teknik Informatika" in prodi_names
        assert "TEST_Sistem Informasi" in prodi_names

        unit_names = [u["name"] for u in d["org_units"]]
        assert "TEST_LPPM" in unit_names
        assert "TEST_Perpustakaan" in unit_names
        # type persisted
        lppm = next(u for u in d["org_units"] if u["name"] == "TEST_LPPM")
        assert lppm["type"] == "lembaga"

        assert "TEST_AMI" in d["custom_tags"]
        assert "TEST_Monev" in d["custom_tags"]


# ============= AI stakeholders with include_all_units =============
class TestAIStakeholdersV2:
    def test_stakeholders_include_all_units(self, api):
        payload = {
            "event_name": "Rapat Tinjauan Manajemen",
            "campus": "Universitas Contoh",
            "faculty": "",
            "study_program": "",
            "governance_level": "Rektorat",
            "count": 8,
            "include_all_units": True,
            "faculties": [
                {
                    "name": "Fakultas Teknik",
                    "study_programs": [{"name": "Teknik Informatika"}],
                },
                {"name": "Fakultas Ekonomi", "study_programs": []},
            ],
            "org_units": [
                {"name": "LPPM", "type": "lembaga"},
                {"name": "Perpustakaan", "type": "upt"},
            ],
        }
        r = api.post(f"{BASE_URL}/api/ai/stakeholders", json=payload, timeout=60)
        assert r.status_code == 200, r.text
        d = r.json()
        stakeholders = d.get("stakeholders", [])
        assert isinstance(stakeholders, list)
        assert len(stakeholders) > 0
        # If fallback path was used, validate context was wired correctly
        if d.get("fallback"):
            joined = " | ".join(stakeholders)
            assert "Fakultas Teknik" in joined or "LPPM" in joined or "Perpustakaan" in joined


# ============= Documents with tags =============
class TestDocumentTags:
    created_id = None

    def test_create_document_with_tags(self, api):
        payload = {
            "title": "TEST_Doc Tagged",
            "event_name": "TEST_AMI Event",
            "document_type": "berita_acara",
            "final_date": "2025-06-20",
            "calculated_date": "2025-06-17",
            "content_html": "<p>x</p>",
            "stakeholders": ["Dekan"],
            "tags": ["AMI", "Monev"],
        }
        r = api.post(f"{BASE_URL}/api/documents", json=payload)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["tags"] == ["AMI", "Monev"]
        TestDocumentTags.created_id = d["id"]

        # GET verify persistence
        g = api.get(f"{BASE_URL}/api/documents/{d['id']}").json()
        assert "AMI" in g["tags"]
        assert "Monev" in g["tags"]

    def test_list_documents_filter_by_tag(self, api):
        assert TestDocumentTags.created_id
        r = api.get(f"{BASE_URL}/api/documents?tag=AMI")
        assert r.status_code == 200
        ids = [d["id"] for d in r.json()]
        assert TestDocumentTags.created_id in ids
        # all returned have AMI in tags
        for d in r.json():
            assert "AMI" in d.get("tags", [])

    def test_list_documents_filter_by_tag_no_match(self, api):
        r = api.get(f"{BASE_URL}/api/documents?tag=NONEXISTENT_TAG_XYZ_TEST")
        assert r.status_code == 200
        assert r.json() == [] or all(
            "NONEXISTENT_TAG_XYZ_TEST" in d.get("tags", []) for d in r.json()
        )

    def test_update_document_tags(self, api):
        assert TestDocumentTags.created_id
        r = api.put(
            f"{BASE_URL}/api/documents/{TestDocumentTags.created_id}",
            json={"tags": ["RTM", "RAPIM"]},
        )
        assert r.status_code == 200, r.text
        d = r.json()
        assert set(d["tags"]) == {"RTM", "RAPIM"}

        # GET verify
        g = api.get(f"{BASE_URL}/api/documents/{TestDocumentTags.created_id}").json()
        assert set(g["tags"]) == {"RTM", "RAPIM"}

    def test_cleanup(self, api):
        if TestDocumentTags.created_id:
            api.delete(f"{BASE_URL}/api/documents/{TestDocumentTags.created_id}")


# ============= Cleanup settings (restore-ish) =============
@pytest.fixture(scope="session", autouse=True)
def _cleanup_settings(api):
    yield
    # After all tests: clear TEST_ entries
    try:
        cur = api.get(f"{BASE_URL}/api/settings").json()
        cur["faculties"] = [f for f in cur.get("faculties", []) if not f.get("name", "").startswith("TEST_")]
        cur["org_units"] = [u for u in cur.get("org_units", []) if not u.get("name", "").startswith("TEST_")]
        cur["custom_tags"] = [t for t in cur.get("custom_tags", []) if not t.startswith("TEST_")]
        api.put(f"{BASE_URL}/api/settings", json=cur)
    except Exception:
        pass
