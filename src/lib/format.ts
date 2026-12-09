export function formatFCFA(amount: number | null | undefined): string {
  const value = Math.round(amount ?? 0);
  const formatted = new Intl.NumberFormat("fr-FR", {
    maximumFractionDigits: 0,
  })
    .format(value)
    .replace(/\u202f|\u00a0/g, " ");
  return `${formatted} FCFA`;
}

export function formatNumber(value: number | null | undefined): string {
  return new Intl.NumberFormat("fr-FR")
    .format(value ?? 0)
    .replace(/\u202f|\u00a0/g, " ");
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Douala",
  }).format(d);
}

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Douala",
  }).format(d);
}

export function formatTime(date: string | Date | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Douala",
  }).format(d);
}

export function calculateAge(dob: string | Date | null | undefined): number | null {
  if (!dob) return null;
  const birth = typeof dob === "string" ? new Date(dob) : dob;
  if (Number.isNaN(birth.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

export function calculateBMI(
  weightKg?: number | null,
  heightCm?: number | null
): number | null {
  if (!weightKg || !heightCm || heightCm <= 0) return null;
  const h = heightCm / 100;
  return Math.round((weightKg / (h * h)) * 10) / 10;
}

export const VISIT_STATUS_LABELS: Record<
  string,
  { label: string; badgeClass: string; dotClass: string }
> = {
  WAITING_CONSULTATION: {
    label: "Attente machine",
    badgeClass: "bg-sky-50 text-sky-800 border-sky-200",
    dotClass: "bg-sky-500",
  },
  IN_CONSULTATION: {
    label: "En consultation",
    badgeClass: "bg-teal-50 text-teal-800 border-teal-200",
    dotClass: "bg-teal-500",
  },
  WAITING_PAYMENT: {
    label: "À la caisse",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    dotClass: "bg-amber-500",
  },
  COMPLETED: {
    label: "Terminé / Sorti",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    dotClass: "bg-emerald-500",
  },
  CANCELLED: {
    label: "Annulé",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
    dotClass: "bg-slate-400",
  },
};

export const INVOICE_STATUS_LABELS: Record<
  string,
  { label: string; badgeClass: string }
> = {
  PAID: {
    label: "Soldée",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  PARTIAL: {
    label: "Paiement partiel",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  UNPAID: {
    label: "Crédit impayé",
    badgeClass: "bg-rose-50 text-rose-800 border-rose-200",
  },
  CANCELLED: {
    label: "Annulée",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  CASH: "Espèces (FCFA)",
  ORANGE_MONEY: "Orange Money",
  MTN_MOMO: "MTN Mobile Money",
  BANK_TRANSFER: "Virement / Carte",
};

export const STOCK_MOVEMENT_LABELS: Record<
  string,
  { label: string; badgeClass: string }
> = {
  RESTOCK_SHINEWAY: {
    label: "Réception Shineway",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  SALE_OUT: {
    label: "Dispensation / Vente",
    badgeClass: "bg-sky-50 text-sky-800 border-sky-200",
  },
  ADJUSTMENT: {
    label: "Ajustement inventaire",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  RETURN: {
    label: "Retour patient",
    badgeClass: "bg-teal-50 text-teal-800 border-teal-200",
  },
  EXPIRED: {
    label: "Périmé / Retrait",
    badgeClass: "bg-rose-50 text-rose-800 border-rose-200",
  },
};
