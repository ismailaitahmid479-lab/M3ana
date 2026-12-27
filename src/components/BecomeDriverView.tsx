import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileText,
  Lock,
  Phone,
  ShieldCheck,
  Upload,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  AppLanguage,
  DriverDocType,
  DriverDocumentRecord,
  LegalChecklist,
  UserPrivateInfo,
  UserProfile,
  VerificationRequest,
} from '../types/m3ana';
import { Translations } from '../i18n/translations';
import { MOROCCO_CITIES } from '../data/moroccoCities';
import {
  DRIVER_DOC_LABELS,
  EMPTY_LEGAL_CHECKLIST,
  LEGAL_CONDITIONS_MOROCCO,
  generateDemoOtpCode,
  getVerificationStatusMeta,
  maskMoroccoPhone,
  normalizeMoroccoPhone,
  validateDriverApplication,
  validateDriverStep1,
  validateDriverStep2,
  verifyDemoOtpCode,
} from '../utils/driverOnboarding';
import { compressDocumentImage } from '../utils/imageCompressor';
import { uploadDriverDocument } from '../services/firestoreService';

interface Props {
  currentUser: UserProfile | null;
  privateInfo: UserPrivateInfo | null;
  existingRequest: VerificationRequest | null;
  existingDocuments: DriverDocumentRecord[];
  lang: AppLanguage;
  t: Translations;
  onRequireAuth: () => void;
  onDocumentUploaded: (doc: DriverDocumentRecord) => void;
  onSubmitApplication: (details: {
    existingRequestId?: string;
    displayName: string;
    address: string;
    phone: string;
    phoneVerified: boolean;
    cinNumber: string;
    licenseNumber: string;
    vehicleModel: string;
    vehicleYear: number;
    vehicleColor: string;
    vehiclePlate: string;
    city: string;
    uploadedDocs: DriverDocType[];
    legalAccepted: boolean;
    note: string;
  }) => Promise<void>;
  onRefreshStatus?: () => Promise<void>;
}

const DOC_UPLOAD_ORDER: DriverDocType[] = ['license', 'carte_grise', 'insurance', 'extra_doc'];

