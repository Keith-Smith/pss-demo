from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from enum import Enum

router = APIRouter(prefix="/api/pss", tags=["pss"])


class ScreeningStatus(str, Enum):
    PENDING = "Pending"
    APPROVED = "Approved"
    DECLINED = "Declined"
    FAILED_IRB = "Failed IRB"


class HospitalPatient(BaseModel):
    id: int
    first_name: str
    last_name: str
    mrn: int
    dob: str
    location: str
    source_referral: str


class HospitalPatientCreate(BaseModel):
    first_name: str
    last_name: str
    mrn: int
    dob: str
    location: str
    source_referral: str


class StudyBase(BaseModel):
    title: str
    protocol_number: str
    description: str
    category: str = "General"
    icd_codes: List[str] = []


class StudyCreate(StudyBase):
    pass


class Study(StudyBase):
    id: int


class PrescreeningBase(BaseModel):
    patient_id: int
    notes: Optional[str] = None


class PrescreeningCreate(PrescreeningBase):
    study_ids: List[int]


class PrescreeningUpdate(BaseModel):
    status: ScreeningStatus


class Prescreening(BaseModel):
    id: int
    patient: HospitalPatient
    study: Study
    created_at: datetime
    updated_at: datetime
    status: ScreeningStatus = ScreeningStatus.PENDING
    notes: Optional[str] = None


# --- In-memory Mock Database (stateless demo) ---

mock_patients: List[HospitalPatient] = [
    HospitalPatient(id=1, first_name="John", last_name="Doe", mrn=123456, dob="1980-01-01", location="Main Hospital", source_referral="ER"),
    HospitalPatient(id=2, first_name="Jane", last_name="Smith", mrn=789012, dob="1992-05-15", location="Outpatient Clinic", source_referral="Dr. House"),
    HospitalPatient(id=3, first_name="Robert", last_name="Johnson", mrn=345678, dob="1975-11-20", location="Main Hospital", source_referral="Cardiology"),
    HospitalPatient(id=4, first_name="Emily", last_name="Davis", mrn=901234, dob="1988-03-30", location="North Wing", source_referral="Oncology"),
    HospitalPatient(id=5, first_name="Michael", last_name="Brown", mrn=567890, dob="1960-07-12", location="Outpatient Clinic", source_referral="Self"),
]

mock_studies: List[Study] = [
    Study(id=1, title="Cardiovascular Health Improvement", protocol_number="CARD-2024-001", description="Study on new beta-blockers.", category="Cardiology", icd_codes=["I10", "I50"]),
    Study(id=2, title="Advanced Oncology Markers", protocol_number="ONC-2024-002", description="Identifying early biomarkers for lung cancer.", category="Oncology", icd_codes=["C34", "C34.9"]),
    Study(id=3, title="Diabetes Management Type 2", protocol_number="META-2024-003", description="Lifestyle intervention vs medication.", category="Endocrinology", icd_codes=["E11"]),
]

db_prescreenings: List[Prescreening] = [
    Prescreening(
        id=1,
        patient=mock_patients[0],
        study=mock_studies[0],
        created_at=datetime.now(),
        updated_at=datetime.now(),
        status=ScreeningStatus.PENDING,
    )
]


@router.get("/patients/search", response_model=List[HospitalPatient])
async def search_patients(q: str = ""):
    """Search mock hospital patients by name or MRN."""
    if not q:
        return []

    q_lower = q.lower()
    return [
        p for p in mock_patients
        if q_lower in p.first_name.lower()
        or q_lower in p.last_name.lower()
        or q_lower in str(p.mrn)
    ]


@router.post("/patients", response_model=HospitalPatient)
async def create_patient(data: HospitalPatientCreate):
    """Manually create a patient record."""
    new_id = max((p.id for p in mock_patients), default=0) + 1
    new_patient = HospitalPatient(id=new_id, **data.model_dump())
    mock_patients.append(new_patient)
    return new_patient


@router.get("/studies", response_model=List[Study])
async def get_studies():
    """List available studies."""
    return mock_studies


@router.post("/studies", response_model=Study)
async def create_study(data: StudyCreate):
    """Manually create a new study."""
    new_id = max((s.id for s in mock_studies), default=0) + 1
    new_study = Study(id=new_id, **data.model_dump())
    mock_studies.append(new_study)
    return new_study


@router.get("/prescreenings", response_model=List[Prescreening])
async def get_prescreenings(study_id: Optional[int] = None):
    """List all prescreenings, optionally filtered by study."""
    if study_id is not None:
        return [p for p in db_prescreenings if p.study.id == study_id]
    return sorted(db_prescreenings, key=lambda x: x.id, reverse=True)


@router.post("/prescreenings", response_model=List[Prescreening])
async def create_prescreening(data: PrescreeningCreate):
    """Create new prescreening records for a patient across multiple studies."""
    patient = next((p for p in mock_patients if p.id == data.patient_id), None)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    new_records = []
    now = datetime.now()

    for study_id in data.study_ids:
        study = next((s for s in mock_studies if s.id == study_id), None)
        if study:
            new_id = max((p.id for p in db_prescreenings), default=0) + 1
            record = Prescreening(
                id=new_id,
                patient=patient,
                study=study,
                created_at=now,
                updated_at=now,
                status=ScreeningStatus.PENDING,
                notes=data.notes,
            )
            db_prescreenings.append(record)
            new_records.append(record)

    return new_records


@router.patch("/prescreenings/{id}", response_model=Prescreening)
async def update_status(id: int, update: PrescreeningUpdate):
    """Update screening status."""
    for p in db_prescreenings:
        if p.id == id:
            p.status = update.status
            p.updated_at = datetime.now()
            return p
    raise HTTPException(status_code=404, detail="Prescreening not found")


@router.get("/stats")
async def get_stats():
    """Get Work Done stats for visualization."""
    total = len(db_prescreenings)
    screened = sum(1 for p in db_prescreenings if p.status != ScreeningStatus.PENDING)
    pending = sum(1 for p in db_prescreenings if p.status == ScreeningStatus.PENDING)

    return {
        "total": total,
        "screened": screened,
        "pending": pending,
        "efficiency": f"{int((screened / total) * 100)}%" if total > 0 else "0%",
    }


@router.get("/reports")
async def get_reports():
    """Get aggregated reports by study."""
    reports = {}

    for p in db_prescreenings:
        key = p.study.title
        if key not in reports:
            reports[key] = {"total": 0, "approved": 0, "declined": 0, "failed_irb": 0}

        reports[key]["total"] += 1
        if p.status == ScreeningStatus.APPROVED:
            reports[key]["approved"] += 1
        elif p.status == ScreeningStatus.DECLINED:
            reports[key]["declined"] += 1
        elif p.status == ScreeningStatus.FAILED_IRB:
            reports[key]["failed_irb"] += 1

    return reports
