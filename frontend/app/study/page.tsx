"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle, XCircle } from "lucide-react";
import { API_URL } from "@/lib/config";

interface Prescreening {
  id: number;
  patient: {
    first_name: string;
    last_name: string;
    mrn: number;
    dob: string;
    location: string;
  };
  study: {
    title: string;
    protocol_number: string;
  };
  status: string;
  created_at: string;
}

function StudyDetailContent() {
  const searchParams = useSearchParams();
  const studyId = searchParams.get("id");

  const [prescreenings, setPrescreenings] = useState<Prescreening[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function loadPrescreenings() {
      if (!studyId) {
        setLoading(false);
        return;
      }
      try {
        const res = await fetch(`${API_URL}/prescreenings?study_id=${studyId}`);
        if (!cancelled && res.ok) {
          setPrescreenings(await res.json());
        }
      } catch (error) {
        console.error("Failed to fetch", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadPrescreenings();
    return () => {
      cancelled = true;
    };
  }, [studyId]);

  const handleStatusUpdate = async (id: number, status: string) => {
    try {
      const res = await fetch(`${API_URL}/prescreenings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      if (res.ok) {
        setPrescreenings((prev) =>
          prev.map((p) => (p.id === id ? { ...p, status } : p))
        );
      }
    } catch (error) {
      console.error("Update failed", error);
    }
  };

  const studyTitle = prescreenings[0]?.study?.title || "Study Details";
  const protocol = prescreenings[0]?.study?.protocol_number || "";

  return (
    <div className="min-h-screen pt-16 pb-16 px-6 max-w-7xl mx-auto space-y-6">
      <Link
        href="/"
        className="inline-flex items-center text-muted-foreground hover:text-primary transition-colors"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Dashboard
      </Link>

      <div className="border-b border-border pb-6">
        <h1 className="text-3xl font-bold">
          {loading ? "Loading..." : studyTitle}
        </h1>
        <p className="text-muted-foreground font-mono mt-2">{protocol}</p>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="p-6 border-b border-border flex justify-between items-center">
          <h2 className="text-lg font-semibold">Prescreening Candidates</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-secondary/50 text-muted-foreground">
              <tr>
                <th className="px-6 py-3 font-medium">Patient</th>
                <th className="px-6 py-3 font-medium">MRN / DOB</th>
                <th className="px-6 py-3 font-medium">Location</th>
                <th className="px-6 py-3 font-medium">Date Added</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-8 text-center text-muted-foreground"
                  >
                    Loading...
                  </td>
                </tr>
              ) : prescreenings.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-8 text-center text-muted-foreground"
                  >
                    No prescreenings found for this study.
                  </td>
                </tr>
              ) : (
                prescreenings.map((p) => (
                  <tr
                    key={p.id}
                    className="hover:bg-secondary/20 transition-colors"
                  >
                    <td className="px-6 py-4 font-medium">
                      {p.patient.first_name} {p.patient.last_name}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      <div className="font-mono">{p.patient.mrn}</div>
                      <div className="text-xs">{p.patient.dob}</div>
                    </td>
                    <td className="px-6 py-4">{p.patient.location}</td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {new Date(p.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      {p.status === "Pending" && (
                        <>
                          <button
                            onClick={() => handleStatusUpdate(p.id, "Approved")}
                            className="inline-flex items-center px-2 py-1 bg-green-500/10 text-green-600 rounded hover:bg-green-500/20 text-xs font-medium transition-colors"
                          >
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Accept
                          </button>
                          <button
                            onClick={() => handleStatusUpdate(p.id, "Declined")}
                            className="inline-flex items-center px-2 py-1 bg-red-500/10 text-red-600 rounded hover:bg-red-500/20 text-xs font-medium transition-colors"
                          >
                            <XCircle className="w-3 h-3 mr-1" />
                            Decline
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function StudyDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen pt-16 px-6 max-w-7xl mx-auto text-muted-foreground">
          Loading study...
        </div>
      }
    >
      <StudyDetailContent />
    </Suspense>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Pending: "bg-amber-500/10 text-amber-500",
    Approved: "bg-green-500/10 text-green-500",
    Declined: "bg-red-500/10 text-red-500",
    "Failed IRB": "bg-gray-500/10 text-gray-500",
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
        styles[status] || styles["Pending"]
      }`}
    >
      {status}
    </span>
  );
}