export const BecomeDriverView: React.FC<Props> = ({
  currentUser,
  privateInfo,
  existingRequest,
  existingDocuments,
  lang,
  t,
  onRequireAuth,
  onDocumentUploaded,
  onSubmitApplication,
  onRefreshStatus,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [editingResubmit, setEditingResubmit] = useState(false);

  // Step 1: Coordonnées & Téléphone
  const [displayName, setDisplayName] = useState(currentUser?.displayName || '');
  const [city, setCity] = useState(currentUser?.city || 'Casablanca');
  const [address, setAddress] = useState(privateInfo?.address || '');
  const [phone, setPhone] = useState(privateInfo?.phone || '');
  const [phoneVerified, setPhoneVerified] = useState(Boolean(privateInfo?.phoneVerified));
  const [demoOtpExpected, setDemoOtpExpected] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpMessage, setOtpMessage] = useState('');
  const [otpError, setOtpError] = useState('');
  const [cinNumber, setCinNumber] = useState(privateInfo?.cinNumber || '');
  const [licenseNumber, setLicenseNumber] = useState(privateInfo?.licenseNumber || '');

  // Step 2: Photo & Véhicule
  const [vehicleModel, setVehicleModel] = useState(currentUser?.vehicleModel || '');
  const [vehicleColor, setVehicleColor] = useState(currentUser?.vehicleColor || '');
  const [vehicleYear, setVehicleYear] = useState(currentUser?.vehicleYear || 2021);
  const [vehiclePlate, setVehiclePlate] = useState(privateInfo?.vehiclePlate || '');

  // Step 3: Documents
  const [uploadingDoc, setUploadingDoc] = useState<DriverDocType | null>(null);
  const [uploadError, setUploadError] = useState('');

  // Step 4: Légal & Envoi
  const [legalChecklist, setLegalChecklist] = useState<LegalChecklist>(EMPTY_LEGAL_CHECKLIST);
  const [note, setNote] = useState(existingRequest?.note || '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // Sync loaded private info & profile defaults
  useEffect(() => {
    if (currentUser?.displayName && !displayName) setDisplayName(currentUser.displayName);
    if (currentUser?.city) setCity(currentUser.city);
    if (currentUser?.vehicleModel && !vehicleModel) setVehicleModel(currentUser.vehicleModel);
    if (currentUser?.vehicleColor && !vehicleColor) setVehicleColor(currentUser.vehicleColor);
    if (currentUser?.vehicleYear) setVehicleYear(currentUser.vehicleYear);
  }, [currentUser?.uid, currentUser?.displayName, currentUser?.city, currentUser?.vehicleModel, currentUser?.vehicleColor, currentUser?.vehicleYear]);

  useEffect(() => {
    if (!privateInfo) return;
    if (privateInfo.phone && !phone) setPhone(privateInfo.phone);
    if (privateInfo.phoneVerified) setPhoneVerified(true);
    if (privateInfo.address && !address) setAddress(privateInfo.address);
    if (privateInfo.cinNumber && !cinNumber) setCinNumber(privateInfo.cinNumber);
    if (privateInfo.licenseNumber && !licenseNumber) setLicenseNumber(privateInfo.licenseNumber);
    if (privateInfo.vehiclePlate && !vehiclePlate) setVehiclePlate(privateInfo.vehiclePlate);
  }, [privateInfo]);

  const docsByType = useMemo(() => {
    const map: Partial<Record<DriverDocType, DriverDocumentRecord>> = {};
    existingDocuments.forEach((d) => {
      map[d.docType] = d;
    });
    return map;
  }, [existingDocuments]);

  const uploadedDocTypes = useMemo(
    () => Object.keys(docsByType) as DriverDocType[],
    [docsByType]
  );

  const requestedDocs = existingRequest?.requestedDocs || [];

  // Guest / Account creation gate
  if (!currentUser) {
    return (
      <section className="max-w-4xl mx-auto space-y-6">
        <div className="bg-[#111618] text-white rounded-3xl p-8 sm:p-10 space-y-6">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-3xl font-bold font-display tracking-tight">{t.becomeDriver}</h2>
            <p className="text-sm text-neutral-300 leading-relaxed">{t.becomeDriverSubtitle}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            {[
              {
                icon: <Phone className="w-5 h-5 text-[#ef4444]" aria-hidden="true" />,
                title:
                  lang === 'ar'
                    ? '1. الحساب والهاتف'
                    : lang === 'darija'
                    ? '1. Compte w tilifoun'
                    : '1. Compte & Téléphone',
                desc:
                  lang === 'ar'
                    ? 'تسجيل آمن والتحقق من رقم الهاتف المغربي (+212).'
                    : lang === 'darija'
                    ? 'Tasjil amen w ta2kid nmra d l-Maghrib (+212).'
                    : 'Inscription sécurisée et vérification du numéro marocain (+212).',
              },
              {
                icon: <FileCheck2 className="w-5 h-5 text-emerald-400" aria-hidden="true" />,
                title:
                  lang === 'ar'
                    ? '2. الصورة والسيارة والوثائق'
                    : lang === 'darija'
                    ? '2. Soura, tomobil w wata2iq'
                    : '2. Photo, Véhicule & Pièces',
                desc:
                  lang === 'ar'
                    ? 'أضف صورتك ومعلومات السيارة ورخصة السياقة والبطاقة الرمادية والتأمين.'
                    : lang === 'darija'
                    ? 'Zid sourtek, tomobil, permis, carte grise w assurance.'
                    : 'Ajoutez votre photo, véhicule, permis, carte grise et assurance.',
              },
              {
                icon: <ShieldCheck className="w-5 h-5 text-white" aria-hidden="true" />,
                title:
                  lang === 'ar'
                    ? '3. مصادقة معانا'
                    : lang === 'darija'
                    ? '3. Mwafaqat M3ana'
                    : '3. Validation M3ana',
                desc:
                  lang === 'ar'
                    ? 'مراقبة الشروط القانونية بالمغرب قبل فتح إمكانية نشر الرحلات.'
                    : lang === 'darija'
                    ? 'Mouraqaba qanouniya f l-Maghrib qbel ma tlo7 trajets.'
                    : 'Contrôle légal Maroc avant d’ouvrir l’accès à la publication.',
              },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2">
                {item.icon}
                <div className="text-sm font-bold">{item.title}</div>
                <p className="text-xs text-neutral-300 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={onRequireAuth}
              className="px-6 py-3 rounded-xl bg-[#b91c1c] text-white text-sm font-semibold hover:bg-[#991b1b] transition-colors cursor-pointer"
            >
              {t.createDriverAccountBtn}
            </button>
            <span className="text-xs text-neutral-300 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              {t.publishLockedDesc}
            </span>
          </div>
        </div>
      </section>
    );
  }

  const status = currentUser.driverVerificationStatus;
  const statusMeta = getVerificationStatusMeta(status);
  const showReadOnlyPending = status === 'pending' && !editingResubmit;
  const showStatusCardBeforeForm =
    (status === 'needs_documents' || status === 'rejected') && !editingResubmit;

  const handleSendOtp = () => {
    setOtpError('');
    setOtpMessage('');
    const normalized = normalizeMoroccoPhone(phone);
    if (!normalized) {
      setOtpError('Saisissez un numéro mobile marocain valide (ex: 06 12 34 56 78).');
      return;
    }
    const code = generateDemoOtpCode();
    setPhone(normalized);
    setPhoneVerified(false);
    setDemoOtpExpected(code);
    setOtpInput('');
    setOtpMessage(`Mode démonstration (SMS désactivé avant mise en production) : votre code de vérification est ${code}`);
  };

  const handleVerifyOtp = () => {
    setOtpError('');
    if (!verifyDemoOtpCode(otpInput, demoOtpExpected)) {
      setOtpError('Code incorrect. Vérifiez les 6 chiffres reçus.');
      return;
    }
    setPhoneVerified(true);
    setOtpMessage('Numéro de téléphone vérifié avec succès.');
    setDemoOtpExpected('');
  };

  const handleFileChange = async (docType: DriverDocType, file: File | undefined) => {
    if (!file) return;
    setUploadError('');
    setUploadingDoc(docType);
    try {
      const maxDim = docType === 'profile_photo' ? 380 : 960;
      const compressed = await compressDocumentImage(file, maxDim);
      const saved = await uploadDriverDocument(currentUser.uid, docType, compressed);
      onDocumentUploaded(saved);
      setErrors((prev) => {
        const next = { ...prev };
        delete next[docType];
        return next;
      });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Erreur lors du téléversement du document.');
    } finally {
      setUploadingDoc(null);
    }
  };

  const goNextStep = () => {
    setErrors({});
    if (step === 1) {
      const e1 = validateDriverStep1({
        displayName,
        city,
        phone,
        phoneVerified,
        cinNumber,
        licenseNumber,
      });
      if (Object.keys(e1).length > 0) {
        setErrors(e1);
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      const e2 = validateDriverStep2({
        vehicleModel,
        vehicleColor,
        vehicleYear,
        vehiclePlate,
        uploadedDocs: uploadedDocTypes,
      });
      if (Object.keys(e2).length > 0) {
        setErrors(e2);
        return;
      }
      setStep(3);
      return;
    }
    if (step === 3) {
      const docErrs: Record<string, string> = {};
      (['license', 'carte_grise', 'insurance'] as DriverDocType[]).forEach((req) => {
        if (!uploadedDocTypes.includes(req)) {
          docErrs[req] = `Veuillez téléverser : ${DRIVER_DOC_LABELS[req].fr}.`;
        }
      });
      requestedDocs.forEach((req) => {
        if (!uploadedDocTypes.includes(req)) {
          docErrs[req] = `Document complémentaire demandé : ${DRIVER_DOC_LABELS[req].fr}.`;
        }
      });
      if (Object.keys(docErrs).length > 0) {
        setErrors(docErrs);
        return;
      }
      setStep(4);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    const allErrors = validateDriverApplication({
      displayName,
      city,
      address,
      phone,
      phoneVerified,
      cinNumber,
      licenseNumber,
      vehicleModel,
      vehicleColor,
      vehicleYear,
      vehiclePlate,
      uploadedDocs: uploadedDocTypes,
      requestedDocs,
      legalChecklist,
    });
    setErrors(allErrors);
    if (Object.keys(allErrors).length > 0) {
      if (allErrors.displayName || allErrors.city || allErrors.phone || allErrors.phoneVerified || allErrors.cinNumber || allErrors.licenseNumber) {
        setStep(1);
      } else if (allErrors.profile_photo || allErrors.vehicleModel || allErrors.vehicleColor || allErrors.vehicleYear || allErrors.vehiclePlate) {
        setStep(2);
      } else if (allErrors.license || allErrors.carte_grise || allErrors.insurance || allErrors.extra_doc) {
        setStep(3);
      }
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitApplication({
        existingRequestId:
          existingRequest && (status === 'needs_documents' || status === 'rejected')
            ? existingRequest.id
            : undefined,
        displayName,
        address,
        phone: normalizeMoroccoPhone(phone) || phone,
        phoneVerified,
        cinNumber,
        licenseNumber,
        vehicleModel,
        vehicleYear,
        vehicleColor,
        vehiclePlate,
        city,
        uploadedDocs: uploadedDocTypes,
        legalAccepted: true,
        note,
      });
      setEditingResubmit(false);
      setSuccessMsg(
        'Dossier envoyé avec succès ! Notre équipe vérifie vos documents et les conditions légales avant d’ouvrir votre accès à la publication.'
      );
    } catch (err) {
      setErrors({
        submit: err instanceof Error ? err.message : 'Erreur lors de l’envoi du dossier.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Locked Publishing Gate Banner */}
      <div className="bg-white border border-neutral-200 rounded-2xl p-6 flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl font-bold text-neutral-900 font-display">{t.becomeDriver}</h2>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold ${
                statusMeta.tone === 'green'
                  ? 'bg-emerald-50 text-[#047857]'
                  : statusMeta.tone === 'amber'
                  ? 'bg-amber-50 text-amber-800'
                  : statusMeta.tone === 'red'
                  ? 'bg-red-50 text-[#b91c1c]'
                  : 'bg-neutral-100 text-neutral-700'
              }`}
            >
              {status === 'pending' && <Clock className="w-3.5 h-3.5" aria-hidden="true" />}
              {status === 'needs_documents' && <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />}
              {status === 'rejected' && <XCircle className="w-3.5 h-3.5" aria-hidden="true" />}
              {lang === 'ar' ? statusMeta.labelAr : statusMeta.labelFr}
            </span>
          </div>
          <p className="text-sm text-neutral-600">{t.becomeDriverSubtitle}</p>
        </div>

        <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-3.5 max-w-xs flex items-start gap-2.5">
          <Lock className="w-4 h-4 text-[#b91c1c] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs leading-relaxed">
            <div className="font-bold text-neutral-900">{t.publishLockedTitle}</div>
            <div className="text-neutral-600">{t.publishLockedDesc}</div>
          </div>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* PENDING REVIEW STATE */}
      {showReadOnlyPending && (
        <section className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5 text-amber-700" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-neutral-900">Votre dossier est en cours d’examen</h3>
                <p className="text-xs text-neutral-600 mt-0.5">
                  L’administrateur M3ana vérifie votre permis, votre carte grise, votre assurance et le respect des conditions légales au Maroc.
                </p>
              </div>
            </div>
            {onRefreshStatus && (
              <button
                type="button"
                disabled={refreshing}
                onClick={async () => {
                  setRefreshing(true);
                  try {
                    await onRefreshStatus();
                  } finally {
                    setRefreshing(false);
                  }
                }}
                className="px-4 py-2 rounded-xl border border-neutral-300 text-xs font-semibold text-neutral-800 hover:bg-neutral-50 cursor-pointer"
              >
                {refreshing ? 'Actualisation...' : 'Actualiser le statut'}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-4 space-y-1.5">
              <div className="font-bold text-neutral-900">Coordonnées & Véhicule</div>
              <div className="text-neutral-700">Nom : {existingRequest?.driverName || currentUser.displayName}</div>
              <div className="text-neutral-700">Ville : {existingRequest?.city || currentUser.city}</div>
              <div className="text-neutral-700" dir="ltr">
                Téléphone : {existingRequest?.phoneMasked || maskMoroccoPhone(phone)}{' '}
                {(existingRequest?.phoneVerified || phoneVerified) && (
                  <span className="text-[#047857] font-semibold">· Vérifié</span>
                )}
              </div>
              <div className="text-neutral-700">
                Véhicule : {existingRequest?.vehicleModel || currentUser.vehicleModel} ({existingRequest?.vehicleYear || currentUser.vehicleYear})
              </div>
            </div>

            <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-4 space-y-2">
              <div className="font-bold text-neutral-900">Pièces déposées (privées et protégées)</div>
              <div className="flex flex-wrap gap-2">
                {(['profile_photo', 'license', 'carte_grise', 'insurance', 'extra_doc'] as DriverDocType[])
                  .filter((dt) => docsByType[dt] || existingRequest?.uploadedDocs?.includes(dt))
                  .map((dt) => (
                    <span
                      key={dt}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-[#047857] font-medium"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      {DRIVER_DOC_LABELS[dt].fr}
                    </span>
                  ))}
              </div>
            </div>
          </div>

          {existingDocuments.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {existingDocuments.map((docItem) => (
                <div key={docItem.docType} className="rounded-xl border border-neutral-200 overflow-hidden bg-neutral-50">
                  <img
                    src={docItem.dataUrl}
                    alt={DRIVER_DOC_LABELS[docItem.docType]?.fr || docItem.docType}
                    className="w-full h-24 object-cover"
                  />
                  <div className="px-2.5 py-1.5 text-[11px] font-semibold text-neutral-700 truncate">
                    {DRIVER_DOC_LABELS[docItem.docType]?.fr || docItem.docType}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ADMIN ACTION NEEDED / REJECTED CARD */}
      {showStatusCardBeforeForm && (
        <section
          className={`rounded-2xl border p-6 space-y-4 ${
            status === 'needs_documents'
              ? 'bg-amber-50 border-amber-200'
              : 'bg-red-50 border-red-200'
          }`}
        >
          <div className="flex items-start gap-3">
            {status === 'needs_documents' ? (
              <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <XCircle className="w-5 h-5 text-[#b91c1c] shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-neutral-900">
                {status === 'needs_documents'
                  ? 'L’administration demande des documents complémentaires'
                  : 'Votre inscription conducteur a été refusée'}
              </h3>
              <p className="text-sm text-neutral-800">
                {existingRequest?.adminNote ||
                  'Veuillez vérifier la lisibilité et la validité de vos pièces avant de renvoyer votre dossier.'}
              </p>
              {status === 'needs_documents' && requestedDocs.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {requestedDocs.map((dt) => (
                    <span
                      key={dt}
                      className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-amber-900"
                    >
                      {DRIVER_DOC_LABELS[dt]?.fr || dt}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingResubmit(true);
              setStep(status === 'needs_documents' ? 3 : 1);
            }}
            className="px-5 py-2.5 rounded-xl bg-neutral-900 text-white text-xs font-semibold hover:bg-neutral-800 cursor-pointer"
          >
            {status === 'needs_documents'
              ? 'Compléter et renvoyer mes documents'
              : 'Corriger et renvoyer mon dossier'}
          </button>
        </section>
      )}

      {/* MULTI-STEP ONBOARDING WIZARD */}
      {!showReadOnlyPending && !showStatusCardBeforeForm && (
        <form onSubmit={handleSubmit} className="bg-white border border-neutral-200 rounded-2xl overflow-hidden">
          {/* Stepper Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-neutral-200 bg-neutral-50">
            {(
              [
                [1, 'Coordonnées', UserCheck],
                [2, 'Photo & Véhicule', Car],
                [3, 'Justificatifs', FileText],
                [4, 'Légal & Envoi', ShieldCheck],
              ] as const
            ).map(([num, label, Icon]) => {
              const active = step === num;
              const done = step > num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => setStep(num)}
                  className={`px-4 py-3.5 flex items-center justify-center gap-2 text-xs font-semibold transition-colors cursor-pointer border-b-2 ${
                    active
                      ? 'border-[#b91c1c] text-neutral-900 bg-white'
                      : done
                      ? 'border-[#047857] text-[#047857]'
                      : 'border-transparent text-neutral-500 hover:text-neutral-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{num}. {label}</span>
                </button>
              );
            })}
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {errors.submit && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                {errors.submit}
              </div>
            )}

            {/* STEP 1: COORDONNÉES & TÉLÉPHONE */}
            {step === 1 && (
              <div className="space-y-5 max-w-2xl">
                <div>
                  <h3 className="text-lg font-bold text-neutral-900">Vos coordonnées personnelles</h3>
                  <p className="text-xs text-neutral-500 mt-1">
                    Ces informations restent strictement confidentielles et protégées (visibles uniquement par vous et l’administrateur M3ana).
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="bd-name" className="block text-xs font-semibold text-neutral-700 mb-1">
                      Nom complet
                    </label>
                    <input
                      id="bd-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-xl"
                      placeholder="ex: Prénom Nom"
                    />
                    {errors.displayName && <p className="mt-1 text-xs text-red-600">{errors.displayName}</p>}
                  </div>
                  <div>
                    <label htmlFor="bd-city" className="block text-xs font-semibold text-neutral-700 mb-1">
                      Ville de résidence
                    </label>
                    <select
                      id="bd-city"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-xl bg-white"
                    >
                      {MOROCCO_CITIES.map((c) => (
                        <option key={c.name} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                    {errors.city && <p className="mt-1 text-xs text-red-600">{errors.city}</p>}
                  </div>
                </div>

                <div>
                  <label htmlFor="bd-address" className="block text-xs font-semibold text-neutral-700 mb-1">
                    Quartier / Adresse (privé, facultatif)
                  </label>
                  <input
                    id="bd-address"
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="ex: Maârif, Boulevard Bir Anzarane"
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-xl"
                  />
                </div>

                {/* Moroccan Phone Verification */}
                <div className="rounded-2xl bg-neutral-50 border border-neutral-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor="bd-phone" className="text-xs font-bold text-neutral-900 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#b91c1c]" aria-hidden="true" />
                      Vérification du numéro de téléphone (+212)
                    </label>
                    {phoneVerified && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857]">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Numéro vérifié
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="bd-phone"
                      type="tel"
                      dir="ltr"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        setPhoneVerified(false);
                        setDemoOtpExpected('');
                        setOtpMessage('');
                      }}
                      placeholder="+212 6 12 34 56 78"
                      className="flex-1 px-3 py-2.5 text-sm border border-neutral-300 rounded-xl bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      className="px-4 py-2.5 rounded-xl bg-neutral-900 text-white text-xs font-semibold hover:bg-neutral-800 whitespace-nowrap cursor-pointer"
                    >
                      Envoyer le code
                    </button>
                  </div>

                  {demoOtpExpected && (
                    <div className="flex flex-col sm:flex-row gap-2 pt-1">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        aria-label="Code de vérification à 6 chiffres"
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value)}
                        placeholder="Code à 6 chiffres"
                        className="flex-1 px-3 py-2 text-sm border border-neutral-300 rounded-xl bg-white tabular-nums tracking-widest"
                      />
                      <button
                        type="button"
                        onClick={handleVerifyOtp}
                        className="px-4 py-2 rounded-xl bg-[#047857] text-white text-xs font-semibold hover:bg-[#065f46] whitespace-nowrap cursor-pointer"
                      >
                        Vérifier le code
                      </button>
                    </div>
                  )}

                  {otpMessage && (
                    <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
                      {otpMessage}
                    </p>
                  )}
                  {otpError && <p className="text-xs text-red-600">{otpError}</p>}
                  {(errors.phone || errors.phoneVerified) && (
                    <p className="text-xs text-red-600">{errors.phone || errors.phoneVerified}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="bd-cin" className="block text-xs font-semibold text-neutral-700 mb-1">
                      N° Carte d’Identité Nationale (CIN — privé)
                    </label>
                    <input
                      id="bd-cin"
                      type="text"
                      value={cinNumber}
                      onChange={(e) => setCinNumber(e.target.value)}
                      placeholder="ex: AB123456"
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-xl"
                    />
                    {errors.cinNumber && <p className="mt-1 text-xs text-red-600">{errors.cinNumber}</p>}
                  </div>
                  <div>
                    <label htmlFor="bd-lic" className="block text-xs font-semibold text-neutral-700 mb-1">
                      N° Permis de conduire (privé)
                    </label>
                    <input
                      id="bd-lic"
                      type="text"
                      value={licenseNumber}
                      onChange={(e) => setLicenseNumber(e.target.value)}
                      placeholder="ex: 24/123456"
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-xl"
                    />
                    {errors.licenseNumber && <p className="mt-1 text-xs text-red-600">{errors.licenseNumber}</p>}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: PHOTO DE PROFIL & VÉHICULE */}
            {step === 2 && (
              <div className="space-y-6 max-w-2xl">
                <div>
                  <h3 className="text-lg font-bold text-neutral-900">Photo de profil et véhicule</h3>
                  <p className="text-xs text-neutral-500 mt-1">
                    Renseignez les caractéristiques exactes du véhicule qui figurera sur votre carte grise et votre assurance.
                  </p>
                </div>

                {/* Profile Photo Upload */}
                <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 flex flex-wrap items-center gap-4">
                  <div className="w-20 h-20 rounded-2xl bg-neutral-200 overflow-hidden flex items-center justify-center shrink-0 border border-neutral-300">
                    {docsByType.profile_photo ? (
                      <img
                        src={docsByType.profile_photo.dataUrl}
                        alt="Aperçu photo de profil conducteur"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <UserCheck className="w-8 h-8 text-neutral-400" aria-hidden="true" />
                    )}
                  </div>
                  <div className="flex-1 min-w-[200px] space-y-1.5">
                    <div className="text-sm font-bold text-neutral-900">Photo de profil conducteur</div>
                    <p className="text-xs text-neutral-500">{DRIVER_DOC_LABELS.profile_photo.hintFr}</p>
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-neutral-300 text-xs font-semibold text-neutral-800 hover:bg-neutral-100 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {uploadingDoc === 'profile_photo'
                          ? 'Compression & envoi...'
                          : docsByType.profile_photo
                          ? 'Changer la photo'
                          : 'Ajouter ma photo'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        disabled={uploadingDoc !== null}
                        onChange={(e) => {
                          void handleFileChange('profile_photo', e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {errors.profile_photo && <p className="text-xs text-red-600">{errors.profile_photo}</p>}
                  </div>
                </div>

                {uploadError && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                    {uploadError}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="bd-model" className="block text-xs font-semibold text-neutral-700 mb-1">
                      Marque & Modèle
                    </label>
                    <input
                      id="bd-model"
                      type="text"
                      value={vehicleModel}
                      onChange={(e) => setVehicleModel(e.target.value)}
                      placeholder="ex: Dacia Sandero Stepway"
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-xl"
                    />
                    {errors.vehicleModel && <p className="mt-1 text-xs text-red-600">{errors.vehicleModel}</p>}
                  </div>
                  <div>
                    <label htmlFor="bd-color" className="block text-xs font-semibold text-neutral-700 mb-1">
                      Couleur
                    </label>
                    <input
                      id="bd-color"
                      type="text"
                      value={vehicleColor}
                      onChange={(e) => setVehicleColor(e.target.value)}
                      placeholder="ex: Blanc / Gris"
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-xl"
                    />
                    {errors.vehicleColor && <p className="mt-1 text-xs text-red-600">{errors.vehicleColor}</p>}
                  </div>
                  <div>
                    <label htmlFor="bd-year" className="block text-xs font-semibold text-neutral-700 mb-1">
                      Année de mise en circulation
                    </label>
                    <input
                      id="bd-year"
                      type="number"
                      min={1990}
                      max={new Date().getFullYear() + 1}
                      value={vehicleYear}
                      onChange={(e) => setVehicleYear(Number(e.target.value))}
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-xl tabular-nums"
                    />
                    {errors.vehicleYear && <p className="mt-1 text-xs text-red-600">{errors.vehicleYear}</p>}
                  </div>
                  <div>
                    <label htmlFor="bd-plate" className="block text-xs font-semibold text-neutral-700 mb-1">
                      Immatriculation (privée)
                    </label>
                    <input
                      id="bd-plate"
                      type="text"
                      value={vehiclePlate}
                      onChange={(e) => setVehiclePlate(e.target.value)}
                      placeholder="ex: 12345-A-6"
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-xl"
                    />
                    {errors.vehiclePlate && <p className="mt-1 text-xs text-red-600">{errors.vehiclePlate}</p>}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: JUSTIFICATIFS (PERMIS, CARTE GRISE, ASSURANCE, EXTRA) */}
            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-lg font-bold text-neutral-900">Télécharger vos justificatifs</h3>
                  <p className="text-xs text-neutral-500 mt-1">
                    Formats acceptés : JPG, PNG ou WebP (max 5 Mo, compressés automatiquement). Stockés dans un espace privé protégé accessible uniquement à vous et à l’administrateur M3ana.
                  </p>
                </div>

                {uploadError && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                    {uploadError}
                  </p>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {DOC_UPLOAD_ORDER.map((docType) => {
                    const meta = DRIVER_DOC_LABELS[docType];
                    const uploaded = docsByType[docType];
                    const isRequested = requestedDocs.includes(docType);
                    const isRequired = docType !== 'extra_doc' || isRequested;
                    return (
                      <div
                        key={docType}
                        className={`rounded-2xl border p-4 space-y-3 ${
                          isRequested
                            ? 'border-amber-300 bg-amber-50/50'
                            : uploaded
                            ? 'border-emerald-200 bg-emerald-50/30'
                            : 'border-neutral-200 bg-neutral-50/60'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-bold text-neutral-900 flex items-center gap-1.5">
                              <span>{lang === 'ar' ? meta.ar : meta.fr}</span>
                              {!isRequired && (
                                <span className="text-[11px] font-normal text-neutral-500">(facultatif)</span>
                              )}
                            </div>
                            <p className="text-xs text-neutral-500 mt-0.5">{meta.hintFr}</p>
                          </div>
                          {uploaded && <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" aria-hidden="true" />}
                        </div>

                        {uploaded && (
                          <div className="rounded-xl overflow-hidden border border-neutral-200 bg-white">
                            <img
                              src={uploaded.dataUrl}
                              alt={meta.fr}
                              className="w-full h-32 object-cover"
                            />
                            <div className="px-3 py-1.5 text-[11px] text-neutral-600 flex justify-between">
                              <span className="truncate">{uploaded.fileName}</span>
                              <span className="tabular-nums shrink-0">{Math.round(uploaded.sizeBytes / 1024)} Ko</span>
                            </div>
                          </div>
                        )}

                        <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-neutral-300 text-xs font-semibold text-neutral-800 hover:bg-neutral-100 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {uploadingDoc === docType
                              ? 'Envoi sécurisé...'
                              : uploaded
                              ? 'Remplacer la pièce'
                              : 'Importer l’image'}
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="sr-only"
                            disabled={uploadingDoc !== null}
                            onChange={(e) => {
                              void handleFileChange(docType, e.target.files?.[0]);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {errors[docType] && <p className="text-xs text-red-600">{errors[docType]}</p>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 4: CONDITIONS LÉGALES MAROC & ENVOI */}
            {step === 4 && (
              <div className="space-y-6 max-w-2xl">
                <div>
                  <h3 className="text-lg font-bold text-neutral-900">Conformité légale au Maroc & envoi</h3>
                  <p className="text-xs text-neutral-500 mt-1">
                    Avant d’autoriser un conducteur sur M3ana, vous devez confirmer chaque engagement légal ci-dessous.
                  </p>
                </div>

                <div className="space-y-3">
                  {LEGAL_CONDITIONS_MOROCCO.map((item) => (
                    <label
                      key={item.key}
                      className="flex items-start gap-3 p-3.5 rounded-xl border border-neutral-200 hover:bg-neutral-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={legalChecklist[item.key]}
                        onChange={(e) =>
                          setLegalChecklist((prev) => ({ ...prev, [item.key]: e.target.checked }))
                        }
                        className="mt-0.5 rounded border-neutral-300"
                      />
                      <span className="text-xs text-neutral-800 leading-relaxed">
                        {lang === 'ar' ? item.labelAr : item.labelFr}
                      </span>
                    </label>
                  ))}
                  {errors.legal && <p className="text-xs text-red-600 font-medium">{errors.legal}</p>}
                </div>

                <div>
                  <label htmlFor="bd-note" className="block text-xs font-semibold text-neutral-700 mb-1">
                    Remarque pour l’équipe de validation (facultatif)
                  </label>
                  <textarea
                    id="bd-note"
                    rows={2}
                    maxLength={300}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Précision sur vos documents ou vos trajets habituels..."
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl"
                  />
                </div>

                <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-4 text-xs text-neutral-700 space-y-1">
                  <div className="font-bold text-neutral-900">Récapitulatif du dossier</div>
                  <div>{displayName} · {city} · {phoneVerified ? 'Téléphone vérifié' : 'Téléphone non vérifié'}</div>
                  <div>Véhicule : {vehicleModel} {vehicleColor} ({vehicleYear})</div>
                  <div>Documents déposés : {uploadedDocTypes.length} pièce(s) protégée(s)</div>
                </div>
              </div>
            )}

            {/* Wizard Navigation Footer */}
            <div className="pt-5 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-3">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.max(1, s - 1) as 1 | 2 | 3 | 4)}
                  className="px-4 py-2.5 rounded-xl border border-neutral-300 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 cursor-pointer"
                >
                  Précédent
                </button>
              ) : (
                <div />
              )}

              {step < 4 ? (
                <button
                  type="button"
                  onClick={goNextStep}
                  className="px-6 py-2.5 rounded-xl bg-neutral-900 text-white text-xs font-semibold hover:bg-neutral-800 cursor-pointer"
                >
                  Étape suivante
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 rounded-xl bg-[#047857] text-white text-sm font-semibold hover:bg-[#065f46] disabled:bg-neutral-300 cursor-pointer"
                >
                  {submitting
                    ? 'Envoi en cours...'
                    : editingResubmit
                    ? 'Renvoyer mon dossier mis à jour'
                    : 'Envoyer mon dossier pour validation'}
                </button>
              )}
            </div>
          </div>
        </form>
      )}
    </div>
  );
};
