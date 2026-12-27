import { DriverDocType, LegalChecklist, UserProfile } from '../types/m3ana';

export const ALLOWED_DOC_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_DOC_DATA_URL_LENGTH = 320_000;
export const MAX_RAW_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 Mo before client compression

export const REQUIRED_DRIVER_DOCS: DriverDocType[] = [
  'profile_photo',
  'license',
  'carte_grise',
  'insurance',
];

export const DRIVER_DOC_LABELS: Record<DriverDocType, { fr: string; ar: string; hintFr: string }> = {
  profile_photo: {
    fr: 'Photo de profil',
    ar: 'صورة الملف الشخصي',
    hintFr: 'Visage dégagé, bonne luminosité (JPG, PNG ou WebP).',
  },
  license: {
    fr: 'Permis de conduire',
    ar: 'رخصة السياقة',
    hintFr: 'Recto lisible de votre permis marocain valide (catégorie B+).',
  },
  carte_grise: {
    fr: 'Carte grise du véhicule',
    ar: 'البطاقة الرمادية',
    hintFr: 'Certificat d’immatriculation à jour au Maroc.',
  },
  insurance: {
    fr: 'Attestation d’assurance',
    ar: 'شهادة التأمين',
    hintFr: 'Assurance automobile valide couvrant la période en cours.',
  },
  extra_doc: {
    fr: 'Document complémentaire',
    ar: 'وثيقة إضافية',
    hintFr: 'Pièce supplémentaire demandée par l’administration M3ana.',
  },
};

export const LEGAL_CONDITIONS_MOROCCO: { key: keyof LegalChecklist; labelFr: string; labelAr: string }[] = [
  {
    key: 'validLicense',
    labelFr: 'Je détiens un permis de conduire marocain valide (catégorie B ou supérieure) et non suspendu.',
    labelAr: 'أتوفر على رخصة سياقة مغربية صالحة (الصنف B أو أكثر) وغير موقوفة.',
  },
  {
    key: 'validRegistration',
    labelFr: 'Mon véhicule particulier est immatriculé au Maroc avec une carte grise et un contrôle technique valides.',
    labelAr: 'سيارتي الخاصة مسجلة في المغرب مع بطاقة رمادية وفحص تقني صالحين.',
  },
  {
    key: 'validInsurance',
    labelFr: 'Mon véhicule dispose d’une assurance automobile en cours de validité couvrant les passagers.',
    labelAr: 'سيارتي مؤمنة بتأمين ساري المفعول يغطي الركاب.',
  },
  {
    key: 'nonProfitCarpool',
    labelFr: 'J’effectue exclusivement du covoiturage à frais partagés (max 4 places, tarif fixé automatiquement par M3ana, sans transport non autorisé).',
    labelAr: 'ألتزم بالتنقل المشترك لتقاسم المصاريف فقط (4 مقاعد كحد أقصى وبسعر معانا التلقائي، دون نقل غير مرخص).',
  },
  {
    key: 'dataPrivacyLaw0908',
    labelFr: 'J’accepte le traitement confidentiel de mes documents et données personnelles (conformément à la loi marocaine n° 09-08).',
    labelAr: 'أوافق على معالجة وثائقي ومعطياتي الشخصية بسرية تامة (وفق القانون المغربي رقم 09-08).',
  },
];

export const EMPTY_LEGAL_CHECKLIST: LegalChecklist = {
  validLicense: false,
  validRegistration: false,
  validInsurance: false,
  nonProfitCarpool: false,
  dataPrivacyLaw0908: false,
};

/**
 * Normalizes a Moroccan mobile phone number to +2126XXXXXXXX or +2127XXXXXXXX.
 * Returns null if the input is not a valid Moroccan mobile number.
 */
export function normalizeMoroccoPhone(raw: string): string | null {
  const cleaned = raw.replace(/[\s\-().]/g, '');
  let local9 = '';

  if (/^0[67]\d{8}$/.test(cleaned)) {
    local9 = cleaned.slice(1);
  } else if (/^\+212[67]\d{8}$/.test(cleaned)) {
    local9 = cleaned.slice(4);
  } else if (/^00212[67]\d{8}$/.test(cleaned)) {
    local9 = cleaned.slice(5);
  } else if (/^212[67]\d{8}$/.test(cleaned)) {
    local9 = cleaned.slice(3);
  } else {
    return null;
  }

  return `+212${local9}`;
}

export function maskMoroccoPhone(phone: string): string {
  const normalized = normalizeMoroccoPhone(phone);
  if (!normalized) return '+212 ••• ••• •••';
  return `+212 ${normalized[4]}•• ••• •${normalized.slice(-2)}`;
}

export function generateDemoOtpCode(): string {
  return String(100000 + Math.floor(Math.random() * 900000));
}

export function verifyDemoOtpCode(input: string, expected: string): boolean {
  const cleanIn = input.replace(/\D/g, '');
  const cleanExp = expected.replace(/\D/g, '');
  return cleanExp.length === 6 && cleanIn === cleanExp;
}

export function isSafeImageDataUrl(dataUrl: string): boolean {
  if (typeof dataUrl !== 'string' || dataUrl.length < 30 || dataUrl.length > MAX_DOC_DATA_URL_LENGTH) {
    return false;
  }
  return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(dataUrl);
}

export function isLegalChecklistComplete(checklist: LegalChecklist): boolean {
  return (
    checklist.validLicense &&
    checklist.validRegistration &&
    checklist.validInsurance &&
    checklist.nonProfitCarpool &&
    checklist.dataPrivacyLaw0908
  );
}

