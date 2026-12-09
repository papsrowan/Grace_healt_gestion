"use client";

import React, { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Activity,
  HeartPulse,
  Upload,
  FileText,
  Plus,
  Trash2,
  Send,
  Save,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";
import {
  Card,
  PageHeader,
  Button,
  inputClass,
  textareaClass,
  labelClass,
} from "@/components/ui/Primitives";
import { calculateAge, calculateBMI, formatFCFA } from "@/lib/format";
import { cn } from "@/lib/cn";

interface BodySystemItem {
  system: string;
  status: "NORMAL" | "VIGILANCE" | "ANOMALIE";
  score: number;
  findings: string;
}

interface ProductOption {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  sellingPrice: number;
  stockQuantity: number;
}

interface PrescriptionRow {
  productId: string;
  quantityPrescribed: number;
  dosage: string;
  durationDays: number;
  priority: "ESSENTIAL" | "COMPLEMENTARY";
}

interface VisitDetail {
  id: string;
  visitCode: string;
  status: string;
  reason: string | null;
  carnetPurchased: boolean;
  carnetFee: number;
  patient: {
    id: string;
    carnetNumber: string;
    firstName: string;
    lastName: string;
    gender: string;
    dateOfBirth: string | null;
    phone: string;
    bloodGroup: string | null;
    allergies: string | null;
    consultations: Array<{
      id: string;
      startedAt: string;
      diagnosis: string | null;
      specialist: { fullName: string };
    }>;
  };
  consultation?: {
    id: string;
    bloodPressureSys: number | null;
    bloodPressureDia: number | null;
    weightKg: number | null;
    heightCm: number | null;
    temperatureC: number | null;
    heartRateBpm: number | null;
    bloodSugar: number | null;
    oxygenSat: number | null;
    bodySystemsAnalysis: BodySystemItem[];
    machineSummary: string | null;
    diagnosis: string | null;
    clinicalNotes: string | null;
    recommendations: string | null;
    reportFileUrl: string | null;
    reportFileName: string | null;
    reportFileType: string | null;
    prescriptions: Array<{
      productId: string;
      quantityPrescribed: number;
      dosage: string;
      durationDays: number | null;
      priority: "ESSENTIAL" | "COMPLEMENTARY";
    }>;
  } | null;
}

const DEFAULT_BODY_SYSTEMS: BodySystemItem[] = [
  { system: "Cardiovasculaire", status: "NORMAL", score: 85, findings: "" },
  { system: "Hépatique (Foie)", status: "NORMAL", score: 85, findings: "" },
  { system: "Digestif & Gastrique", status: "NORMAL", score: 85, findings: "" },
  { system: "Rénal & Urinaire", status: "NORMAL", score: 85, findings: "" },
  { system: "Métabolique & Glycémie", status: "NORMAL", score: 85, findings: "" },
  { system: "Immunitaire", status: "NORMAL", score: 85, findings: "" },
  { system: "Ostéo-articulaire", status: "NORMAL", score: 85, findings: "" },
  { system: "Endocrinien & Nerveux", status: "NORMAL", score: 85, findings: "" },
];

export default function ConsultationWorkspacePage({
  params,
}: {
  params: Promise<{ visitId: string }>;
}) {
  const { visitId } = use(params);
  const router = useRouter();

  const [visit, setVisit] = useState<VisitDetail | null>(null);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Constantes vitales
  const [vitals, setVitals] = useState({
    bloodPressureSys: "",
    bloodPressureDia: "",
    weightKg: "",
    heightCm: "",
    temperatureC: "36.8",
    heartRateBpm: "",
    bloodSugar: "",
    oxygenSat: "98",
  });

  // Analyse machine
  const [systems, setSystems] = useState<BodySystemItem[]>(DEFAULT_BODY_SYSTEMS);
  const [customSystemName, setCustomSystemName] = useState("");
  const [machineSummary, setMachineSummary] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [clinicalNotes, setClinicalNotes] = useState("");
  const [recommendations, setRecommendations] = useState("");

  // Rapport fichier
  const [reportFile, setReportFile] = useState<{
    url: string;
    fileName: string;
    fileType: string;
  } | null>(null);

  // Prescriptions Shineway
  const [prescriptions, setPrescriptions] = useState<PrescriptionRow[]>([]);
  const [selectedProductId, setSelectedProductId] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [vRes, pRes] = await Promise.all([
          fetch(`/api/visits/${visitId}`, { cache: "no-store" }),
          fetch("/api/products", { cache: "no-store" }),
        ]);

        if (pRes.ok) {
          const pData = await pRes.json();
          setProducts(pData.products || []);
          if (pData.products?.length > 0) {
            setSelectedProductId(pData.products[0].id);
          }
        }

        if (vRes.ok) {
          const vData = await vRes.json();
          const v: VisitDetail = vData.visit;
          setVisit(v);

          // Marquer automatiquement "IN_CONSULTATION" si encore en attente
          if (v.status === "WAITING_CONSULTATION") {
            fetch(`/api/visits/${v.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ status: "IN_CONSULTATION" }),
            });
          }

          if (v.consultation) {
            const c = v.consultation;
            setVitals({
              bloodPressureSys: c.bloodPressureSys?.toString() || "",
              bloodPressureDia: c.bloodPressureDia?.toString() || "",
              weightKg: c.weightKg?.toString() || "",
              heightCm: c.heightCm?.toString() || "",
              temperatureC: c.temperatureC?.toString() || "",
              heartRateBpm: c.heartRateBpm?.toString() || "",
              bloodSugar: c.bloodSugar?.toString() || "",
              oxygenSat: c.oxygenSat?.toString() || "",
            });
            if (
              Array.isArray(c.bodySystemsAnalysis) &&
              c.bodySystemsAnalysis.length > 0
            ) {
              setSystems(c.bodySystemsAnalysis);
            }
            setMachineSummary(c.machineSummary || "");
            setDiagnosis(c.diagnosis || "");
            setClinicalNotes(c.clinicalNotes || "");
            setRecommendations(c.recommendations || "");
            if (c.reportFileUrl && c.reportFileName) {
              setReportFile({
                url: c.reportFileUrl,
                fileName: c.reportFileName,
                fileType: c.reportFileType || "application/pdf",
              });
            }
            setPrescriptions(
              c.prescriptions.map((p) => ({
                productId: p.productId,
                quantityPrescribed: p.quantityPrescribed,
                dosage: p.dosage,
                durationDays: p.durationDays ?? 30,
                priority: p.priority,
              }))
            );
          }
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [visitId]);

  const bmi = calculateBMI(
    vitals.weightKg ? Number(vitals.weightKg) : null,
    vitals.heightCm ? Number(vitals.heightCm) : null
  );

  const handleUploadReport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/uploads", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Échec du téléversement.");
        return;
      }
      setReportFile(data);
    } finally {
      setUploading(false);
    }
  };

  const addCustomSystem = () => {
    const trimmed = customSystemName.trim();
    if (!trimmed) return;
    setSystems((prev) => [
      ...prev,
      { system: trimmed, status: "NORMAL", score: 80, findings: "" },
    ]);
    setCustomSystemName("");
  };

  const updateSystem = (index: number, patch: Partial<BodySystemItem>) => {
    setSystems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item))
    );
  };

  const addPrescription = () => {
    if (!selectedProductId) return;
    if (prescriptions.some((p) => p.productId === selectedProductId)) {
      return;
    }
    setPrescriptions((prev) => [
      ...prev,
      {
        productId: selectedProductId,
        quantityPrescribed: 1,
        dosage: "2 gélules matin et soir après les repas",
        durationDays: 30,
        priority: "ESSENTIAL",
      },
    ]);
  };

  const saveConsultation = async (sendToCashier: boolean) => {
    if (!visit) return;
    setSaving(true);
    setError("");
    setSuccessMsg("");

    try {
      const payload = {
        visitId: visit.id,
        bloodPressureSys: vitals.bloodPressureSys
          ? Number(vitals.bloodPressureSys)
          : null,
        bloodPressureDia: vitals.bloodPressureDia
          ? Number(vitals.bloodPressureDia)
          : null,
        weightKg: vitals.weightKg ? Number(vitals.weightKg) : null,
        heightCm: vitals.heightCm ? Number(vitals.heightCm) : null,
        temperatureC: vitals.temperatureC ? Number(vitals.temperatureC) : null,
        heartRateBpm: vitals.heartRateBpm ? Number(vitals.heartRateBpm) : null,
        bloodSugar: vitals.bloodSugar ? Number(vitals.bloodSugar) : null,
        oxygenSat: vitals.oxygenSat ? Number(vitals.oxygenSat) : null,
        bodySystemsAnalysis: systems,
        machineSummary,
        diagnosis,
        clinicalNotes,
        recommendations,
        reportFileUrl: reportFile?.url || null,
        reportFileName: reportFile?.fileName || null,
        reportFileType: reportFile?.fileType || null,
        prescriptions,
        sendToCashier,
      };

      const res = await fetch("/api/consultations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Impossible d'enregistrer la consultation.");
        return;
      }

      if (sendToCashier) {
        router.push("/consultations");
        router.refresh();
      } else {
        setSuccessMsg("Brouillon du bilan corporel enregistré.");
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-sm text-[#647a73]">
        Chargement du dossier de consultation machine...
      </div>
    );
  }

  if (!visit) {
    return (
      <div className="p-12 text-center">
        <p className="text-sm font-semibold text-[#0b1815]">
          Visite introuvable.
        </p>
        <Link href="/consultations" className="text-xs text-[#0b4f3a] underline">
          Retour à la file spécialiste
        </Link>
      </div>
    );
  }

  const age = calculateAge(visit.patient.dateOfBirth);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs text-[#647a73]">
        <Link
          href="/consultations"
          className="inline-flex items-center gap-1 hover:text-[#0b4f3a] font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Retour aux consultations
        </Link>
        <span>/</span>
        <span className="font-mono text-[#0b1815]">{visit.visitCode}</span>
      </div>

      <PageHeader
        eyebrow={`Carnet ${visit.patient.carnetNumber} · Passage Machine`}
        title={`${visit.patient.firstName} ${visit.patient.lastName}`}
        description={`${visit.patient.gender === "FEMALE" ? "Patiente" : "Patient"}${age !== null ? `, ${age} ans` : ""} · ${visit.patient.phone}${visit.patient.allergies ? ` · Allergies : ${visit.patient.allergies}` : ""}`}
        actions={
          <>
            <Button
              variant="outline"
              disabled={saving}
              onClick={() => saveConsultation(false)}
            >
              <Save className="w-4 h-4" />
              Enregistrer brouillon
            </Button>
            <Button disabled={saving} onClick={() => saveConsultation(true)}>
              <Send className="w-4 h-4" />
              {saving
                ? "Validation..."
                : "Valider et transférer à la caisse"}
            </Button>
          </>
        }
      />

      {error && (
        <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Colonne principale : Constantes + Machine + Rapport */}
        <div className="xl:col-span-7 space-y-6">
          {/* 1. Constantes vitales */}
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <HeartPulse className="w-4 h-4 text-[#0b4f3a]" />
                <h2 className="text-sm font-bold text-[#0b1815]">
                  Constantes Vitales & Biométrie
                </h2>
              </div>
              {bmi !== null && (
                <span className="px-2.5 py-1 rounded-lg bg-[#eff6f2] border border-[#cfe5da] text-xs font-mono font-bold text-[#0b4f3a]">
                  IMC calculé : {bmi} kg/m²
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <div>
                <label className={labelClass}>Tension Sys. (mmHg)</label>
                <input
                  type="number"
                  value={vitals.bloodPressureSys}
                  onChange={(e) =>
                    setVitals({ ...vitals, bloodPressureSys: e.target.value })
                  }
                  placeholder="120"
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className={labelClass}>Tension Dia. (mmHg)</label>
                <input
                  type="number"
                  value={vitals.bloodPressureDia}
                  onChange={(e) =>
                    setVitals({ ...vitals, bloodPressureDia: e.target.value })
                  }
                  placeholder="80"
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className={labelClass}>Poids (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={vitals.weightKg}
                  onChange={(e) =>
                    setVitals({ ...vitals, weightKg: e.target.value })
                  }
                  placeholder="72.5"
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className={labelClass}>Taille (cm)</label>
                <input
                  type="number"
                  value={vitals.heightCm}
                  onChange={(e) =>
                    setVitals({ ...vitals, heightCm: e.target.value })
                  }
                  placeholder="172"
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className={labelClass}>Température (°C)</label>
                <input
                  type="number"
                  step="0.1"
                  value={vitals.temperatureC}
                  onChange={(e) =>
                    setVitals({ ...vitals, temperatureC: e.target.value })
                  }
                  placeholder="36.8"
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className={labelClass}>Pouls (bpm)</label>
                <input
                  type="number"
                  value={vitals.heartRateBpm}
                  onChange={(e) =>
                    setVitals({ ...vitals, heartRateBpm: e.target.value })
                  }
                  placeholder="74"
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className={labelClass}>Glycémie (g/L)</label>
                <input
                  type="number"
                  step="0.01"
                  value={vitals.bloodSugar}
                  onChange={(e) =>
                    setVitals({ ...vitals, bloodSugar: e.target.value })
                  }
                  placeholder="0.95"
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className={labelClass}>SpO2 (%)</label>
                <input
                  type="number"
                  value={vitals.oxygenSat}
                  onChange={(e) =>
                    setVitals({ ...vitals, oxygenSat: e.target.value })
                  }
                  placeholder="98"
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>
          </Card>

          {/* 2. Analyse Machine des systèmes corporels */}
          <Card className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <Activity className="w-4 h-4 text-[#0b4f3a]" />
                <div>
                  <h2 className="text-sm font-bold text-[#0b1815]">
                    Lecture Machine Corporelle par Système
                  </h2>
                  <p className="text-xs text-[#647a73]">
                    Indiquez le niveau détecté, le score et les observations de la
                    machine
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {systems.map((sys, idx) => (
                <div
                  key={`${sys.system}-${idx}`}
                  className="p-3.5 rounded-xl border border-[#e2e9e6] bg-[#fafcfb] space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0b1815]">
                      {sys.system}
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="inline-flex rounded-lg border border-[#d6e0dc] overflow-hidden bg-white">
                        {(["NORMAL", "VIGILANCE", "ANOMALIE"] as const).map(
                          (level) => (
                            <button
                              key={level}
                              type="button"
                              onClick={() =>
                                updateSystem(idx, {
                                  status: level,
                                  score:
                                    level === "NORMAL"
                                      ? 88
                                      : level === "VIGILANCE"
                                        ? 70
                                        : 52,
                                })
                              }
                              className={cn(
                                "px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer",
                                sys.status === level
                                  ? level === "NORMAL"
                                    ? "bg-emerald-600 text-white"
                                    : level === "VIGILANCE"
                                      ? "bg-amber-500 text-white"
                                      : "bg-rose-600 text-white"
                                  : "text-[#5d736c] hover:bg-[#f2f6f4]"
                              )}
                            >
                              {level === "NORMAL"
                                ? "Normal"
                                : level === "VIGILANCE"
                                  ? "Vigilance"
                                  : "Anomalie"}
                            </button>
                          )
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={sys.score}
                          onChange={(e) =>
                            updateSystem(idx, {
                              score: Math.min(
                                100,
                                Math.max(0, Number(e.target.value) || 0)
                              ),
                            })
                          }
                          className="w-14 h-7 px-2 rounded-lg border border-[#d6e0dc] bg-white text-right font-mono text-xs font-bold"
                        />
                        <span className="text-[11px] font-mono text-[#647a73]">
                          /100
                        </span>
                      </div>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={sys.findings}
                    onChange={(e) =>
                      updateSystem(idx, { findings: e.target.value })
                    }
                    placeholder="Observation relevée sur la machine pour ce système..."
                    className="w-full h-9 px-3 rounded-lg border border-[#dce5e1] bg-white text-xs text-[#0b1815] placeholder:text-[#8ea09a] focus:outline-none focus:border-[#0f6b4e]"
                  />
                </div>
              ))}
            </div>

            {/* Ajouter un paramètre machine personnalisé */}
            <div className="mt-4 flex gap-2">
              <input
                type="text"
                value={customSystemName}
                onChange={(e) => setCustomSystemName(e.target.value)}
                placeholder="Ajouter un autre indicateur machine (ex. Prostate, Thyroïde, Micro-éléments...)"
                className={inputClass}
              />
              <Button
                type="button"
                variant="secondary"
                onClick={addCustomSystem}
              >
                <Plus className="w-4 h-4" />
                Ajouter
              </Button>
            </div>
          </Card>

          {/* 3. Import du rapport machine & Synthèse */}
          <Card className="p-6 space-y-4">
            <h2 className="text-sm font-bold text-[#0b1815]">
              Rapport Machine (PDF / Image) & Synthèse Clinique
            </h2>

            <div className="p-4 rounded-xl border border-dashed border-[#b7cbc2] bg-[#f7faf8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white border border-[#dce5e1] text-[#0b4f3a] flex items-center justify-center">
                  <Upload className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#0b1815]">
                    {reportFile
                      ? reportFile.fileName
                      : "Joindre le rapport imprimé ou exporté par la machine"}
                  </p>
                  <p className="text-[11px] text-[#647a73]">
                    Formats acceptés : PDF, PNG, JPG, WebP (max 10 Mo)
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {reportFile && (
                  <a
                    href={reportFile.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#d6e0dc] text-xs font-semibold text-[#0b4f3a] hover:bg-[#eff5f2]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Ouvrir
                  </a>
                )}
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0b4f3a] hover:bg-[#093e2e] text-white text-xs font-semibold cursor-pointer transition-colors">
                  <FileText className="w-3.5 h-3.5" />
                  <span>{uploading ? "Import..." : "Importer fichier"}</span>
                  <input
                    type="file"
                    accept=".pdf,image/png,image/jpeg,image/webp"
                    onChange={handleUploadReport}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div>
              <label className={labelClass}>Résumé de la lecture machine</label>
              <textarea
                rows={2}
                value={machineSummary}
                onChange={(e) => setMachineSummary(e.target.value)}
                className={textareaClass}
                placeholder="Synthèse globale des paramètres corporels détectés..."
              />
            </div>

            <div>
              <label className={labelClass}>Diagnostic / Orientation clinique</label>
              <input
                type="text"
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                className={inputClass}
                placeholder="Ex. Terrain hypertensif modéré et surcharge hépatique"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelClass}>Notes cliniques privées</label>
                <textarea
                  rows={2}
                  value={clinicalNotes}
                  onChange={(e) => setClinicalNotes(e.target.value)}
                  className={textareaClass}
                  placeholder="Observations complémentaires..."
                />
              </div>
              <div>
                <label className={labelClass}>
                  Recommandations hygiéno-diététiques
                </label>
                <textarea
                  rows={2}
                  value={recommendations}
                  onChange={(e) => setRecommendations(e.target.value)}
                  className={textareaClass}
                  placeholder="Hydratation, alimentation, prochain contrôle..."
                />
              </div>
            </div>
          </Card>
        </div>

        {/* Colonne droite : Prescriptions Shineway (Shinny) */}
        <div className="xl:col-span-5 space-y-6 xl:sticky xl:top-20">
          <Card className="p-6">
            <div className="pb-4 mb-4 border-b border-[#e8efec]">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#0f6b4e]">
                Partenaire Shineway (Shinny)
              </p>
              <h2 className="text-base font-bold text-[#0b1815] mt-0.5">
                Ordonnance & Produits Prescrits
              </h2>
              <p className="text-xs text-[#647a73]">
                Ces prescriptions seront automatiquement transmises à la caisse
                pour dispensation.
              </p>
            </div>

            <div className="flex gap-2 mb-5">
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className={inputClass}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {formatFCFA(p.sellingPrice)} (Stock:{" "}
                    {p.stockQuantity})
                  </option>
                ))}
              </select>
              <Button type="button" onClick={addPrescription} className="shrink-0">
                <Plus className="w-4 h-4" />
                Prescrire
              </Button>
            </div>

            <div className="space-y-3">
              {prescriptions.map((row, index) => {
                const product = products.find((p) => p.id === row.productId);
                return (
                  <div
                    key={row.productId}
                    className="p-4 rounded-xl border border-[#dce5e1] bg-[#f9fbfa] space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[#0b1815]">
                          {product?.name || "Produit Shineway"}
                        </p>
                        <p className="text-[11px] text-[#647a73]">
                          <span className="font-mono">{product?.sku}</span> ·{" "}
                          {formatFCFA(product?.sellingPrice)} · Stock :{" "}
                          <span
                            className={cn(
                              "font-mono font-bold",
                              (product?.stockQuantity ?? 0) <
                                row.quantityPrescribed
                                ? "text-rose-600"
                                : "text-emerald-700"
                            )}
                          >
                            {product?.stockQuantity ?? 0}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setPrescriptions((prev) =>
                            prev.filter((_, i) => i !== index)
                          )
                        }
                        className="p-1.5 rounded-lg text-[#7c9089] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label className="text-[10px] font-bold uppercase text-[#647a73] block mb-1">
                          Quantité
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={row.quantityPrescribed}
                          onChange={(e) =>
                            setPrescriptions((prev) =>
                              prev.map((r, i) =>
                                i === index
                                  ? {
                                      ...r,
                                      quantityPrescribed: Math.max(
                                        1,
                                        Number(e.target.value) || 1
                                      ),
                                    }
                                  : r
                              )
                            )
                          }
                          className="w-full h-8 px-2.5 rounded-lg border border-[#d6e0dc] bg-white font-mono text-xs font-bold"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold uppercase text-[#647a73] block mb-1">
                          Durée (j)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={row.durationDays}
                          onChange={(e) =>
                            setPrescriptions((prev) =>
                              prev.map((r, i) =>
                                i === index
                                  ? {
                                      ...r,
                                      durationDays: Math.max(
                                        1,
                                        Number(e.target.value) || 1
                                      ),
                                    }
                                  : r
                              )
                            )
                          }
                          className="w-full h-8 px-2.5 rounded-lg border border-[#d6e0dc] bg-white font-mono text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold uppercase text-[#647a73] block mb-1">
                          Priorité
                        </label>
                        <select
                          value={row.priority}
                          onChange={(e) =>
                            setPrescriptions((prev) =>
                              prev.map((r, i) =>
                                i === index
                                  ? {
                                      ...r,
                                      priority: e.target.value as
                                        | "ESSENTIAL"
                                        | "COMPLEMENTARY",
                                    }
                                  : r
                              )
                            )
                          }
                          className="w-full h-8 px-2 rounded-lg border border-[#d6e0dc] bg-white text-xs"
                        >
                          <option value="ESSENTIAL">Essentiel</option>
                          <option value="COMPLEMENTARY">Complément</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase text-[#647a73] block mb-1">
                        Posologie
                      </label>
                      <input
                        type="text"
                        value={row.dosage}
                        onChange={(e) =>
                          setPrescriptions((prev) =>
                            prev.map((r, i) =>
                              i === index ? { ...r, dosage: e.target.value } : r
                            )
                          )
                        }
                        className="w-full h-8 px-2.5 rounded-lg border border-[#d6e0dc] bg-white text-xs"
                      />
                    </div>
                  </div>
                );
              })}

              {prescriptions.length === 0 && (
                <div className="py-8 text-center text-xs text-[#647a73] border border-dashed border-[#dce5e1] rounded-xl">
                  Aucun médicament Shineway prescrit pour l&apos;instant.
                </div>
              )}
            </div>

            {prescriptions.length > 0 && (
              <div className="mt-5 pt-4 border-t border-[#e8efec] flex items-center justify-between">
                <span className="text-xs font-medium text-[#5d736c]">
                  Estimation ordonnance ({prescriptions.length} ligne(s))
                </span>
                <span className="text-base font-bold font-mono text-[#0b4f3a]">
                  {formatFCFA(
                    prescriptions.reduce((sum, r) => {
                      const prod = products.find((p) => p.id === r.productId);
                      return sum + (prod?.sellingPrice || 0) * r.quantityPrescribed;
                    }, 0)
                  )}
                </span>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
