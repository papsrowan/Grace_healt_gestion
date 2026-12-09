"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Activity,
  Clock,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  User,
  FileText,
} from "lucide-react";
import {
  Card,
  PageHeader,
  StatusPill,
  Button,
  EmptyState,
} from "@/components/ui/Primitives";
import {
  formatDateTime,
  formatTime,
  calculateAge,
  VISIT_STATUS_LABELS,
} from "@/lib/format";

interface QueueVisit {
  id: string;
  visitCode: string;
  visitType: string;
  status: string;
  reason: string | null;
  checkedInAt: string;
  patient: {
    id: string;
    carnetNumber: string;
    firstName: string;
    lastName: string;
    gender: string;
    dateOfBirth: string | null;
    phone: string;
    quarter: string | null;
  };
  consultation?: {
    id: string;
    diagnosis: string | null;
    specialist: { fullName: string };
    prescriptions: Array<{ id: string }>;
  } | null;
}

export default function ConsultationsQueuePage() {
  const [visits, setVisits] = useState<QueueVisit[]>([]);
  const [loading, setLoading] = useState(true);

  const loadVisits = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/visits", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setVisits(
          (data.visits || []).filter(
            (v: QueueVisit) => v.visitType === "CONSULTATION"
          )
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVisits();
  }, [loadVisits]);

  const activeQueue = visits.filter(
    (v) =>
      v.status === "WAITING_CONSULTATION" || v.status === "IN_CONSULTATION"
  );
  const completedList = visits.filter(
    (v) => v.status === "WAITING_PAYMENT" || v.status === "COMPLETED"
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Étape 02 · Poste Spécialiste & Machine"
        title="Consultations & Bilan Corporel Machine"
        description="Appelez les patients depuis la file d'attente, réalisez la lecture corporelle sur la machine et établissez les prescriptions Shineway."
        actions={
          <Button variant="outline" size="sm" onClick={loadVisits}>
            <RefreshCw className="w-3.5 h-3.5" />
            Actualiser
          </Button>
        }
      />

      {/* File active spécialiste */}
      <Card className="overflow-hidden">
        <div className="px-6 py-4 border-b border-[#e8efec] flex items-center justify-between bg-[#f8fbf9]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0b4f3a] text-white flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#0b1815]">
                Patients en attente ou en cours devant la machine
              </h2>
              <p className="text-xs text-[#647a73]">
                {activeQueue.length} dossier(s) prêt(s) pour examen
              </p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-xs text-[#647a73]">
            Chargement de la file spécialiste...
          </div>
        ) : activeQueue.length === 0 ? (
          <EmptyState
            icon={<Clock className="w-5 h-5" />}
            title="Aucun patient en attente"
            description="Dès qu'un patient achète un carnet à l'accueil pour une consultation, il apparaît instantanément ici."
            action={
              <Link href="/accueil">
                <Button size="sm">Aller à l&apos;accueil</Button>
              </Link>
            }
          />
        ) : (
          <div className="divide-y divide-[#eef3f1]">
            {activeQueue.map((visit) => {
              const st = VISIT_STATUS_LABELS[visit.status];
              const age = calculateAge(visit.patient.dateOfBirth);
              return (
                <div
                  key={visit.id}
                  className="px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#f9fbfa] transition-colors"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-[#eff4f2] text-[#0b4f3a] flex items-center justify-center shrink-0 mt-0.5">
                      <User className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-[#0b1815]">
                          {visit.patient.firstName} {visit.patient.lastName}
                        </h3>
                        <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-[#eff4f2] text-[#0b4f3a]">
                          {visit.patient.carnetNumber}
                        </span>
                        {st && (
                          <StatusPill
                            label={st.label}
                            className={st.badgeClass}
                            dotClass={st.dotClass}
                            pulse
                          />
                        )}
                      </div>
                      <p className="text-xs text-[#5d736c] mt-1">
                        {visit.patient.gender === "FEMALE" ? "Femme" : "Homme"}
                        {age !== null ? ` · ${age} ans` : ""} ·{" "}
                        {visit.patient.phone} · Arrivée{" "}
                        <span className="font-mono">
                          {formatTime(visit.checkedInAt)}
                        </span>
                      </p>
                      {visit.reason && (
                        <p className="text-xs text-[#334842] mt-1.5 font-medium">
                          Motif : {visit.reason}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <Link
                      href={`/patients/${visit.patient.id}`}
                      className="px-3 py-2 rounded-xl border border-[#d6e0dc] text-xs font-semibold text-[#334842] hover:bg-[#f1f5f3] transition-colors"
                    >
                      Historique
                    </Link>
                    <Link
                      href={`/consultations/${visit.id}`}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0b4f3a] hover:bg-[#093e2e] text-white text-xs font-semibold transition-colors shadow-xs"
                    >
                      <span>
                        {visit.status === "IN_CONSULTATION"
                          ? "Poursuivre le bilan"
                          : "Démarrer la machine"}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Consultations récentes */}
      <Card className="overflow-hidden">
        <div className="px-6 py-4 border-b border-[#e8efec] flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-[#0f6b4e]" />
          <h2 className="text-sm font-bold text-[#0b1815]">
            Consultations réalisées & transférées à la caisse
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#e8efec] bg-[#f8faf9] text-[11px] font-bold uppercase tracking-wider text-[#647a73]">
                <th className="py-3 px-5">Patient & Carnet</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Diagnostic / Synthèse</th>
                <th className="py-3 px-4">Prescriptions</th>
                <th className="py-3 px-4">Statut</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef3f1] text-xs">
              {completedList.slice(0, 12).map((v) => {
                const st = VISIT_STATUS_LABELS[v.status];
                return (
                  <tr key={v.id} className="hover:bg-[#f9fbfa]">
                    <td className="py-3.5 px-5">
                      <p className="font-bold text-[#0b1815]">
                        {v.patient.firstName} {v.patient.lastName}
                      </p>
                      <p className="font-mono text-[11px] text-[#647a73]">
                        {v.patient.carnetNumber}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#5d736c]">
                      {formatDateTime(v.checkedInAt)}
                    </td>
                    <td className="py-3.5 px-4 text-[#334842] max-w-xs truncate">
                      {v.consultation?.diagnosis || v.reason || "Bilan corporel"}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#0b4f3a]">
                      {v.consultation?.prescriptions.length ?? 0} produit(s)
                    </td>
                    <td className="py-3.5 px-4">
                      {st && (
                        <StatusPill
                          label={st.label}
                          className={st.badgeClass}
                          dotClass={st.dotClass}
                        />
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <Link
                        href={`/consultations/${v.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0b4f3a] hover:underline"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Consulter
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {completedList.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#647a73]">
                    Aucune consultation terminée pour le moment.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
