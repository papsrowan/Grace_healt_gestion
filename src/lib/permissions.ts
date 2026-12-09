export type AppRole =
  | "ADMIN"
  | "RECEPTION"
  | "SPECIALIST"
  | "CASHIER"
  | "STOCK_MANAGER";

export interface RoleMeta {
  label: string;
  shortLabel: string;
  description: string;
  defaultPath: string;
  allowedSections: string[];
  accentClass: string;
}

export const ROLE_META: Record<AppRole, RoleMeta> = {
  ADMIN: {
    label: "Administrateur 360°",
    shortLabel: "Admin 360°",
    description: "Vision complète de la clinique, finances, stocks, patients et personnel",
    defaultPath: "/",
    allowedSections: [
      "dashboard",
      "accueil",
      "consultations",
      "caisse",
      "creances",
      "patients",
      "stocks",
      "parametres",
    ],
    accentClass: "bg-emerald-950 text-emerald-50 border-emerald-800",
  },
  RECEPTION: {
    label: "Accueil & Carnets",
    shortLabel: "Accueil",
    description: "Enregistrement patients, délivrance de carnets et orientation",
    defaultPath: "/accueil",
    allowedSections: ["dashboard", "accueil", "patients"],
    accentClass: "bg-sky-50 text-sky-900 border-sky-200",
  },
  SPECIALIST: {
    label: "Spécialiste Machine",
    shortLabel: "Spécialiste",
    description: "Bilans corporels machine, constantes et prescriptions Shineway",
    defaultPath: "/consultations",
    allowedSections: ["dashboard", "consultations", "patients", "stocks"],
    accentClass: "bg-teal-50 text-teal-900 border-teal-200",
  },
  CASHIER: {
    label: "Caisse & Facturation",
    shortLabel: "Caisse",
    description: "Encaissements, reçus/factures, paiements différés et recouvrement",
    defaultPath: "/caisse",
    allowedSections: ["dashboard", "caisse", "creances", "patients", "stocks"],
    accentClass: "bg-amber-50 text-amber-900 border-amber-200",
  },
  STOCK_MANAGER: {
    label: "Gestionnaire Stock",
    shortLabel: "Stock Shineway",
    description: "Catalogue Shineway, approvisionnements, lots et mouvements",
    defaultPath: "/stocks",
    allowedSections: ["dashboard", "stocks"],
    accentClass: "bg-slate-100 text-slate-900 border-slate-300",
  },
};

export function canAccessSection(role: AppRole, section: string): boolean {
  return ROLE_META[role]?.allowedSections.includes(section) ?? false;
}
