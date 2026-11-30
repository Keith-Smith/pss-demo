from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def test_healthz():
    res = client.get("/healthz")
    assert res.status_code == 200
    assert res.json() == {"status": "ok", "service": "pss-demo"}


def test_list_studies():
    res = client.get("/api/pss/studies")
    assert res.status_code == 200
    studies = res.json()
    assert len(studies) >= 3
    assert any(s["protocol_number"] == "CARD-2024-001" for s in studies)


def test_search_patients():
    empty_res = client.get("/api/pss/patients/search?q=")
    assert empty_res.status_code == 200
    assert empty_res.json() == []

    res = client.get("/api/pss/patients/search?q=John")
    assert res.status_code == 200
    data = res.json()
    assert len(data) >= 1
    assert any(p["first_name"] == "John" for p in data)


def test_create_patient_and_prescreening_workflow():
    # Create a patient
    patient_res = client.post(
        "/api/pss/patients",
        json={
            "first_name": "Alice",
            "last_name": "Tester",
            "mrn": 999001,
            "dob": "1990-04-10",
            "location": "Main Hospital",
            "source_referral": "Unit Test",
        },
    )
    assert patient_res.status_code == 200
    patient = patient_res.json()
    assert patient["mrn"] == 999001

    # Create prescreening
    pre_res = client.post(
        "/api/pss/prescreenings",
        json={
            "patient_id": patient["id"],
            "study_ids": [1],
            "notes": "Eligible per initial check",
        },
    )
    assert pre_res.status_code == 200
    records = pre_res.json()
    assert len(records) == 1
    record_id = records[0]["id"]
    assert records[0]["status"] == "Pending"

    # Update status
    patch_res = client.patch(
        f"/api/pss/prescreenings/{record_id}",
        json={"status": "Approved"},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "Approved"

    # Stats & Reports reflect update
    stats_res = client.get("/api/pss/stats")
    assert stats_res.status_code == 200
    assert stats_res.json()["screened"] >= 1

    reports_res = client.get("/api/pss/reports")
    assert reports_res.status_code == 200
    assert "Cardiovascular Health Improvement" in reports_res.json()


def test_missing_patient_and_prescreening_return_404():
    res_patient = client.post(
        "/api/pss/prescreenings",
        json={"patient_id": 999999, "study_ids": [1]},
    )
    assert res_patient.status_code == 404

    res_patch = client.patch(
        "/api/pss/prescreenings/999999",
        json={"status": "Approved"},
    )
    assert res_patch.status_code == 404
