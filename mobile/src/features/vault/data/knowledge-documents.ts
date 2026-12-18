// Auto-generated from backend/knowledge/documents (Ground Truth OKF Registry)
// Canonical document taxonomy (curated, not from the official source)

export interface KnowledgeDocument {
  id: string;
  slug: string;
  name: string;
  category:
    | "identity"
    | "income-wealth"
    | "property-land"
    | "education"
    | "social-category"
    | "general-compliance";
  schemesCount: number;
  overview: string;
}

export const KNOWLEDGE_DOCUMENTS: KnowledgeDocument[] = [
  {
    "id": "aadhaar-card",
    "slug": "aadhaar-card",
    "name": "Aadhaar Card",
    "category": "identity",
    "schemesCount": 4143,
    "overview": "Mandatory identity proof"
  },
  {
    "id": "bank-passbook",
    "slug": "bank-passbook",
    "name": "Bank Passbook",
    "category": "income-wealth",
    "schemesCount": 3388,
    "overview": "Bank account details linked to Aadhaar"
  },
  {
    "id": "income-certificate",
    "slug": "income-certificate",
    "name": "Income Certificate",
    "category": "income-wealth",
    "schemesCount": 1945,
    "overview": "BPL card or Tehsildar income certificate"
  },
  {
    "id": "land-revenue-passbook-khatakhasra",
    "slug": "land-revenue-passbook-khatakhasra",
    "name": "Land Revenue Passbook (Khata/Khasra)",
    "category": "income-wealth",
    "schemesCount": 798,
    "overview": "Official Land Revenue Passbook (Khata/Khasra) for verification"
  },
  {
    "id": "marksheet-grade-certificate",
    "slug": "marksheet-grade-certificate",
    "name": "Marksheet / Grade Certificate",
    "category": "education",
    "schemesCount": 665,
    "overview": "Official Marksheet / Grade Certificate for verification"
  },
  {
    "id": "ration-card",
    "slug": "ration-card",
    "name": "Ration Card",
    "category": "income-wealth",
    "schemesCount": 542,
    "overview": "Family membership / BPL card"
  },
  {
    "id": "medical-prescription",
    "slug": "medical-prescription",
    "name": "Medical Prescription",
    "category": "general-compliance",
    "schemesCount": 445,
    "overview": "Official Medical Prescription for verification"
  },
  {
    "id": "ration-card-health-card",
    "slug": "ration-card-health-card",
    "name": "Ration Card / Health Card",
    "category": "income-wealth",
    "schemesCount": 445,
    "overview": "Official Ration Card / Health Card for verification"
  },
  {
    "id": "disabilitycaste-certificate",
    "slug": "disabilitycaste-certificate",
    "name": "Disability/Caste Certificate",
    "category": "social-category",
    "schemesCount": 426,
    "overview": "Official Disability/Caste Certificate for verification"
  },
  {
    "id": "educational-qualification-certificate",
    "slug": "educational-qualification-certificate",
    "name": "Educational Qualification Certificate",
    "category": "education",
    "schemesCount": 416,
    "overview": "Official Educational Qualification Certificate for verification"
  },
  {
    "id": "land-possession-certificate",
    "slug": "land-possession-certificate",
    "name": "Land Possession Certificate",
    "category": "property-land",
    "schemesCount": 312,
    "overview": "Khasra / Khatauni land record"
  },
  {
    "id": "pan-card",
    "slug": "pan-card",
    "name": "PAN Card",
    "category": "identity",
    "schemesCount": 305,
    "overview": "Tax identity for business borrower"
  },
  {
    "id": "bank-account-statement",
    "slug": "bank-account-statement",
    "name": "Bank Account Statement",
    "category": "income-wealth",
    "schemesCount": 304,
    "overview": "Official Bank Account Statement for verification"
  },
  {
    "id": "udyam-registration-certificate",
    "slug": "udyam-registration-certificate",
    "name": "Udyam Registration Certificate",
    "category": "income-wealth",
    "schemesCount": 304,
    "overview": "Official Udyam Registration Certificate for verification"
  },
  {
    "id": "electricity-property-bill",
    "slug": "electricity-property-bill",
    "name": "Electricity / Property Bill",
    "category": "property-land",
    "schemesCount": 220,
    "overview": "Official Electricity / Property Bill for verification"
  },
  {
    "id": "samagra-family-id",
    "slug": "samagra-family-id",
    "name": "Samagra Family ID",
    "category": "general-compliance",
    "schemesCount": 2,
    "overview": "MP Samagra Portal 9-digit member ID"
  },
  {
    "id": "aadhaar-linked-bank-passbook",
    "slug": "aadhaar-linked-bank-passbook",
    "name": "Aadhaar-Linked Bank Passbook",
    "category": "identity",
    "schemesCount": 2,
    "overview": "Bank account with active DBT enable status"
  },
  {
    "id": "12th-class-marksheet",
    "slug": "12th-class-marksheet",
    "name": "12th Class Marksheet",
    "category": "education",
    "schemesCount": 1,
    "overview": "70%+ in MP Board or 85%+ in CBSE/ICSE"
  },
  {
    "id": "academic-marksheet",
    "slug": "academic-marksheet",
    "name": "Academic Marksheet",
    "category": "education",
    "schemesCount": 1,
    "overview": "Previous qualifying exam marksheet"
  },
  {
    "id": "college-admission-allotment-letter",
    "slug": "college-admission-allotment-letter",
    "name": "College Admission Allotment Letter",
    "category": "education",
    "schemesCount": 1,
    "overview": "Proof of active college enrollment"
  },
  {
    "id": "college-admission-fee-receipt",
    "slug": "college-admission-fee-receipt",
    "name": "College Admission Fee Receipt",
    "category": "education",
    "schemesCount": 1,
    "overview": "Proof of active college enrollment"
  },
  {
    "id": "degree-diploma-certificate-marksheet",
    "slug": "degree-diploma-certificate-marksheet",
    "name": "Degree / Diploma Certificate & Marksheet",
    "category": "education",
    "schemesCount": 1,
    "overview": "Proof of passing degree or diploma"
  },
  {
    "id": "8-a-holding-extract",
    "slug": "8-a-holding-extract",
    "name": "8-A Holding Extract",
    "category": "general-compliance",
    "schemesCount": 1,
    "overview": "Khata details of agricultural land"
  },
  {
    "id": "age-proof-certificate",
    "slug": "age-proof-certificate",
    "name": "Age Proof Certificate",
    "category": "general-compliance",
    "schemesCount": 1,
    "overview": "Birth certificate or voter card showing age 60+"
  },
  {
    "id": "auto-generated-form-signed-by-the-hodregistrar",
    "slug": "auto-generated-form-signed-by-the-hodregistrar",
    "name": "Auto-generated form signed by the HoD/Registrar",
    "category": "general-compliance",
    "schemesCount": 1,
    "overview": "Auto-generated form signed by the HoD/Registrar"
  },
  {
    "id": "birth-certificate",
    "slug": "birth-certificate",
    "name": "Birth Certificate",
    "category": "general-compliance",
    "schemesCount": 1,
    "overview": "Birth certificate of the girl child"
  },
  {
    "id": "business-proof",
    "slug": "business-proof",
    "name": "Business Proof",
    "category": "general-compliance",
    "schemesCount": 1,
    "overview": "Udyam registration or shop establishment license"
  },
  {
    "id": "complete-research-proposal-size-upto-5-mb-and-an-abstract-size-upto-1mb",
    "slug": "complete-research-proposal-size-upto-5-mb-and-an-abstract-size-upto-1mb",
    "name": "Complete Research proposal (size upto 5 MB) and an abstract (size upto 1MB)",
    "category": "general-compliance",
    "schemesCount": 1,
    "overview": "Complete Research proposal (size upto 5 MB) and an abstract (size upto 1MB)"
  },
  {
    "id": "forwarding-letter-from-the-university-registrar",
    "slug": "forwarding-letter-from-the-university-registrar",
    "name": "Forwarding letter from the University Registrar",
    "category": "general-compliance",
    "schemesCount": 1,
    "overview": "Forwarding letter from the University Registrar"
  },
  {
    "id": "mcp-card",
    "slug": "mcp-card",
    "name": "MCP Card",
    "category": "general-compliance",
    "schemesCount": 1,
    "overview": "Mother and Child Protection card"
  },
  {
    "id": "mgnrega-job-card",
    "slug": "mgnrega-job-card",
    "name": "MGNREGA Job Card",
    "category": "general-compliance",
    "schemesCount": 1,
    "overview": "Job card number for wage tracking"
  },
  {
    "id": "sowing-certificate",
    "slug": "sowing-certificate",
    "name": "Sowing Certificate",
    "category": "general-compliance",
    "schemesCount": 1,
    "overview": "Certificate from Patwari / Village Officer"
  },
  {
    "id": "aadhaar-card-of-woman-head",
    "slug": "aadhaar-card-of-woman-head",
    "name": "Aadhaar Card of Woman Head",
    "category": "identity",
    "schemesCount": 1,
    "overview": "Identity proof"
  },
  {
    "id": "parent-aadhaar-card",
    "slug": "parent-aadhaar-card",
    "name": "Parent Aadhaar Card",
    "category": "identity",
    "schemesCount": 1,
    "overview": "Identity and address proof of legal guardian"
  },
  {
    "id": "passport-size-photograph",
    "slug": "passport-size-photograph",
    "name": "Passport-size Photograph",
    "category": "identity",
    "schemesCount": 1,
    "overview": "Recent passport size photo"
  },
  {
    "id": "scanned-copy-of-your-passport-size-photograph-and-signature-size-upto-1mb-format-jpg",
    "slug": "scanned-copy-of-your-passport-size-photograph-and-signature-size-upto-1mb-format-jpg",
    "name": "Scanned copy of your passport-size photograph and signature (size upto 1MB, format: jpg)",
    "category": "identity",
    "schemesCount": 1,
    "overview": "Scanned copy of your passport-size photograph and signature (size upto 1MB, format: jpg)"
  },
  {
    "id": "bank-statement",
    "slug": "bank-statement",
    "name": "Bank Statement",
    "category": "income-wealth",
    "schemesCount": 1,
    "overview": "Last 6 months bank statement"
  },
  {
    "id": "pm-kisan-registration-id",
    "slug": "pm-kisan-registration-id",
    "name": "PM Kisan Registration ID",
    "category": "income-wealth",
    "schemesCount": 1,
    "overview": "Active PM-Kisan beneficiary registration number"
  },
  {
    "id": "ration-card-antyodaya-bpl-apl",
    "slug": "ration-card-antyodaya-bpl-apl",
    "name": "Ration Card (Antyodaya / BPL / APL)",
    "category": "income-wealth",
    "schemesCount": 1,
    "overview": "Ration card naming applicant as woman head of household"
  },
  {
    "id": "ration-card-yelloworange",
    "slug": "ration-card-yelloworange",
    "name": "Ration Card (Yellow/Orange)",
    "category": "income-wealth",
    "schemesCount": 1,
    "overview": "Family income classification proof"
  },
  {
    "id": "trade-self-declaration",
    "slug": "trade-self-declaration",
    "name": "Trade Self Declaration",
    "category": "income-wealth",
    "schemesCount": 1,
    "overview": "Declaration of traditional family trade"
  },
  {
    "id": "unemployment-self-declaration",
    "slug": "unemployment-self-declaration",
    "name": "Unemployment Self-Declaration",
    "category": "income-wealth",
    "schemesCount": 1,
    "overview": "Declaration of not being employed or self-employed"
  },
  {
    "id": "712-land-extract",
    "slug": "712-land-extract",
    "name": "7/12 Land Extract",
    "category": "property-land",
    "schemesCount": 1,
    "overview": "Official land ownership record from Maharashtra Revenue Department"
  },
  {
    "id": "khasra-land-ownership-record",
    "slug": "khasra-land-ownership-record",
    "name": "Khasra Land Ownership Record",
    "category": "property-land",
    "schemesCount": 1,
    "overview": "Official agricultural land record from Patwari / SAARA"
  },
  {
    "id": "land-records",
    "slug": "land-records",
    "name": "Land Records",
    "category": "property-land",
    "schemesCount": 1,
    "overview": "Khasra / Khatauni land ownership paper"
  },
  {
    "id": "caste-certificate",
    "slug": "caste-certificate",
    "name": "Caste Certificate",
    "category": "social-category",
    "schemesCount": 1,
    "overview": "Official Scheduled Tribe (ST) certificate"
  },
  {
    "id": "domicile-certificate",
    "slug": "domicile-certificate",
    "name": "Domicile Certificate",
    "category": "social-category",
    "schemesCount": 1,
    "overview": "Madhya Pradesh resident/domicile certificate"
  },
  {
    "id": "karnataka-domicile-certificate",
    "slug": "karnataka-domicile-certificate",
    "name": "Karnataka Domicile Certificate",
    "category": "social-category",
    "schemesCount": 1,
    "overview": "Residency proof in Karnataka for at least 6 years"
  },
  {
    "id": "maharashtra-domicile-certificate",
    "slug": "maharashtra-domicile-certificate",
    "name": "Maharashtra Domicile Certificate",
    "category": "social-category",
    "schemesCount": 1,
    "overview": "Domicile / Birth certificate proving 15+ years residency"
  },
  {
    "id": "mp-domicile-certificate",
    "slug": "mp-domicile-certificate",
    "name": "MP Domicile Certificate",
    "category": "social-category",
    "schemesCount": 1,
    "overview": "Mool Niwas Praman Patra"
  }
];
