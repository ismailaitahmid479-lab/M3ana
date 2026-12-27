import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileCheck2,
  Phone,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  DriverDocType,
  DriverDocumentRecord,
  UserPrivateInfo,
  VerificationRequest,
} from '../types/m3ana';
import { Translations } from '../i18n/translations';
import { DRIVER_DOC_LABELS, getVerificationStatusMeta } from '../utils/driverOnboarding';
import {
  fetchDriverDocuments,
  fetchDriverPrivateInfo,
} from '../services/firestoreService';

interface Props {
  verifications: VerificationRequest[];
  t: Translations;
  onDecideVerification: (
    req: VerificationRequest,
    decision: 'approved' | 'needs_documents' | 'rejected',
    note: string,
    requestedDocs?: DriverDocType[]
  ) => Promise<void>;
}

const REQUESTABLE_DOCS: DriverDocType[] = [
  'profile_photo',
  'license',
  'carte_grise',
  'insurance',
  'extra_doc',
];

export const AdminVerificationPanel: React.FC<Props> = ({
  verifications,
  t,
  onDecideVerification,
}) => {
  const [openId, setOpenId] = useState<string | null>(null);
  const [loadingDocsId, setLoadingDocsId] = useState<string | null>(null);
  const [docsByDriver, setDocsByDriver] = useState<Record<string, DriverDocumentRecord[]>>({});
  const [privateByDriver, setPrivateByDriver] = useState<Record<string, UserPrivateInfo | null>>({});
  const [adminNotes, setAdminNotes] = useState<Record<string, string>>({});
  const [selectedExtraDocs, setSelectedExtraDocs] = useState<Record<string, DriverDocType[]>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleInspect = async (req: VerificationRequest) => {
    if (openId === req.id) {
      setOpenId(null);
      return;
    }
    setOpenId(req.id);
    setErrorMsg('');
    if (!docsByDriver[req.driverId]) {
      setLoadingDocsId(req.id);
      try {
        const [docs, priv] = await Promise.all([
          fetchDriverDocuments(req.driverId),
          fetchDriverPrivateInfo(req.driverId),
        ]);
        setDocsByDriver((prev) => ({ ...prev, [req.driverId]: docs }));
        setPrivateByDriver((prev) => ({ ...prev, [req.driverId]: priv }));
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Impossible de charger les justificatifs privés.');
      } finally {
        setLoadingDocsId(null);
      }
    }
  };

  const toggleReqDoc = (reqId: string, docType: DriverDocType) => {
    setSelectedExtraDocs((prev) => {
      const current = prev[reqId] || [];
      const next = current.includes(docType)
        ? current.filter((d) => d !== docType)
        : [...current, docType];
      return { ...prev, [reqId]: next };
    });
  };

  const handleDecision = async (
    req: VerificationRequest,
    decision: 'approved' | 'needs_documents' | 'rejected'
  ) => {
    setErrorMsg('');
    const note = (adminNotes[req.id] || '').trim();
    const extraDocs = selectedExtraDocs[req.id] || [];

    if (decision === 'needs_documents' && extraDocs.length === 0) {
      setErrorMsg('Sélectionnez au moins un document complémentaire à demander au conducteur.');
      return;
    }
    if (decision === 'rejected' && note.length < 3) {
      setErrorMsg('Indiquez un motif de refus clair pour informer le conducteur.');
      return;
    }

    setBusyId(req.id);
    try {
      const finalNote =
        note ||
        (decision === 'approved'
          ? 'Dossier complet et conforme au cadre légal marocain.'
          : decision === 'needs_documents'
          ? 'Veuillez fournir les pièces complémentaires demandées.'
          : 'Dossier non conforme.');
      await onDecideVerification(req, decision, finalNote, extraDocs);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur lors de la mise à jour du dossier.');
    } finally {
      setBusyId(null);
    }
  };

  if (verifications.length === 0) {
    return (
      <div className="bg-white border border-neutral-200 rounded-2xl p-8 text-center text-sm text-neutral-500">
        Aucune demande d’inscription conducteur enregistrée.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
          {errorMsg}
        </div>
      )}

      {verifications.map((req) => {
        const meta = getVerificationStatusMeta(req.status);
        const isOpen = openId === req.id;
        const docs = docsByDriver[req.driverId] || [];
        const priv = privateByDriver[req.driverId];
        const chosenDocs = selectedExtraDocs[req.id] || [];
        const isBusy = busyId === req.id;

        return (
          <div
            key={req.id}
            className="bg-white border border-neutral-200 rounded-2xl overflow-hidden"
          >
            <div className="p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-neutral-900">{req.driverName}</span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                      meta.tone === 'green'
                        ? 'bg-emerald-50 text-[#047857]'
                        : meta.tone === 'amber'
                        ? 'bg-amber-50 text-amber-800'
                        : meta.tone === 'red'
                        ? 'bg-red-50 text-[#b91c1c]'
                        : 'bg-neutral-100 text-neutral-600'
                    }`}
                  >
                    {meta.labelFr}
                  </span>
                </div>
                <div className="text-neutral-600">
                  {req.city} · {req.vehicleModel} {req.vehicleColor || ''} ({req.vehicleYear}) · Plaque : {req.vehiclePlateMasked}
                </div>
                <div className="text-neutral-500 flex flex-wrap items-center gap-2 tabular-nums">
                  <span>CIN ****{req.cinLast4}</span>
                  <span>·</span>
                  <span>Permis ****{req.licenseLast4}</span>
                  {req.phoneMasked && (
                    <>
                      <span>·</span>
                      <span dir="ltr" className="inline-flex items-center gap-1">
                        <Phone className="w-3 h-3" aria-hidden="true" />
                        {req.phoneMasked}
                        {req.phoneVerified && <span className="text-[#047857] font-semibold">(Vérifié)</span>}
                      </span>
                    </>
                  )}
                  {req.legalAccepted && (
                    <>
                      <span>·</span>
                      <span className="text-[#047857] inline-flex items-center gap-1 font-medium">
                        <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                        Conditions Maroc acceptées
                      </span>
                    </>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => void handleInspect(req)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-neutral-300 bg-neutral-50 text-xs font-semibold text-neutral-800 hover:bg-neutral-100 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                {isOpen ? 'Masquer le dossier' : 'Examiner le dossier'}
              </button>
            </div>

            {isOpen && (
              <div className="border-t border-neutral-100 bg-neutral-50/60 p-5 space-y-5">
                {loadingDocsId === req.id ? (
                  <p className="text-xs text-neutral-500">Chargement des documents protégés...</p>
                ) : (
                  <>
                    {/* Private PII summary (strictly admin) */}
                    {priv && (
                      <div className="rounded-xl bg-white border border-neutral-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                        <div>
                          <div className="text-neutral-500">Téléphone complet</div>
                          <div className="font-semibold text-neutral-900" dir="ltr">
                            {priv.phone || '—'} {priv.phoneVerified ? '✓' : '(non vérifié)'}
                          </div>
                        </div>
                        <div>
                          <div className="text-neutral-500">CIN</div>
                          <div className="font-semibold text-neutral-900">{priv.cinNumber || '—'}</div>
                        </div>
                        <div>
                          <div className="text-neutral-500">Permis</div>
                          <div className="font-semibold text-neutral-900">{priv.licenseNumber || '—'}</div>
                        </div>
                        <div>
                          <div className="text-neutral-500">Immatriculation</div>
                          <div className="font-semibold text-neutral-900">{priv.vehiclePlate || '—'}</div>
                        </div>
                      </div>
                    )}

                    {/* Uploaded Documents Previews */}
                    <div className="space-y-2">
                      <div className="text-xs font-bold text-neutral-900 flex items-center gap-1.5">
                        <FileCheck2 className="w-4 h-4 text-[#047857]" aria-hidden="true" />
                        Pièces justificatives déposées ({docs.length})
                      </div>
                      {docs.length === 0 ? (
                        <p className="text-xs text-neutral-500">
                          Aucune image déposée dans le coffre privé pour ce dossier.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                          {docs.map((docItem) => (
                            <div key={docItem.docType} className="rounded-xl bg-white border border-neutral-200 overflow-hidden">
                              <img
                                src={docItem.dataUrl}
                                alt={DRIVER_DOC_LABELS[docItem.docType]?.fr || docItem.docType}
                                className="w-full h-36 object-cover"
                              />
                              <div className="p-2.5 text-xs">
                                <div className="font-semibold text-neutral-900">
                                  {DRIVER_DOC_LABELS[docItem.docType]?.fr || docItem.docType}
                                </div>
                                <div className="text-[11px] text-neutral-500 truncate">{docItem.fileName}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {req.note && (
                      <div className="text-xs text-neutral-700 bg-white border border-neutral-200 rounded-xl p-3">
                        <span className="font-semibold">Note du candidat :</span> {req.note}
                      </div>
                    )}

                    {/* Admin Decision Controls */}
                    <div className="pt-4 border-t border-neutral-200 space-y-4">
                      <div>
                        <label htmlFor={`adm-note-${req.id}`} className="block text-xs font-semibold text-neutral-700 mb-1">
                          Commentaire / motif (visible par le conducteur)
                        </label>
                        <textarea
                          id={`adm-note-${req.id}`}
                          rows={2}
                          maxLength={300}
                          value={adminNotes[req.id] ?? req.adminNote ?? ''}
                          onChange={(e) => setAdminNotes((p) => ({ ...p, [req.id]: e.target.value }))}
                          placeholder="ex: Merci de renvoyer une photo plus nette de l’attestation d’assurance..."
                          className="w-full px-3 py-2 text-xs bg-white border border-neutral-300 rounded-xl"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-xs font-semibold text-neutral-700">
                          Pièces à demander en cas de complément :
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {REQUESTABLE_DOCS.map((dt) => {
                            const active = chosenDocs.includes(dt);
                            return (
                              <button
                                key={dt}
                                type="button"
                                onClick={() => toggleReqDoc(req.id, dt)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer ${
                                  active
                                    ? 'bg-amber-100 border-amber-400 text-amber-900'
                                    : 'bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-100'
                                }`}
                              >
                                {DRIVER_DOC_LABELS[dt].fr}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDecision(req, 'approved')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#047857] text-white text-xs font-semibold hover:bg-[#065f46] disabled:bg-neutral-300 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          {t.approve}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDecision(req, 'needs_documents')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-50 text-amber-900 border border-amber-300 text-xs font-semibold hover:bg-amber-100 disabled:opacity-50 cursor-pointer"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                          {t.requestExtraDocs}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDecision(req, 'rejected')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-50 text-[#b91c1c] border border-red-200 text-xs font-semibold hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          {t.reject}
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