/**
 * Authoritative UI gate matching firestore.rules:
 * only approved, non-suspended verified drivers (or admins) can publish rides.
 */
export function canDriverPublishRides(
  profile: UserProfile | null | undefined,
  isAdmin: boolean = false
): boolean {
  if (isAdmin) return true;
  if (!profile) return false;
  if (profile.role === 'admin') return true;
  return (
    profile.suspended === false &&
    profile.driverVerified === true &&
    profile.driverVerificationStatus === 'approved'
  );
}

export interface DriverApplicationValidationInput {
  displayName: string;
  city: string;
  address: string;
  phone: string;
  phoneVerified: boolean;
  cinNumber: string;
  licenseNumber: string;
  vehicleModel: string;
  vehicleColor: string;
  vehicleYear: number;
  vehiclePlate: string;
  uploadedDocs: DriverDocType[];
  requestedDocs?: DriverDocType[];
  legalChecklist: LegalChecklist;
}

export function validateDriverStep1(input: {
  displayName: string;
  city: string;
  phone: string;
  phoneVerified: boolean;
  cinNumber: string;
  licenseNumber: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.displayName || input.displayName.trim().length < 2) {
    errors.displayName = 'Veuillez renseigner votre nom complet.';
  }
  if (!input.city || input.city.trim().length < 2) {
    errors.city = 'Choisissez votre ville de résidence.';
  }
  if (!normalizeMoroccoPhone(input.phone)) {
    errors.phone = 'Numéro marocain invalide (ex: 06 12 34 56 78 ou +212 6...).';
  } else if (!input.phoneVerified) {
    errors.phoneVerified = 'Veuillez vérifier votre numéro de téléphone avant de continuer.';
  }
  if (!input.cinNumber || input.cinNumber.trim().length < 4 || input.cinNumber.trim().length > 20) {
    errors.cinNumber = 'Numéro de CIN invalide (4 à 20 caractères).';
  }
  if (!input.licenseNumber || input.licenseNumber.trim().length < 4 || input.licenseNumber.trim().length > 30) {
    errors.licenseNumber = 'Numéro de permis de conduire invalide.';
  }
  return errors;
}

export function validateDriverStep2(input: {
  vehicleModel: string;
  vehicleColor: string;
  vehicleYear: number;
  vehiclePlate: string;
  uploadedDocs: DriverDocType[];
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const maxYear = new Date().getFullYear() + 1;
  if (!input.uploadedDocs.includes('profile_photo')) {
    errors.profile_photo = 'Ajoutez votre photo de profil.';
  }
  if (!input.vehicleModel || input.vehicleModel.trim().length < 2 || input.vehicleModel.trim().length > 80) {
    errors.vehicleModel = 'Indiquez la marque et le modèle du véhicule.';
  }
  if (!input.vehicleColor || input.vehicleColor.trim().length < 2) {
    errors.vehicleColor = 'Indiquez la couleur du véhicule.';
  }
  if (!Number.isFinite(input.vehicleYear) || input.vehicleYear < 1990 || input.vehicleYear > maxYear) {
    errors.vehicleYear = `Année du véhicule entre 1990 et ${maxYear}.`;
  }
  if (!input.vehiclePlate || input.vehiclePlate.trim().length < 4 || input.vehiclePlate.trim().length > 24) {
    errors.vehiclePlate = 'Indiquez une immatriculation marocaine valide (ex: 12345-A-6).';
  }
  return errors;
}

export function validateDriverApplication(input: DriverApplicationValidationInput): Record<string, string> {
  const errors: Record<string, string> = {
    ...validateDriverStep1(input),
    ...validateDriverStep2(input),
  };

  for (const required of ['license', 'carte_grise', 'insurance'] as DriverDocType[]) {
    if (!input.uploadedDocs.includes(required)) {
      errors[required] = `Pièce obligatoire manquante : ${DRIVER_DOC_LABELS[required].fr}.`;
    }
  }

  if (input.requestedDocs && input.requestedDocs.length > 0) {
    for (const reqDoc of input.requestedDocs) {
      if (!input.uploadedDocs.includes(reqDoc)) {
        errors[reqDoc] = `Document complémentaire requis : ${DRIVER_DOC_LABELS[reqDoc].fr}.`;
      }
    }
  }

  if (!isLegalChecklistComplete(input.legalChecklist)) {
    errors.legal = 'Vous devez accepter les 5 conditions légales applicables au covoiturage au Maroc.';
  }

  return errors;
}

export function getVerificationStatusMeta(status: UserProfile['driverVerificationStatus']): {
  labelFr: string;
  labelAr: string;
  tone: 'neutral' | 'amber' | 'green' | 'red';
} {
  switch (status) {
    case 'approved':
      return { labelFr: 'Conducteur validé', labelAr: 'سائق معتمد', tone: 'green' };
    case 'pending':
      return { labelFr: 'Dossier en cours de validation', labelAr: 'الملف قيد المراجعة', tone: 'amber' };
    case 'needs_documents':
      return { labelFr: 'Documents complémentaires requis', labelAr: 'مطلوب وثائق إضافية', tone: 'amber' };
    case 'rejected':
      return { labelFr: 'Inscription refusée', labelAr: 'تم رفض الطلب', tone: 'red' };
    default:
      return { labelFr: 'Inscription non soumise', labelAr: 'لم يتم إرسال الملف بعد', tone: 'neutral' };
  }
}
