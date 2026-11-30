"use client";

import { useState, useEffect } from "react";
import Link from 'next/link';
import {
    BarChart,
    Activity,
    Users,
    CheckCircle,
    Clock,
    Plus,
    FileText,
    ArrowRight,
    PlusCircle
} from "lucide-react";
import PrescreeningWizard from "./wizard";
import { ModeToggle } from "@/components/ModeToggle";
import { API_URL } from "@/lib/config";

// Types matching backend
interface Study {
    id: number;
    title: string;
    protocol_number: string;
    description: string;
    category: string;
    icd_codes: string[];
}

interface Stats {
    total: number;
    screened: number;
    pending: number;
    efficiency: string;
}

export default function PSSDemoPage() {
    const [stats, setStats] = useState<Stats | null>(null);
    const [studies, setStudies] = useState<Study[]>([]);
    const [loading, setLoading] = useState(true);
    const [isWizardOpen, setIsWizardOpen] = useState(false);

    // Reporting State
    const [activeTab, setActiveTab] = useState<"dashboard" | "reports">("dashboard");
    const [reports, setReports] = useState<Record<string, { total: number; approved: number; declined: number; failed_irb: number }>>({});

    // Create Study State
    const [isCreateStudyOpen, setIsCreateStudyOpen] = useState(false);
    const [newStudy, setNewStudy] = useState({
        title: "",
        protocol_number: "",
        category: "General",
        description: "",
        icd_codes: "" // comma separated
    });

    const fetchData = async () => {
        try {
            const [studiesRes, statsRes, reportsRes] = await Promise.all([
                fetch(`${API_URL}/studies`),
                fetch(`${API_URL}/stats`),
                fetch(`${API_URL}/reports`)
            ]);

            if (studiesRes.ok) setStudies(await studiesRes.json());
            if (statsRes.ok) setStats(await statsRes.json());
            if (reportsRes.ok) setReports(await reportsRes.json());
        } catch (error) {
            console.error("Failed to fetch PSS data", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let cancelled = false;
        async function loadInitial() {
            try {
                const [studiesRes, statsRes, reportsRes] = await Promise.all([
                    fetch(`${API_URL}/studies`),
                    fetch(`${API_URL}/stats`),
                    fetch(`${API_URL}/reports`)
                ]);
                if (cancelled) return;
                if (studiesRes.ok) setStudies(await studiesRes.json());
                if (statsRes.ok) setStats(await statsRes.json());
                if (reportsRes.ok) setReports(await reportsRes.json());
            } catch (error) {
                console.error("Failed to fetch PSS data", error);
            } finally {
                if (!cancelled) setLoading(false);
            }
        }
        loadInitial();
        return () => {
            cancelled = true;
        };
    }, []);

    const handleCreateStudy = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const icdList = newStudy.icd_codes.split(",").map(s => s.trim()).filter(Boolean);
            const res = await fetch(`${API_URL}/studies`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...newStudy,
                    icd_codes: icdList
                })
            });

            if (res.ok) {
                setIsCreateStudyOpen(false);
                setNewStudy({ title: "", protocol_number: "", category: "General", description: "", icd_codes: "" });
                fetchData();
            }
        } catch (error) {
            console.error("Failed to create study", error);
        }
    };

    return (
        <div className="min-h-screen pt-24 pb-16 px-6 max-w-7xl mx-auto space-y-8">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold flex items-center gap-2">
                        <Activity className="text-primary h-8 w-8" />
                        Patient Prescreening System
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        Manage patient screenings across multiple clinical trials.
                    </p>
                </div>
                {!isWizardOpen && !isCreateStudyOpen && (
                    <div className="flex gap-2 items-center">
                        <ModeToggle />
                        <button
                            onClick={() => setIsCreateStudyOpen(true)}
                            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 py-2 rounded-full font-medium text-sm transition-all shadow-sm flex items-center gap-2"
                        >
                            <PlusCircle className="w-4 h-4" />
                            New Study
                        </button>
                        <button
                            onClick={() => setIsWizardOpen(true)}
                            className="bg-gradient-to-r from-teal-500 to-blue-600 text-white hover:opacity-90 px-6 py-2 rounded-full font-medium text-sm transition-all shadow-md flex items-center gap-2"
                        >
                            <PlusCircle className="w-4 h-4" />
                            New Screening
                        </button>
                    </div>
                )}
            </div>



            {/* Navigation Tabs */}
            <div className="flex space-x-1 bg-secondary/50 p-1 rounded-xl w-fit">
                <button
                    onClick={() => setActiveTab("dashboard")}
                    className={`px-6 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === "dashboard"
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                        }`}
                >
                    Dashboard
                </button>
                <button
                    onClick={() => setActiveTab("reports")}
                    className={`px-6 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === "reports"
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                        }`}
                >
                    Analytics & Reports
                </button>
            </div>

            {activeTab === "dashboard" ? (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
                    {/* Stats Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                        <StatCard
                            title="Total Prescreenings"
                            value={stats?.total || 0}
                            icon={<Users className="w-5 h-5 text-blue-500" />}
                            trend="+12% vs last month"
                        />
                        <StatCard
                            title="Pending Review"
                            value={stats?.pending || 0}
                            icon={<Clock className="w-5 h-5 text-amber-500" />}
                            highlight={(stats?.pending || 0) > 5}
                        />
                        <StatCard
                            title="Screened Complete"
                            value={stats?.screened || 0}
                            icon={<CheckCircle className="w-5 h-5 text-teal-500" />}
                        />
                        <StatCard
                            title="Efficiency Rate"
                            value={stats?.efficiency || "0%"}
                            icon={<Activity className="w-5 h-5 text-violet-500" />}
                            trend="Top 10% of sites"
                        />
                    </div>

                    {/* Active Studies List - Refined UI */}
                    <div className="space-y-4">
                        <h2 className="text-xl font-semibold flex items-center gap-2 text-slate-800 dark:text-slate-200">
                            <Activity className="w-5 h-5" />
                            Active Studies
                        </h2>

                        {isCreateStudyOpen && (
                            <CreateStudyModal
                                onClose={() => setIsCreateStudyOpen(false)}
                                onCreated={(newStudy) => {
                                    setStudies([...studies, newStudy]);
                                    setIsCreateStudyOpen(false);
                                }}
                            />
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {loading ? (
                                <p className="text-muted-foreground">Loading studies...</p>
                            ) : studies.map(study => (
                                <Link
                                    href={`/study?id=${study.id}`}
                                    key={study.id}
                                    className="group block"
                                >
                                    <div className="h-full bg-card hover:bg-slate-50 dark:hover:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-xl p-6 transition-all duration-300 hover:shadow-lg hover:border-teal-500/30 relative overflow-hidden">
                                        <div className="absolute top-0 right-0 p-4 opacity-50 group-hover:opacity-100 transition-opacity">
                                            <ArrowRight className="w-5 h-5 text-teal-500 -translate-x-4 group-hover:translate-x-0 transition-transform" />
                                        </div>

                                        <div className="flex flex-col h-full">
                                            <div className="mb-4">
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400 mb-2">
                                                    {study.category}
                                                </span>
                                                <h3 className="font-semibold text-lg text-slate-900 dark:text-slate-100 mb-1">{study.title}</h3>
                                                <p className="text-xs font-mono text-slate-500">{study.protocol_number}</p>
                                            </div>

                                            <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 mb-4 flex-grow">
                                                {study.description}
                                            </p>

                                            {study.icd_codes && study.icd_codes.length > 0 && (
                                                <div className="flex gap-2 mt-auto pt-4 border-t border-slate-100 dark:border-slate-800">
                                                    {study.icd_codes.slice(0, 3).map(code => (
                                                        <span key={code} className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-1 rounded-md font-mono">
                                                            {code}
                                                        </span>
                                                    ))}
                                                    {study.icd_codes.length > 3 && (
                                                        <span className="text-[10px] text-slate-400 px-1 py-1">+ {study.icd_codes.length - 3}</span>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>
            ) : (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <ReportsView reports={reports} />
                </div>
            )}

            {/* Wizard Modal */}
            {isWizardOpen && (
                <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="w-full max-w-2xl">
                        <PrescreeningWizard
                            onComplete={() => {
                                setIsWizardOpen(false);
                                fetchData(); // Refresh stats
                            }}
                            onCancel={() => setIsWizardOpen(false)}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}

// --- Components ---

// Placeholder for CreateStudyModal - assuming it's a new component
function CreateStudyModal({ onClose, onCreated }: { onClose: () => void; onCreated: (study: Study) => void }) {
    const [newStudy, setNewStudy] = useState({
        title: "",
        protocol_number: "",
        category: "General",
        description: "",
        icd_codes: "" // comma separated
    });

    const handleCreateStudy = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const icdList = newStudy.icd_codes.split(",").map(s => s.trim()).filter(Boolean);
            const res = await fetch(`${API_URL}/studies`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...newStudy,
                    icd_codes: icdList
                })
            });

            if (res.ok) {
                const createdStudy = await res.json();
                onCreated(createdStudy);
            }
        } catch (error) {
            console.error("Failed to create study", error);
        }
    };

    return (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-card border border-border rounded-xl p-6 max-w-2xl w-full animate-in fade-in slide-in-from-top-4">
                <h2 className="text-xl font-bold mb-4">Create New Study</h2>
                <form onSubmit={handleCreateStudy} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">Study Title</label>
                        <input
                            className="w-full px-3 py-2 bg-background border border-border rounded-md"
                            value={newStudy.title}
                            onChange={e => setNewStudy({ ...newStudy, title: e.target.value })}
                            required
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-1">Protocol Number</label>
                            <input
                                className="w-full px-3 py-2 bg-background border border-border rounded-md"
                                value={newStudy.protocol_number}
                                onChange={e => setNewStudy({ ...newStudy, protocol_number: e.target.value })}
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Category</label>
                            <input
                                className="w-full px-3 py-2 bg-background border border-border rounded-md"
                                value={newStudy.category}
                                onChange={e => setNewStudy({ ...newStudy, category: e.target.value })}
                                placeholder="e.g. Oncology"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Description</label>
                        <textarea
                            className="w-full px-3 py-2 bg-background border border-border rounded-md h-24 resize-none"
                            value={newStudy.description}
                            onChange={e => setNewStudy({ ...newStudy, description: e.target.value })}
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">ICD Codes (comma separated)</label>
                        <input
                            className="w-full px-3 py-2 bg-background border border-border rounded-md"
                            value={newStudy.icd_codes}
                            onChange={e => setNewStudy({ ...newStudy, icd_codes: e.target.value })}
                            placeholder="e.g. C34, I10"
                        />
                    </div>
                    <div className="flex justify-end gap-2 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 hover:bg-secondary rounded-md"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="px-4 py-2 bg-primary text-primary-foreground rounded-md"
                        >
                            Create Study
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}


interface StatCardProps {
    title: string;
    value: string | number;
    icon: React.ReactNode;
    trend?: string;
    highlight?: boolean;
}

function StatCard({ title, value, icon, trend, highlight }: StatCardProps) {
    return (
        <div className={`bg-card border ${highlight ? 'border-amber-400/50 bg-amber-50/10' : 'border-border'} p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow`}>
            <div className="flex justify-between items-start mb-4">
                <div className={`p-2 rounded-lg ${highlight ? 'bg-amber-100 text-amber-600' : 'bg-secondary'}`}>
                    {icon}
                </div>
                {trend && <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-1 rounded-full">{trend}</span>}
            </div>
            <div className="space-y-1">
                <p className="text-sm text-muted-foreground">{title}</p>
                <p className="text-2xl font-bold tracking-tight">{value}</p>
            </div>
        </div>
    );
}

interface StudyReport {
    total: number;
    approved: number;
    declined: number;
    failed_irb: number;
}

function ReportsView({ reports }: { reports: Record<string, StudyReport> }) {
    if (Object.keys(reports).length === 0) {
        return (
            <div className="text-center py-20 bg-secondary/20 rounded-xl border border-dashed border-border">
                <Activity className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium">No Data Available</h3>
                <p className="text-muted-foreground">Start prescreening patients to generate analytics.</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {Object.entries(reports).map(([studyTitle, data]) => (
                    <div key={studyTitle} className="bg-card border border-border rounded-xl p-6 shadow-sm">
                        <h3 className="font-semibold text-lg mb-4 truncate" title={studyTitle}>{studyTitle}</h3>

                        <div className="space-y-4">
                            {/* Progress Bars */}
                            <div>
                                <div className="flex justify-between text-sm mb-1">
                                    <span className="text-muted-foreground">Detailed Breakdown</span>
                                    <span className="font-medium text-foreground">{data.total} Total</span>
                                </div>
                                <div className="h-4 w-full bg-secondary rounded-full overflow-hidden flex">
                                    <div style={{ width: `${(data.approved / data.total) * 100}%` }} className="bg-green-500" title="Approved" />
                                    <div style={{ width: `${(data.declined / data.total) * 100}%` }} className="bg-red-500" title="Declined" />
                                    <div style={{ width: `${(data.failed_irb / data.total) * 100}%` }} className="bg-slate-500" title="Failed IRB" />
                                    {/* Remaining is pending */}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4 pt-4">
                                <div className="bg-green-50 dark:bg-green-900/10 p-3 rounded-lg border border-green-100 dark:border-green-900/20">
                                    <div className="text-xs text-green-600 dark:text-green-400 font-medium uppercase tracking-wider">Approved</div>
                                    <div className="text-xl font-bold text-green-700 dark:text-green-300">{data.approved}</div>
                                </div>
                                <div className="bg-red-50 dark:bg-red-900/10 p-3 rounded-lg border border-red-100 dark:border-red-900/20">
                                    <div className="text-xs text-red-600 dark:text-red-400 font-medium uppercase tracking-wider">Declined</div>
                                    <div className="text-xl font-bold text-red-700 dark:text-red-300">{data.declined}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
