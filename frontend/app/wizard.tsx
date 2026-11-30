"use client";

import { useState, useEffect } from "react";
import { Search, CheckCircle, ArrowRight, ArrowLeft, Loader2, Plus } from "lucide-react";
import { API_URL } from "@/lib/config";

// Types
interface HospitalPatient {
    id: number;
    first_name: string;
    last_name: string;
    mrn: number;
    dob: string;
    location: string;
    source_referral: string;
}

interface Study {
    id: number;
    title: string;
    protocol_number: string;
    description: string;
    category: string;
    icd_codes: string[];
}

interface WizardProps {
    onComplete: () => void;
    onCancel: () => void;
}

export default function PrescreeningWizard({ onComplete, onCancel }: WizardProps) {
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);

    // State
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState<HospitalPatient[]>([]);
    const [selectedPatient, setSelectedPatient] = useState<HospitalPatient | null>(null);
    const [availableStudies, setAvailableStudies] = useState<Study[]>([]);
    const [selectedStudyIds, setSelectedStudyIds] = useState<number[]>([]);
    const [notes, setNotes] = useState("");

    // Filtering State
    const [filterCategory, setFilterCategory] = useState("All");
    const [filterSearch, setFilterSearch] = useState("");

    // Manual Entry State
    const [isManualEntry, setIsManualEntry] = useState(false);
    const [manualPatient, setManualPatient] = useState({
        first_name: "",
        last_name: "",
        mrn: "",
        dob: "",
        location: "",
        source_referral: "Manual Entry"
    });

    // Fetch studies on mount
    useEffect(() => {
        fetch(`${API_URL}/studies`)
            .then(res => res.json())
            .then(data => setAvailableStudies(data))
            .catch(err => console.error("Failed to fetch studies", err));
    }, []);

    // Search Patients
    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchQuery.trim()) return;

        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/patients/search?q=${encodeURIComponent(searchQuery)}`);
            if (res.ok) {
                setSearchResults(await res.json());
            }
        } catch (error) {
            console.error("Search failed", error);
        } finally {
            setLoading(false);
        }
    };

    // Handle Manual Creation
    const handleManualSubmit = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/patients`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(manualPatient)
            });

            if (res.ok) {
                const newPatient = await res.json();
                setSelectedPatient(newPatient);
                setStep(2); // Proceed to next step
            } else {
                alert("Failed to create patient manually.");
            }
        } catch (error) {
            console.error("Manual creation failed", error);
        } finally {
            setLoading(false);
        }
    };

    // Toggle Study Selection
    const toggleStudy = (id: number) => {
        if (selectedStudyIds.includes(id)) {
            setSelectedStudyIds(selectedStudyIds.filter(sid => sid !== id));
        } else {
            setSelectedStudyIds([...selectedStudyIds, id]);
        }
    };

    // Submit
    const handleSubmit = async () => {
        if (!selectedPatient || selectedStudyIds.length === 0) return;

        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/prescreenings`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    patient_id: selectedPatient.id,
                    study_ids: selectedStudyIds,
                    notes: notes
                })
            });

            if (res.ok) {
                onComplete();
            } else {
                alert("Failed to create prescreenings");
            }
        } catch (error) {
            console.error("Submission failed", error);
        } finally {
            setLoading(false);
        }
    };

    const isManualPatientFormValid = manualPatient.first_name.trim() &&
        manualPatient.last_name.trim() &&
        manualPatient.mrn.trim() &&
        manualPatient.dob.trim() &&
        manualPatient.location.trim();

    // Filtering Logic
    const categories = ["All", ...Array.from(new Set(availableStudies.map(s => s.category)))];
    const filteredStudies = availableStudies.filter(s => {
        const matchesCategory = filterCategory === "All" || s.category === filterCategory;
        const searchLower = filterSearch.toLowerCase();
        const matchesSearch = s.title.toLowerCase().includes(searchLower) ||
            s.protocol_number.toLowerCase().includes(searchLower) ||
            s.icd_codes.some(code => code.toLowerCase().includes(searchLower));
        return matchesCategory && matchesSearch;
    });

    return (
        <div className="bg-card border border-border rounded-xl p-6 animate-in fade-in slide-in-from-top-4 duration-300">
            {/* Progress Stepper */}
            <div className="flex items-center justify-between mb-8 relative">
                <div className="absolute left-0 top-1/2 w-full h-0.5 bg-secondary -z-10" />
                {[1, 2, 3].map((s) => (
                    <div
                        key={s}
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${step >= s ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
                            }`}
                    >
                        {step > s ? <CheckCircle className="w-5 h-5" /> : s}
                    </div>
                ))}
            </div>

            {/* Step 1: Patient Search OR Manual Entry */}
            {step === 1 && (
                <div className="space-y-4">
                    <div className="flex justify-between items-center">
                        <h2 className="text-xl font-semibold">
                            {isManualEntry ? "Enter Patient Details" : "Find Patient"}
                        </h2>
                        <button
                            onClick={() => setIsManualEntry(!isManualEntry)}
                            className="text-sm text-primary hover:underline"
                        >
                            {isManualEntry ? "Back to Search" : "Enter Manually"}
                        </button>
                    </div>

                    {!isManualEntry ? (
                        <>
                            <p className="text-sm text-muted-foreground">Search by name or MRN from the hospital database.</p>

                            <form onSubmit={handleSearch} className="flex gap-2">
                                <input
                                    type="text"
                                    placeholder="Enter Name or MRN..."
                                    className="flex-1 px-3 py-2 bg-background border border-border rounded-md"
                                    value={searchQuery}
                                    onChange={e => setSearchQuery(e.target.value)}
                                    autoFocus
                                />
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="bg-secondary hover:bg-secondary/80 text-secondary-foreground px-4 py-2 rounded-md flex items-center gap-2"
                                >
                                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                                    Search
                                </button>
                            </form>

                            <div className="space-y-2 mt-4 max-h-[300px] overflow-y-auto">
                                {searchResults.length === 0 && searchQuery && !loading && (
                                    <p className="text-sm text-muted-foreground text-center py-4">No patients found.</p>
                                )}
                                {searchResults.map(patient => (
                                    <div
                                        key={patient.id}
                                        onClick={() => setSelectedPatient(patient)}
                                        className={`p-4 rounded-lg border cursor-pointer transition-all ${selectedPatient?.id === patient.id
                                            ? "border-primary bg-primary/5 ring-1 ring-primary"
                                            : "border-border hover:bg-secondary/20"
                                            }`}
                                    >
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <h3 className="font-semibold">{patient.first_name} {patient.last_name}</h3>
                                                <p className="text-sm text-muted-foreground">MRN: {patient.mrn} • DOB: {patient.dob}</p>
                                            </div>
                                            <div className="text-xs text-right text-muted-foreground">
                                                <p>{patient.location}</p>
                                                <p>{patient.source_referral}</p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    ) : (
                        <div className="space-y-3 animate-in fade-in slide-in-from-right-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-xs text-muted-foreground">First Name</label>
                                    <input
                                        type="text"
                                        className="w-full px-3 py-2 bg-background border border-border rounded-md"
                                        value={manualPatient.first_name}
                                        onChange={e => setManualPatient({ ...manualPatient, first_name: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs text-muted-foreground">Last Name</label>
                                    <input
                                        type="text"
                                        className="w-full px-3 py-2 bg-background border border-border rounded-md"
                                        value={manualPatient.last_name}
                                        onChange={e => setManualPatient({ ...manualPatient, last_name: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-xs text-muted-foreground">MRN</label>
                                    <input
                                        type="text"
                                        className="w-full px-3 py-2 bg-background border border-border rounded-md"
                                        value={manualPatient.mrn}
                                        onChange={e => setManualPatient({ ...manualPatient, mrn: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs text-muted-foreground">Date of Birth</label>
                                    <input
                                        type="date"
                                        className="w-full px-3 py-2 bg-background border border-border rounded-md"
                                        value={manualPatient.dob}
                                        onChange={e => setManualPatient({ ...manualPatient, dob: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs text-muted-foreground">Location</label>
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 bg-background border border-border rounded-md"
                                    placeholder="e.g. Ward 4B, Clinic A"
                                    value={manualPatient.location}
                                    onChange={e => setManualPatient({ ...manualPatient, location: e.target.value })}
                                />
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Step 2: Study Selection (With Filters) */}
            {step === 2 && (
                <div className="space-y-4">
                    <h2 className="text-xl font-semibold">Select Studies</h2>
                    <p className="text-sm text-muted-foreground">Choose one or more studies to screen this patient for.</p>

                    {/* Filters */}
                    <div className="flex gap-2">
                        <select
                            className="bg-background border border-border rounded-md px-3 py-2 text-sm"
                            value={filterCategory}
                            onChange={e => setFilterCategory(e.target.value)}
                        >
                            {categories.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                        <div className="flex-1 relative">
                            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <input
                                type="text"
                                placeholder="Search by Title, Protocol, or ICD..."
                                className="w-full pl-9 pr-3 py-2 bg-background border border-border rounded-md text-sm"
                                value={filterSearch}
                                onChange={e => setFilterSearch(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="space-y-2 max-h-[400px] overflow-y-auto">
                        {filteredStudies.length === 0 && (
                            <p className="text-sm text-muted-foreground text-center py-8">No studies match your filters.</p>
                        )}
                        {filteredStudies.map(study => (
                            <div
                                key={study.id}
                                onClick={() => toggleStudy(study.id)}
                                className={`p-4 rounded-lg border cursor-pointer transition-all ${selectedStudyIds.includes(study.id)
                                    ? "border-primary bg-primary/5"
                                    : "border-border hover:bg-secondary/20"
                                    }`}
                            >
                                <div className="flex items-start gap-3">
                                    <div className={`mt-1 w-5 h-5 rounded border flex items-center justify-center shrink-0 ${selectedStudyIds.includes(study.id) ? "bg-primary border-primary text-primary-foreground" : "border-muted-foreground"
                                        }`}>
                                        {selectedStudyIds.includes(study.id) && <CheckCircle className="w-3.5 h-3.5" />}
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex justify-between items-start">
                                            <h3 className="font-medium mr-2">{study.title}</h3>
                                            <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-secondary text-secondary-foreground">{study.category}</span>
                                        </div>
                                        <p className="text-xs text-primary font-mono mt-0.5">{study.protocol_number}</p>
                                        <p className="text-sm text-foreground mt-1">{study.description}</p>
                                        {study.icd_codes.length > 0 && (
                                            <div className="mt-2 flex gap-1 flex-wrap">
                                                {study.icd_codes.map(code => (
                                                    <span key={code} className="text-[10px] bg-secondary/50 px-1.5 py-0.5 rounded text-secondary-foreground font-mono">
                                                        {code}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Step 3: Confirmation */}
            {step === 3 && (
                <div className="space-y-6">
                    <h2 className="text-xl font-semibold">Review & Submit</h2>

                    <div className="bg-secondary/20 p-4 rounded-lg border border-border">
                        <h3 className="text-sm font-medium text-muted-foreground mb-2">Patient</h3>
                        <div className="font-semibold text-lg">{selectedPatient?.first_name} {selectedPatient?.last_name}</div>
                        <div className="text-sm">MRN: {selectedPatient?.mrn}</div>
                        <div className="text-sm text-muted-foreground">{selectedPatient?.location}</div>
                    </div>

                    <div>
                        <h3 className="text-sm font-medium text-muted-foreground mb-2">Selected Studies ({selectedStudyIds.length})</h3>
                        <div className="space-y-2">
                            {availableStudies
                                .filter(s => selectedStudyIds.includes(s.id))
                                .map(s => (
                                    <div key={s.id} className="flex items-center gap-2 text-sm">
                                        <CheckCircle className="w-4 h-4 text-green-500" />
                                        <span>{s.title}</span>
                                    </div>
                                ))
                            }
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-muted-foreground mb-1">Notes (Optional)</label>
                        <textarea
                            className="w-full h-20 bg-background border border-border rounded-md px-3 py-2 text-sm resize-none"
                            placeholder="Add any specific notes for this screening..."
                            value={notes}
                            onChange={e => setNotes(e.target.value)}
                        />
                    </div>
                </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex justify-between mt-8 pt-4 border-t border-border">
                <button
                    onClick={() => {
                        if (step === 1 && isManualEntry) setIsManualEntry(false);
                        else if (step === 1) onCancel();
                        else setStep(step - 1);
                    }}
                    className="px-4 py-2 text-muted-foreground hover:bg-secondary rounded-md"
                >
                    {step === 1 && !isManualEntry ? "Cancel" : "Back"}
                </button>

                <button
                    onClick={() => {
                        if (step === 1 && isManualEntry) handleManualSubmit();
                        else if (step === 1 && selectedPatient) setStep(2);
                        else if (step === 2 && selectedStudyIds.length > 0) setStep(3);
                        else if (step === 3) handleSubmit();
                    }}
                    disabled={
                        (step === 1 && !isManualEntry && !selectedPatient) ||
                        (step === 1 && isManualEntry && (!manualPatient.first_name || !manualPatient.last_name)) ||
                        (step === 2 && selectedStudyIds.length === 0) ||
                        loading
                    }
                    className="px-6 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    {step === 3 ? "Confirm & Create" : "Next"}
                    {step !== 3 && !loading && <ArrowRight className="w-4 h-4" />}
                </button>
            </div>
        </div>
    );
}
