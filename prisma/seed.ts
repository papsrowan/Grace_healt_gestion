import {
  PrismaClient,
  Role,
  Gender,
  VisitType,
  VisitStatus,
  PrescriptionPriority,
  StockMovementType,
  InvoiceStatus,
  InvoiceItemType,
  PaymentMethod,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function daysAgo(days: number, hoursOffset = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(d.getHours() - hoursOffset);
  return d;
}

function daysFromNow(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

async function main() {
  console.log("Initialisation de la base de données Grace Health Douala...");

  // Nettoyage ordonné pour idempotence
  await prisma.payment.deleteMany();
  await prisma.invoiceItem.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.prescriptionItem.deleteMany();
  await prisma.consultation.deleteMany();
  await prisma.visit.deleteMany();
  await prisma.supplierOrderItem.deleteMany();
  await prisma.supplierOrder.deleteMany();
  await prisma.stockMovement.deleteMany();
  await prisma.product.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.user.deleteMany();

  // 1. Paramètres du centre Grace Health
  await prisma.clinicSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      clinicName: "Grace Health",
      partnerName: "Shineway (Shinny)",
      tagline: "Centre de Santé & Bien-être Holistique — Douala",
      city: "Douala, Cameroun",
      address: "Rue Koloko, Bonapriso — Douala",
      phone: "+237 699 42 18 05",
      email: "contact@gracehealth-douala.cm",
      taxId: "NIU M042618920411K",
      defaultCarnetPrice: 2000,
      currency: "FCFA",
      invoiceFooter:
        "Merci de votre confiance. Les produits Shineway dispensés font l'objet d'un accompagnement thérapeutique chez Grace Health Douala.",
    },
  });

  // 2. Utilisateurs (5 rôles métier)
  const passwordHash = await bcrypt.hash("Grace2026!", 10);

  const admin = await prisma.user.create({
    data: {
      fullName: "Dr. Emmanuel Ndoumbe",
      email: "admin@gracehealth.cm",
      passwordHash,
      role: Role.ADMIN,
      specialty: "Direction Médicale & Administrative",
      phone: "+237 699 10 22 01",
    },
  });

  const reception = await prisma.user.create({
    data: {
      fullName: "Sandrine Eyenga",
      email: "accueil@gracehealth.cm",
      passwordHash,
      role: Role.RECEPTION,
      specialty: "Accueil & Gestion des Carnets",
      phone: "+237 677 31 44 12",
    },
  });

  const specialist1 = await prisma.user.create({
    data: {
      fullName: "Spécialiste Clarisse Mbarga",
      email: "specialiste@gracehealth.cm",
      passwordHash,
      role: Role.SPECIALIST,
      specialty: "Analyse Corporelle & Biothérapie Shineway",
      phone: "+237 696 55 80 19",
    },
  });

  const specialist2 = await prisma.user.create({
    data: {
      fullName: "Spécialiste Patrick Kamga",
      email: "kamga@gracehealth.cm",
      passwordHash,
      role: Role.SPECIALIST,
      specialty: "Bilan Quantique & Nutrition Cellulaire",
      phone: "+237 655 18 93 40",
    },
  });

  const cashier = await prisma.user.create({
    data: {
      fullName: "Hervé Tchoupo",
      email: "caisse@gracehealth.cm",
      passwordHash,
      role: Role.CASHIER,
      specialty: "Caisse, Facturation & Recouvrement",
      phone: "+237 678 90 14 66",
    },
  });

  const stockManager = await prisma.user.create({
    data: {
      fullName: "Mireille Fotso",
      email: "stock@gracehealth.cm",
      passwordHash,
      role: Role.STOCK_MANAGER,
      specialty: "Approvisionnement & Stock Shineway",
      phone: "+237 691 74 28 33",
    },
  });

  // 3. Catalogue Produits Shineway (Shinny)
  const productSeeds = [
    {
      sku: "SHW-001",
      name: "Shineway Cordyceps Plus",
      category: "Immunité & Vitalité",
      description: "Soutien immunitaire profond, énergie cellulaire et fonction respiratoire.",
      unit: "Flacon (60 gélules)",
      purchasePrice: 12000,
      sellingPrice: 18500,
      stockQuantity: 34,
      minStockLevel: 10,
      batchNumber: "SH-26A14",
      expiryDate: daysFromNow(420),
    },
    {
      sku: "SHW-002",
      name: "Shinny Cardio-Clear",
      category: "Cardiovasculaire",
      description: "Régulation de la microcirculation sanguine et équilibre tensionnel.",
      unit: "Boîte (30 capsules)",
      purchasePrice: 14500,
      sellingPrice: 22000,
      stockQuantity: 28,
      minStockLevel: 10,
      batchNumber: "SH-26B02",
      expiryDate: daysFromNow(365),
    },
    {
      sku: "SHW-003",
      name: "Shineway Hepa-Detox",
      category: "Foie & Détoxification",
      description: "Protection hépatique et drainage naturel des toxines métaboliques.",
      unit: "Flacon (60 comprimés)",
      purchasePrice: 10500,
      sellingPrice: 16000,
      stockQuantity: 7,
      minStockLevel: 10,
      batchNumber: "SH-25K91",
      expiryDate: daysFromNow(180),
    },
    {
      sku: "SHW-004",
      name: "Shinny Glyco-Balance",
      category: "Métabolisme & Glycémie",
      description: "Accompagnement naturel de l'équilibre glycémique et pancréatique.",
      unit: "Boîte (60 gélules)",
      purchasePrice: 13000,
      sellingPrice: 19500,
      stockQuantity: 22,
      minStockLevel: 8,
      batchNumber: "SH-26C10",
      expiryDate: daysFromNow(400),
    },
    {
      sku: "SHW-005",
      name: "Shineway Arthro-Flex",
      category: "Ostéo-Articulaire",
      description: "Confort articulaire, régénération cartilagineuse et apaisement musculaire.",
      unit: "Flacon (90 comprimés)",
      purchasePrice: 11500,
      sellingPrice: 17500,
      stockQuantity: 19,
      minStockLevel: 8,
      batchNumber: "SH-26A22",
      expiryDate: daysFromNow(310),
    },
    {
      sku: "SHW-006",
      name: "Shinny Gastro-Calm",
      category: "Système Digestif",
      description: "Apaisement de la muqueuse gastrique et équilibre du microbiote intestinal.",
      unit: "Boîte (24 sachets)",
      purchasePrice: 8000,
      sellingPrice: 12500,
      stockQuantity: 41,
      minStockLevel: 12,
      batchNumber: "SH-26D04",
      expiryDate: daysFromNow(450),
    },
    {
      sku: "SHW-007",
      name: "Shineway Reishi Essence",
      category: "Immunité & Vitalité",
      description: "Extrait concentré de Ganoderma pour résistance au stress et récupération.",
      unit: "Flacon (60 gélules)",
      purchasePrice: 15000,
      sellingPrice: 23500,
      stockQuantity: 4,
      minStockLevel: 8,
      batchNumber: "SH-25M18",
      expiryDate: daysFromNow(95),
    },
    {
      sku: "SHW-008",
      name: "Shinny Renal-Pure",
      category: "Fonction Rénale",
      description: "Soutien de la filtration rénale et confort des voies urinaires.",
      unit: "Flacon (60 gélules)",
      purchasePrice: 11000,
      sellingPrice: 16500,
      stockQuantity: 18,
      minStockLevel: 8,
      batchNumber: "SH-26B19",
      expiryDate: daysFromNow(280),
    },
    {
      sku: "SHW-009",
      name: "Shineway Neuro-Serenity",
      category: "Système Nerveux",
      description: "Qualité du sommeil, clarté cognitive et gestion de la fatigue nerveuse.",
      unit: "Boîte (30 gélules)",
      purchasePrice: 9500,
      sellingPrice: 15000,
      stockQuantity: 26,
      minStockLevel: 8,
      batchNumber: "SH-26C28",
      expiryDate: daysFromNow(340),
    },
    {
      sku: "SHW-010",
      name: "Shinny Femina-Harmony",
      category: "Équilibre Hormonal",
      description: "Soutien du cycle féminin, fertilité et équilibre endocrinien.",
      unit: "Flacon (60 gélules)",
      purchasePrice: 12500,
      sellingPrice: 19000,
      stockQuantity: 15,
      minStockLevel: 6,
      batchNumber: "SH-26A09",
      expiryDate: daysFromNow(390),
    },
    {
      sku: "SHW-011",
      name: "Shineway Prosta-Guard",
      category: "Santé Masculine",
      description: "Confort prostatique et vitalité masculine après 40 ans.",
      unit: "Flacon (60 capsules)",
      purchasePrice: 13500,
      sellingPrice: 21000,
      stockQuantity: 5,
      minStockLevel: 8,
      batchNumber: "SH-25J40",
      expiryDate: daysFromNow(45),
    },
    {
      sku: "SHW-012",
      name: "Shinny Spirulina Gold",
      category: "Nutrition Cellulaire",
      description: "Apport complet en acides aminés, fer biodisponible et antioxydants.",
      unit: "Pot (100 comprimés)",
      purchasePrice: 7000,
      sellingPrice: 11500,
      stockQuantity: 52,
      minStockLevel: 15,
      batchNumber: "SH-26D11",
      expiryDate: daysFromNow(500),
    },
  ];

  const products: Array<Awaited<ReturnType<typeof prisma.product.create>>> = [];
  for (const p of productSeeds) {
    const created = await prisma.product.create({ data: p });
    products.push(created);
  }

  // Enregistrement d'un bon de réception fournisseur Shineway initial
  const initialOrder = await prisma.supplierOrder.create({
    data: {
      orderNumber: "CMD-SHW-2026-001",
      supplierName: "Shineway (Shinny) — Dépôt Central Douala",
      status: "RECEIVED",
      totalCost: productSeeds.reduce((acc, p) => acc + p.purchasePrice * p.stockQuantity, 0),
      notes: "Approvisionnement mensuel certifié Shineway.",
      receivedById: stockManager.id,
      receivedAt: daysAgo(12),
      items: {
        create: products.map((p) => ({
          productId: p.id,
          quantity: p.stockQuantity + 4,
          unitCost: p.purchasePrice,
          batchNumber: p.batchNumber,
          expiryDate: p.expiryDate,
        })),
      },
    },
  });

  for (const p of products) {
    await prisma.stockMovement.create({
      data: {
        productId: p.id,
        type: StockMovementType.RESTOCK_SHINEWAY,
        quantityDelta: p.stockQuantity + 4,
        stockAfter: p.stockQuantity + 4,
        reference: initialOrder.orderNumber,
        notes: "Livraison initiale Shineway Douala",
        performedById: stockManager.id,
        createdAt: daysAgo(12),
      },
    });
  }

  // 4. Patients de Douala
  const patientsData = [
    {
      carnetNumber: "GH-2026-0001",
      firstName: "Jean-Paul",
      lastName: "Moukouri",
      gender: Gender.MALE,
      dateOfBirth: new Date("1974-05-18"),
      phone: "+237 699 24 11 08",
      quarter: "Bonapriso",
      address: "Rue des Cocotiers, Douala",
      bloodGroup: "O+",
      allergies: "Aucune connue",
      notes: "Suivi tensionnel régulier depuis 6 mois.",
    },
    {
      carnetNumber: "GH-2026-0002",
      firstName: "Marie-Claire",
      lastName: "Ngo Bikai",
      gender: Gender.FEMALE,
      dateOfBirth: new Date("1983-11-04"),
      phone: "+237 677 82 54 91",
      quarter: "Bonamoussadi",
      address: "Carrefour Market, Douala",
      bloodGroup: "A+",
      allergies: "Pénicilline",
      notes: "Fatigue chronique et troubles digestifs.",
    },
    {
      carnetNumber: "GH-2026-0003",
      firstName: "Samuel",
      lastName: "Tchatchoua",
      gender: Gender.MALE,
      dateOfBirth: new Date("1968-02-27"),
      phone: "+237 694 13 77 45",
      quarter: "Akwa",
      address: "Boulevard de la Liberté, Douala",
      bloodGroup: "B+",
      allergies: "Aucune",
      notes: "Suivi glycémique et douleurs articulaires.",
    },
    {
      carnetNumber: "GH-2026-0004",
      firstName: "Nadine",
      lastName: "Eboa",
      gender: Gender.FEMALE,
      dateOfBirth: new Date("1990-08-15"),
      phone: "+237 655 48 29 63",
      quarter: "Makepe",
      address: "Bloc L, Douala",
      bloodGroup: "O-",
      allergies: "Aucune",
      notes: "Bilan hormonal et vitalité.",
    },
    {
      carnetNumber: "GH-2026-0005",
      firstName: "Alain",
      lastName: "Kouam",
      gender: Gender.MALE,
      dateOfBirth: new Date("1979-09-30"),
      phone: "+237 698 61 03 27",
      quarter: "Logpom",
      address: "Entrée Bassong, Douala",
      bloodGroup: "AB+",
      allergies: "Sulfamides",
      notes: "Client fidèle — achats produits Shineway.",
    },
    {
      carnetNumber: "GH-2026-0006",
      firstName: "Hortense",
      lastName: "Njoya",
      gender: Gender.FEMALE,
      dateOfBirth: new Date("1986-01-12"),
      phone: "+237 675 39 88 14",
      quarter: "Bali",
      address: "Rue Koumassi, Douala",
      bloodGroup: "A-",
      allergies: "Aucune",
      notes: "Première visite recommandée par un proche.",
    },
    {
      carnetNumber: "GH-2026-0007",
      firstName: "Dieudonné",
      lastName: "Bello",
      gender: Gender.MALE,
      dateOfBirth: new Date("1963-07-09"),
      phone: "+237 690 44 19 52",
      quarter: "Deido",
      address: "Rond-point Deido, Douala",
      bloodGroup: "O+",
      allergies: "Aucune",
      notes: "Suivi prostate et tension artérielle.",
    },
    {
      carnetNumber: "GH-2026-0008",
      firstName: "Chantal",
      lastName: "Mballa",
      gender: Gender.FEMALE,
      dateOfBirth: new Date("1994-03-22"),
      phone: "+237 671 22 60 89",
      quarter: "Ndogbong",
      address: "Face IUT, Douala",
      bloodGroup: "B+",
      allergies: "Aucune",
      notes: "Troubles du sommeil et stress professionnel.",
    },
  ];

  const patients: Array<Awaited<ReturnType<typeof prisma.patient.create>>> = [];
  for (const pt of patientsData) {
    const created = await prisma.patient.create({ data: pt });
    patients.push(created);
  }

  // Helper pour trouver produit par SKU
  const prod = (sku: string) => products.find((p) => p.sku === sku)!;

  // 5. Historique riche des visites, consultations, prescriptions, factures & crédits

  // --- VISITE 1 (Il y a 8 jours) : Jean-Paul Moukouri — Consultation complète, 100% payée comptant ---
  const v1 = await prisma.visit.create({
    data: {
      visitCode: "VIS-2026-0001",
      patientId: patients[0].id,
      visitType: VisitType.CONSULTATION,
      status: VisitStatus.COMPLETED,
      carnetPurchased: true,
      carnetFee: 2000,
      reason: "Bilan cardiovasculaire et fatigue matinale",
      checkedInById: reception.id,
      checkedInAt: daysAgo(8, 3),
      completedAt: daysAgo(8, 1),
    },
  });

  const c1 = await prisma.consultation.create({
    data: {
      visitId: v1.id,
      patientId: patients[0].id,
      specialistId: specialist1.id,
      bloodPressureSys: 148,
      bloodPressureDia: 92,
      weightKg: 86,
      heightCm: 176,
      bmi: 27.8,
      temperatureC: 36.8,
      heartRateBpm: 78,
      bloodSugar: 1.04,
      oxygenSat: 98,
      bodySystemsAnalysis: [
        { system: "Cardiovasculaire", status: "ANOMALIE", score: 62, findings: "Résistance vasculaire périphérique élevée" },
        { system: "Hépatique", status: "VIGILANCE", score: 74, findings: "Légère surcharge lipidique hépatique" },
        { system: "Rénal", status: "NORMAL", score: 89, findings: "Filtration satisfaisante" },
        { system: "Digestif", status: "NORMAL", score: 86, findings: "Transit régulier" },
        { system: "Immunitaire", status: "VIGILANCE", score: 75, findings: "Fatigue cellulaire modérée" },
      ],
      machineSummary: "Analyseur quantique : terrain hypertensif modéré avec légère surcharge hépatique.",
      diagnosis: "Hypertension légère à surveiller et besoin de drainage hépatique",
      clinicalNotes: "Patient coopératif. Réduction du sel recommandée.",
      recommendations: "Cure Shineway 30 jours + contrôle machine dans 4 semaines.",
      startedAt: daysAgo(8, 2),
      completedAt: daysAgo(8, 1),
    },
  });

  const p1_1 = await prisma.prescriptionItem.create({
    data: {
      consultationId: c1.id,
      productId: prod("SHW-002").id,
      quantityPrescribed: 2,
      dosage: "1 capsule matin et soir après repas",
      durationDays: 30,
      priority: PrescriptionPriority.ESSENTIAL,
    },
  });
  const p1_2 = await prisma.prescriptionItem.create({
    data: {
      consultationId: c1.id,
      productId: prod("SHW-003").id,
      quantityPrescribed: 1,
      dosage: "2 comprimés le soir avec grand verre d'eau",
      durationDays: 30,
      priority: PrescriptionPriority.COMPLEMENTARY,
    },
  });

  const inv1Total = 2000 + prod("SHW-002").sellingPrice * 2 + prod("SHW-003").sellingPrice;
  const inv1 = await prisma.invoice.create({
    data: {
      invoiceNumber: "FAC-2026-0001",
      patientId: patients[0].id,
      visitId: v1.id,
      status: InvoiceStatus.PAID,
      subtotal: inv1Total,
      discount: 0,
      totalAmount: inv1Total,
      amountPaid: inv1Total,
      balanceDue: 0,
      isDeferred: false,
      createdAt: daysAgo(8, 1),
      items: {
        create: [
          {
            itemType: InvoiceItemType.CARNET,
            label: "Carnet de consultation Grace Health",
            quantity: 1,
            unitPrice: 2000,
            totalPrice: 2000,
          },
          {
            itemType: InvoiceItemType.PRODUCT,
            productId: prod("SHW-002").id,
            prescriptionItemId: p1_1.id,
            label: prod("SHW-002").name,
            quantity: 2,
            unitPrice: prod("SHW-002").sellingPrice,
            totalPrice: prod("SHW-002").sellingPrice * 2,
          },
          {
            itemType: InvoiceItemType.PRODUCT,
            productId: prod("SHW-003").id,
            prescriptionItemId: p1_2.id,
            label: prod("SHW-003").name,
            quantity: 1,
            unitPrice: prod("SHW-003").sellingPrice,
            totalPrice: prod("SHW-003").sellingPrice,
          },
        ],
      },
      payments: {
        create: [
          {
            receiptNumber: "REC-2026-0001",
            amount: inv1Total,
            method: PaymentMethod.ORANGE_MONEY,
            reference: "OM-260401-8842",
            receivedById: cashier.id,
            paidAt: daysAgo(8, 1),
          },
        ],
      },
    },
  });

  // --- VISITE 2 (Il y a 6 jours) : Marie-Claire Ngo Bikai — Consultation + Crédit PARTIEL (en retard d'échéance) ---
  const v2 = await prisma.visit.create({
    data: {
      visitCode: "VIS-2026-0002",
      patientId: patients[1].id,
      visitType: VisitType.CONSULTATION,
      status: VisitStatus.COMPLETED,
      carnetPurchased: true,
      carnetFee: 2000,
      reason: "Douleurs gastriques persistantes et baisse d'énergie",
      checkedInById: reception.id,
      checkedInAt: daysAgo(6, 4),
      completedAt: daysAgo(6, 2),
    },
  });

  const c2 = await prisma.consultation.create({
    data: {
      visitId: v2.id,
      patientId: patients[1].id,
      specialistId: specialist1.id,
      bloodPressureSys: 118,
      bloodPressureDia: 76,
      weightKg: 64,
      heightCm: 165,
      bmi: 23.5,
      temperatureC: 36.7,
      heartRateBpm: 72,
      bloodSugar: 0.92,
      oxygenSat: 99,
      bodySystemsAnalysis: [
        { system: "Digestif", status: "ANOMALIE", score: 58, findings: "Inflammation gastrique et déséquilibre flore" },
        { system: "Immunitaire", status: "VIGILANCE", score: 69, findings: "Défenses affaiblies par fatigue" },
        { system: "Cardiovasculaire", status: "NORMAL", score: 91, findings: "Paramètres optimaux" },
        { system: "Endocrinien", status: "NORMAL", score: 85, findings: "Équilibre normal" },
      ],
      machineSummary: "Fragilité gastrique prononcée avec déficit immunitaire léger.",
      diagnosis: "Gastrite fonctionnelle et asthénie",
      recommendations: "Éviter épices fortes et café. Prendre Gastro-Calm avant repas.",
      startedAt: daysAgo(6, 3),
      completedAt: daysAgo(6, 2),
    },
  });

  const p2_1 = await prisma.prescriptionItem.create({
    data: {
      consultationId: c2.id,
      productId: prod("SHW-006").id,
      quantityPrescribed: 2,
      dosage: "1 sachet dilué matin et soir avant repas",
      durationDays: 24,
      priority: PrescriptionPriority.ESSENTIAL,
    },
  });
  const p2_2 = await prisma.prescriptionItem.create({
    data: {
      consultationId: c2.id,
      productId: prod("SHW-001").id,
      quantityPrescribed: 1,
      dosage: "2 gélules le matin",
      durationDays: 30,
      priority: PrescriptionPriority.ESSENTIAL,
    },
  });
  await prisma.prescriptionItem.create({
    data: {
      consultationId: c2.id,
      productId: prod("SHW-012").id,
      quantityPrescribed: 1,
      dosage: "3 comprimés à midi",
      durationDays: 30,
      priority: PrescriptionPriority.COMPLEMENTARY,
    },
  });

  // Elle achète Gastro-Calm (2) et Cordyceps (1), reporte Spirulina, et paie 20 000 FCFA d'acompte
  const inv2Total = 2000 + prod("SHW-006").sellingPrice * 2 + prod("SHW-001").sellingPrice;
  const inv2Paid = 20000;
  await prisma.invoice.create({
    data: {
      invoiceNumber: "FAC-2026-0002",
      patientId: patients[1].id,
      visitId: v2.id,
      status: InvoiceStatus.PARTIAL,
      subtotal: inv2Total,
      discount: 0,
      totalAmount: inv2Total,
      amountPaid: inv2Paid,
      balanceDue: inv2Total - inv2Paid,
      isDeferred: true,
      dueDate: daysAgo(1), // Échéance dépassée d'1 jour pour tester les alertes créances
      creditNotes: "Solde promis en début de semaine par MTN Mobile Money.",
      createdAt: daysAgo(6, 2),
      items: {
        create: [
          {
            itemType: InvoiceItemType.CARNET,
            label: "Carnet de consultation Grace Health",
            quantity: 1,
            unitPrice: 2000,
            totalPrice: 2000,
          },
          {
            itemType: InvoiceItemType.PRODUCT,
            productId: prod("SHW-006").id,
            prescriptionItemId: p2_1.id,
            label: prod("SHW-006").name,
            quantity: 2,
            unitPrice: prod("SHW-006").sellingPrice,
            totalPrice: prod("SHW-006").sellingPrice * 2,
          },
          {
            itemType: InvoiceItemType.PRODUCT,
            productId: prod("SHW-001").id,
            prescriptionItemId: p2_2.id,
            label: prod("SHW-001").name,
            quantity: 1,
            unitPrice: prod("SHW-001").sellingPrice,
            totalPrice: prod("SHW-001").sellingPrice,
          },
        ],
      },
      payments: {
        create: [
          {
            receiptNumber: "REC-2026-0002",
            amount: inv2Paid,
            method: PaymentMethod.CASH,
            notes: "Acompte initial à la remise des produits",
            receivedById: cashier.id,
            paidAt: daysAgo(6, 2),
          },
        ],
      },
    },
  });

  // --- VISITE 3 (Il y a 4 jours) : Samuel Tchatchoua — Consultation + Crédit intégral (UNPAID) ---
  const v3 = await prisma.visit.create({
    data: {
      visitCode: "VIS-2026-0003",
      patientId: patients[2].id,
      visitType: VisitType.CONSULTATION,
      status: VisitStatus.COMPLETED,
      carnetPurchased: false,
      carnetFee: 0,
      reason: "Contrôle glycémique et douleurs genoux",
      checkedInById: reception.id,
      checkedInAt: daysAgo(4, 3),
      completedAt: daysAgo(4, 1),
    },
  });

  const c3 = await prisma.consultation.create({
    data: {
      visitId: v3.id,
      patientId: patients[2].id,
      specialistId: specialist2.id,
      bloodPressureSys: 138,
      bloodPressureDia: 86,
      weightKg: 92,
      heightCm: 174,
      bmi: 30.4,
      temperatureC: 36.6,
      heartRateBpm: 80,
      bloodSugar: 1.56,
      oxygenSat: 97,
      bodySystemsAnalysis: [
        { system: "Métabolique", status: "ANOMALIE", score: 54, findings: "Glycémie au-dessus de la cible" },
        { system: "Ostéo-articulaire", status: "ANOMALIE", score: 60, findings: "Raideur articulaire bilatérale genoux" },
        { system: "Cardiovasculaire", status: "VIGILANCE", score: 72, findings: "Surveillance tensionnelle conseillée" },
        { system: "Rénal", status: "NORMAL", score: 84, findings: "Bon équilibre" },
      ],
      machineSummary: "Terrain hyperglycémique avec usure articulaire modérée.",
      diagnosis: "Déséquilibre glycémique + arthrose débutante",
      recommendations: "Marche quotidienne 30 min + protocole Shineway Glyco & Arthro.",
      startedAt: daysAgo(4, 2),
      completedAt: daysAgo(4, 1),
    },
  });

  const p3_1 = await prisma.prescriptionItem.create({
    data: {
      consultationId: c3.id,
      productId: prod("SHW-004").id,
      quantityPrescribed: 2,
      dosage: "2 gélules avant petit-déjeuner et dîner",
      durationDays: 30,
      priority: PrescriptionPriority.ESSENTIAL,
    },
  });
  const p3_2 = await prisma.prescriptionItem.create({
    data: {
      consultationId: c3.id,
      productId: prod("SHW-005").id,
      quantityPrescribed: 1,
      dosage: "3 comprimés par jour",
      durationDays: 30,
      priority: PrescriptionPriority.ESSENTIAL,
    },
  });

  const inv3Total = prod("SHW-004").sellingPrice * 2 + prod("SHW-005").sellingPrice;
  await prisma.invoice.create({
    data: {
      invoiceNumber: "FAC-2026-0003",
      patientId: patients[2].id,
      visitId: v3.id,
      status: InvoiceStatus.UNPAID,
      subtotal: inv3Total,
      discount: 0,
      totalAmount: inv3Total,
      amountPaid: 0,
      balanceDue: inv3Total,
      isDeferred: true,
      dueDate: daysFromNow(6),
      creditNotes: "Client régulier Akwa — paiement différé autorisé par la direction.",
      createdAt: daysAgo(4, 1),
      items: {
        create: [
          {
            itemType: InvoiceItemType.PRODUCT,
            productId: prod("SHW-004").id,
            prescriptionItemId: p3_1.id,
            label: prod("SHW-004").name,
            quantity: 2,
            unitPrice: prod("SHW-004").sellingPrice,
            totalPrice: prod("SHW-004").sellingPrice * 2,
          },
          {
            itemType: InvoiceItemType.PRODUCT,
            productId: prod("SHW-005").id,
            prescriptionItemId: p3_2.id,
            label: prod("SHW-005").name,
            quantity: 1,
            unitPrice: prod("SHW-005").sellingPrice,
            totalPrice: prod("SHW-005").sellingPrice,
          },
        ],
      },
    },
  });

  // --- VISITE 4 (Il y a 2 jours) : Alain Kouam — Achat direct comptoir (Payé MTN MoMo) ---
  const v4 = await prisma.visit.create({
    data: {
      visitCode: "VIS-2026-0004",
      patientId: patients[4].id,
      visitType: VisitType.DIRECT_PURCHASE,
      status: VisitStatus.COMPLETED,
      carnetPurchased: false,
      carnetFee: 0,
      reason: "Renouvellement cure Spirulina et Cordyceps",
      checkedInById: reception.id,
      checkedInAt: daysAgo(2, 2),
      completedAt: daysAgo(2, 1),
    },
  });

  const inv4Total = prod("SHW-012").sellingPrice * 2 + prod("SHW-001").sellingPrice;
  await prisma.invoice.create({
    data: {
      invoiceNumber: "FAC-2026-0004",
      patientId: patients[4].id,
      visitId: v4.id,
      status: InvoiceStatus.PAID,
      subtotal: inv4Total,
      discount: 1500,
      totalAmount: inv4Total - 1500,
      amountPaid: inv4Total - 1500,
      balanceDue: 0,
      isDeferred: false,
      createdAt: daysAgo(2, 1),
      items: {
        create: [
          {
            itemType: InvoiceItemType.PRODUCT,
            productId: prod("SHW-012").id,
            label: prod("SHW-012").name,
            quantity: 2,
            unitPrice: prod("SHW-012").sellingPrice,
            totalPrice: prod("SHW-012").sellingPrice * 2,
          },
          {
            itemType: InvoiceItemType.PRODUCT,
            productId: prod("SHW-001").id,
            label: prod("SHW-001").name,
            quantity: 1,
            unitPrice: prod("SHW-001").sellingPrice,
            totalPrice: prod("SHW-001").sellingPrice,
          },
        ],
      },
      payments: {
        create: [
          {
            receiptNumber: "REC-2026-0003",
            amount: inv4Total - 1500,
            method: PaymentMethod.MTN_MOMO,
            reference: "MOMO-260407-3190",
            receivedById: cashier.id,
            paidAt: daysAgo(2, 1),
          },
        ],
      },
    },
  });

  // --- VISITE 5 (Aujourd'hui) : Nadine Eboa — Consultation terminée, EN ATTENTE DE CAISSE ---
  const v5 = await prisma.visit.create({
    data: {
      visitCode: "VIS-2026-0005",
      patientId: patients[3].id,
      visitType: VisitType.CONSULTATION,
      status: VisitStatus.WAITING_PAYMENT,
      carnetPurchased: true,
      carnetFee: 2000,
      reason: "Bilan hormonal et fatigue nerveuse",
      checkedInById: reception.id,
      checkedInAt: daysAgo(0, 2),
    },
  });

  const c5 = await prisma.consultation.create({
    data: {
      visitId: v5.id,
      patientId: patients[3].id,
      specialistId: specialist1.id,
      bloodPressureSys: 112,
      bloodPressureDia: 72,
      weightKg: 61,
      heightCm: 168,
      bmi: 21.6,
      temperatureC: 36.8,
      heartRateBpm: 76,
      bloodSugar: 0.89,
      oxygenSat: 99,
      bodySystemsAnalysis: [
        { system: "Endocrinien", status: "VIGILANCE", score: 68, findings: "Légère irrégularité hormonale" },
        { system: "Nerveux", status: "VIGILANCE", score: 70, findings: "Tension nerveuse et sommeil léger" },
        { system: "Cardiovasculaire", status: "NORMAL", score: 93, findings: "Excellent profil" },
        { system: "Immunitaire", status: "NORMAL", score: 87, findings: "Défenses stables" },
      ],
      machineSummary: "Légère sensibilité endocrinienne et fatigue nerveuse.",
      diagnosis: "Déséquilibre hormonal léger et stress",
      recommendations: "Protocole Femina-Harmony + Neuro-Serenity sur 30 jours.",
      startedAt: daysAgo(0, 1),
      completedAt: new Date(),
    },
  });

  await prisma.prescriptionItem.createMany({
    data: [
      {
        consultationId: c5.id,
        productId: prod("SHW-010").id,
        quantityPrescribed: 2,
        dosage: "2 gélules par jour pendant les repas",
        durationDays: 30,
        priority: PrescriptionPriority.ESSENTIAL,
      },
      {
        consultationId: c5.id,
        productId: prod("SHW-009").id,
        quantityPrescribed: 1,
        dosage: "1 gélule le soir 1h avant coucher",
        durationDays: 30,
        priority: PrescriptionPriority.COMPLEMENTARY,
      },
    ],
  });

  // --- VISITE 6 (Aujourd'hui) : Dieudonné Bello — EN ATTENTE MACHINE (File spécialiste) ---
  await prisma.visit.create({
    data: {
      visitCode: "VIS-2026-0006",
      patientId: patients[6].id,
      visitType: VisitType.CONSULTATION,
      status: VisitStatus.WAITING_CONSULTATION,
      carnetPurchased: true,
      carnetFee: 2000,
      reason: "Bilan complet machine — suivi prostatique et tension",
      checkedInById: reception.id,
      checkedInAt: daysAgo(0, 1),
    },
  });

  // --- VISITE 7 (Aujourd'hui) : Hortense Njoya — EN CONSULTATION (Devant la machine) ---
  await prisma.visit.create({
    data: {
      visitCode: "VIS-2026-0007",
      patientId: patients[5].id,
      visitType: VisitType.CONSULTATION,
      status: VisitStatus.IN_CONSULTATION,
      carnetPurchased: true,
      carnetFee: 2000,
      reason: "Premier bilan corporel complet",
      checkedInById: reception.id,
      checkedInAt: daysAgo(0, 1),
    },
  });

  // --- VISITE 8 (Aujourd'hui) : Chantal Mballa — Achat direct en attente caisse ---
  await prisma.visit.create({
    data: {
      visitCode: "VIS-2026-0008",
      patientId: patients[7].id,
      visitType: VisitType.DIRECT_PURCHASE,
      status: VisitStatus.WAITING_PAYMENT,
      carnetPurchased: false,
      carnetFee: 0,
      reason: "Achat direct Shineway Neuro-Serenity",
      checkedInById: reception.id,
      checkedInAt: new Date(),
    },
  });

  // Mouvements de stock associés aux ventes passées
  const saleMovements = [
    { sku: "SHW-002", qty: -2, ref: inv1.invoiceNumber, days: 8 },
    { sku: "SHW-003", qty: -1, ref: inv1.invoiceNumber, days: 8 },
    { sku: "SHW-006", qty: -2, ref: "FAC-2026-0002", days: 6 },
    { sku: "SHW-001", qty: -1, ref: "FAC-2026-0002", days: 6 },
    { sku: "SHW-004", qty: -2, ref: "FAC-2026-0003", days: 4 },
    { sku: "SHW-005", qty: -1, ref: "FAC-2026-0003", days: 4 },
    { sku: "SHW-012", qty: -2, ref: "FAC-2026-0004", days: 2 },
    { sku: "SHW-001", qty: -1, ref: "FAC-2026-0004", days: 2 },
  ];

  for (const m of saleMovements) {
    const target = prod(m.sku);
    await prisma.stockMovement.create({
      data: {
        productId: target.id,
        type: StockMovementType.SALE_OUT,
        quantityDelta: m.qty,
        stockAfter: target.stockQuantity,
        reference: m.ref,
        notes: `Dispensation facture ${m.ref}`,
        performedById: cashier.id,
        createdAt: daysAgo(m.days, 1),
      },
    });
  }

  console.log("Seed Grace Health Douala terminé avec succès !");
  console.log("Comptes créés (mot de passe commun: Grace2026!):");
  console.log(" - Admin 360°    : admin@gracehealth.cm");
  console.log(" - Accueil       : accueil@gracehealth.cm");
  console.log(" - Spécialiste   : specialiste@gracehealth.cm");
  console.log(" - Caisse        : caisse@gracehealth.cm");
  console.log(" - Stock Shineway: stock@gracehealth.cm");
}

main()
  .catch((e) => {
    console.error("Erreur lors du seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
