import React, { useState } from 'react';
import { MessageSquare, Send, Star, X } from 'lucide-react';
import { Booking, Message, UserProfile } from '../types/m3ana';
import { Translations } from '../i18n/translations';

interface Props {
  currentUser: UserProfile | null;
  bookings: Booking[];
  messagesByBooking: Record<string, Message[]>;
  t: Translations;
  onRequireAuth: () => void;
  onCancelBooking: (booking: Booking) => Promise<void>;
  onSendMessage: (booking: Booking, recipientId: string, text: string) => Promise<void>;
  onLoadMessages: (bookingId: string) => Promise<void>;
  onSubmitReview: (booking: Booking, rating: number, comment: string) => Promise<void>;
}

export const PassengerView: React.FC<Props> = ({
  currentUser,
  bookings,
  messagesByBooking,
  t,
  onRequireAuth,
  onCancelBooking,
  onSendMessage,
  onLoadMessages,
  onSubmitReview,
}) => {
  const [activeChatBooking, setActiveChatBooking] = useState<Booking | null>(null);
  const [chatText, setChatText] = useState('');
  const [reviewBooking, setReviewBooking] = useState<Booking | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');

  if (!currentUser) {
    return (
      <section className="max-w-2xl mx-auto py-16 px-6 text-center bg-white border border-neutral-200 rounded-2xl">
        <h2 className="text-2xl font-bold text-neutral-900 font-display">{t.passengerHistoryTitle}</h2>
        <p className="mt-2 text-sm text-neutral-600">
          Connectez-vous pour réserver des places, consulter votre historique, contacter vos conducteurs et déposer des avis.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="mt-6 px-6 py-3 rounded-xl bg-[#b91c1c] text-white text-sm font-semibold hover:bg-[#991b1b] transition-colors cursor-pointer"
        >
          {t.signIn}
        </button>
      </section>
    );
  }

  const handleOpenChat = async (bk: Booking) => {
    setActiveChatBooking(bk);
    await onLoadMessages(bk.id);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChatBooking || !chatText.trim()) return;
    await onSendMessage(activeChatBooking, activeChatBooking.driverId, chatText.trim());
    setChatText('');
  };

  const handleCancel = async (bk: Booking) => {
    setBusyId(bk.id);
    setFeedback('');
    try {
      await onCancelBooking(bk);
      setFeedback(`Réservation ${bk.routeLabel} annulée (mode démo remboursé).`);
    } finally {
      setBusyId(null);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewBooking) return;
    setBusyId(reviewBooking.id);
    try {
      await onSubmitReview(reviewBooking, rating, comment);
      setReviewBooking(null);
      setComment('');
      setFeedback('Merci, votre avis a bien été enregistré.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-neutral-900 font-display">{t.passengerHistoryTitle}</h2>
          <p className="text-sm text-neutral-500 mt-1">
            {currentUser.displayName} · {currentUser.city} · {t.demoModeBadge}
          </p>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
          {feedback}
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="bg-white border border-neutral-200 rounded-2xl p-10 text-center">
          <p className="text-base font-semibold text-neutral-900">Aucune réservation pour le moment</p>
          <p className="mt-1 text-sm text-neutral-500">
            Parcourez les trajets disponibles et réservez votre place en mode démonstration.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((bk) => (
            <div
              key={bk.id}
              className="bg-white border border-neutral-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                  <span
                    className={`font-semibold ${
                      bk.status === 'confirmed'
                        ? 'text-[#047857]'
                        : bk.status === 'cancelled'
                        ? 'text-red-700'
                        : 'text-neutral-700'
                    }`}
                  >
                    {bk.status === 'confirmed'
                      ? 'Confirmée'
                      : bk.status === 'cancelled'
                      ? 'Annulée'
                      : 'Terminée'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {bk.departureDate} à {bk.departureTime}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{bk.seats} place(s)</span>
                </div>
                <div className="text-lg font-bold text-neutral-900 font-display">{bk.routeLabel}</div>
                <div className="text-xs text-neutral-600">
                  Conducteur : <span className="font-medium text-neutral-800">{bk.driverName}</span> · {t.totalToPayLabel} :{' '}
                  <span dir="ltr" className="font-semibold tabular-nums text-neutral-900">{bk.totalAmount} DH</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleOpenChat(bk)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-neutral-800 bg-neutral-100 rounded-xl hover:bg-neutral-200 transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.contactDriver}
                </button>
                <button
                  type="button"
                  onClick={() => setReviewBooking(bk)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-neutral-800 bg-white border border-neutral-300 rounded-xl hover:bg-neutral-50 transition-colors cursor-pointer"
                >
                  <Star className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                  {t.leaveReview}
                </button>
                {bk.status === 'confirmed' && (
                  <button
                    type="button"
                    disabled={busyId === bk.id}
                    onClick={() => handleCancel(bk)}
                    className="px-3.5 py-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl hover:bg-red-100 transition-colors cursor-pointer"
                  >
                    {t.cancelBooking}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Private Chat Drawer */}
      {activeChatBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md bg-white border border-neutral-200 rounded-2xl overflow-hidden flex flex-col max-h-[80vh]">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-neutral-100">
              <div>
                <h3 className="text-sm font-bold text-neutral-900">{activeChatBooking.driverName}</h3>
                <p className="text-xs text-neutral-500">{activeChatBooking.routeLabel}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveChatBooking(null)}
                aria-label="Fermer"
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-neutral-50 min-h-[220px]">
              {(messagesByBooking[activeChatBooking.id] || []).length === 0 ? (
                <p className="text-xs text-neutral-500 text-center py-8">
                  Démarrez la conversation privée pour convenir du point de rendez-vous exact.
                </p>
              ) : (
                (messagesByBooking[activeChatBooking.id] || []).map((m) => (
                  <div
                    key={m.id}
                    className={`max-w-[80%] px-3.5 py-2 rounded-xl text-sm ${
                      m.senderId === currentUser.uid
                        ? 'ms-auto bg-[#b91c1c] text-white'
                        : 'bg-white border border-neutral-200 text-neutral-900'
                    }`}
                  >
                    <div className="text-[10px] opacity-75 mb-0.5">{m.senderName}</div>
                    <div>{m.text}</div>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleSend} className="p-3 border-t border-neutral-100 flex gap-2 bg-white">
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder={t.messagePlaceholder}
                maxLength={500}
                className="flex-1 px-3 py-2 text-sm border border-neutral-300 rounded-xl"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-[#b91c1c] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                {t.sendBtn}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={handleReviewSubmit}
            className="w-full max-w-sm bg-white border border-neutral-200 rounded-2xl p-6 space-y-4"
          >
            <h3 className="text-base font-bold text-neutral-900">Noter {reviewBooking.driverName}</h3>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  aria-label={`${n} étoiles`}
                  className="p-1.5 rounded-lg hover:bg-neutral-100 cursor-pointer"
                >
                  <Star
                    className={`w-6 h-6 ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-neutral-300'}`}
                  />
                </button>
              ))}
            </div>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              maxLength={400}
              placeholder="Partagez votre expérience de trajet..."
              className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-xl"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={busyId === reviewBooking.id}
                className="flex-1 py-2.5 rounded-xl bg-[#b91c1c] text-white text-sm font-semibold cursor-pointer"
              >
                Publier l’avis
              </button>
              <button
                type="button"
                onClick={() => setReviewBooking(null)}
                className="px-4 py-2.5 rounded-xl border border-neutral-300 text-sm font-medium text-neutral-700 cursor-pointer"
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
