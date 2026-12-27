import { AppLanguage } from '../types/m3ana';

export interface Translations {
  dir: 'ltr' | 'rtl';
  navExplore: string;
  navMap: string;
  navPassenger: string;
  navDriver: string;
  navAdmin: string;
  signIn: string;
  signOut: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  typeAll: string;
  typeIntercity: string;
  typeDaily: string;
  fromLabel: string;
  toLabel: string;
  dateLabel: string;
  timeLabel: string;
  seatsLabel: string;
  searchBtn: string;
  clearFilter: string;
  popularRoutes: string;
  availableRides: string;
  noRidesTitle: string;
  noRidesDesc: string;
  perSeat: string;
  seatsLeft: string;
  seatLeft: string;
  verifiedDriver: string;
  pendingVerification: string;
  recurringLabel: string;
  demoModeBadge: string;
  bookSeat: string;
  viewDetails: string;
  confirmBooking: string;
  cancelBooking: string;
  commissionTitle: string;
  commissionExplain: string;
  commissionGross: string;
  commissionFee: string;
  commissionNet: string;
  demoPaymentNotice: string;
  legalBanner: string;
  publishRideTitle: string;
  publishRideBtn: string;
  driverWalletTitle: string;
  passengerHistoryTitle: string;
  adminTitle: string;
  contactDriver: string;
  reportIssue: string;
  reviewsTitle: string;
  leaveReview: string;
  installApp: string;
  offlineMessage: string;
  distanceLabel: string;
  durationLabel: string;
  cityPlaceholder: string;
  districtPlaceholder: string;
  vehicleLabel: string;
  notesLabel: string;
  verifyDocsTitle: string;
  verifyDocsBtn: string;
  allMorocco: string;
  statsUsers: string;
  statsDrivers: string;
  statsPassengers: string;
  statsRides: string;
  statsBookings: string;
  statsCommissions: string;
  approve: string;
  reject: string;
  suspend: string;
  reactivate: string;
  resolve: string;
  sendBtn: string;
  messagePlaceholder: string;
  emptyPlatformTitle: string;
  emptyPlatformDesc: string;
  testimonialsTitle: string;
  testimonialsSubtitle: string;
  testimonialsDisclaimer: string;
  fareGuideTitle: string;
  fareGuideSubtitle: string;
  fareGuideNote: string;
  fareColRoute: string;
  fareColDistance: string;
  fareColToll: string;
  fareColRange: string;
  fareColRecommended: string;
  fareColDriverNet: string;
  applyRecommendedBtn: string;
  autoPriceTitle: string;
  autoPriceDesc: string;
  autoPriceLockedNotice: string;
  autoPriceEstimateLabel: string;
  adminPricingTab: string;
  adminPricingSaved: string;
  totalToPayLabel: string;
  becomeDriver: string;
  becomeDriverSubtitle: string;
  createDriverAccountBtn: string;
  needsDocuments: string;
  publishLockedTitle: string;
  publishLockedDesc: string;
  requestExtraDocs: string;
}

export const TRANSLATIONS: Record<AppLanguage, Translations> = {
  fr: {
    dir: 'ltr',
    navExplore: 'Trajets',
    navMap: 'Carte',
    navPassenger: 'Passager',
    navDriver: 'Conducteur',
    navAdmin: 'Admin',
    signIn: 'Connexion',
    signOut: 'Déconnexion',
    heroEyebrow: 'Partout au Maroc · Interurbain & Quotidien',
    heroTitle: 'Partagez la route entre chaque ville du Maroc.',
    heroSubtitle:
      'Trajets entre villes (Casablanca–Rabat, Tanger–Fès, Agadir–Marrakech) et déplacements domicile-travail ou université à frais partagés.',
    typeAll: 'Tous les trajets',
    typeIntercity: 'Entre villes',
    typeDaily: 'Quotidien',
    fromLabel: 'Départ',
    toLabel: 'Arrivée',
    dateLabel: 'Date',
    timeLabel: 'Heure',
    seatsLabel: 'Places',
    searchBtn: 'Rechercher',
    clearFilter: 'Réinitialiser',
    popularRoutes: 'Axes fréquents',
    availableRides: 'Trajets disponibles',
    noRidesTitle: 'Aucun trajet ne correspond à cette recherche',
    noRidesDesc: 'Essayez une autre date, une autre ville voisine ou réinitialisez les filtres.',
    perSeat: '/ place',
    seatsLeft: 'places libres',
    seatLeft: 'place libre',
    verifiedDriver: 'Profil vérifié',
    pendingVerification: 'Vérification en cours',
    recurringLabel: 'Régulier',
    demoModeBadge: 'Mode démonstration (sans argent réel)',
    bookSeat: 'Réserver',
    viewDetails: 'Détails',
    confirmBooking: 'Confirmer la réservation (démo)',
    cancelBooking: 'Annuler',
    commissionTitle: 'Partage transparent des frais',
    commissionExplain: 'Commission M3ana de 10 % à la charge du conducteur sur chaque réservation confirmée.',
    commissionGross: 'Prix total passager',
    commissionFee: 'Commission M3ana (10 %)',
    commissionNet: 'Net revenant au conducteur',
    demoPaymentNotice:
      'Paiements réels désactivés en attente de validation juridique et d’intégration d’un prestataire agréé au Maroc. Toute réservation fonctionne en mode démonstration traçable.',
    legalBanner:
      'M3ana facilite exclusivement le covoiturage à frais partagés entre particuliers conformément au cadre légal marocain. Aucun transport professionnel non autorisé n’est permis.',
    publishRideTitle: 'Publier un trajet',
    publishRideBtn: 'Publier le trajet',
    driverWalletTitle: 'Portefeuille conducteur & commissions',
    passengerHistoryTitle: 'Historique de mes réservations',
    adminTitle: 'Administration M3ana',
    contactDriver: 'Contacter',
    reportIssue: 'Signaler',
    reviewsTitle: 'Avis des passagers',
    leaveReview: 'Laisser un avis',
    installApp: 'Installer l’app',
    offlineMessage: 'Mode hors connexion — données en cache affichées.',
    distanceLabel: 'Distance estimée',
    durationLabel: 'Durée estimée',
    cityPlaceholder: 'Toutes les villes',
    districtPlaceholder: 'Quartier ou repère (ex: Maârif, Agdal)',
    vehicleLabel: 'Véhicule',
    notesLabel: 'Précisions pour les passagers',
    verifyDocsTitle: 'Vérification d’identité et documents',
    verifyDocsBtn: 'Envoyer pour vérification',
    allMorocco: 'Tout le Maroc',
    statsUsers: 'Inscrits',
    statsDrivers: 'Conducteurs',
    statsPassengers: 'Passagers',
    statsRides: 'Trajets',
    statsBookings: 'Réservations',
    statsCommissions: 'Commissions M3ana',
    approve: 'Valider',
    reject: 'Refuser',
    suspend: 'Suspendre',
    reactivate: 'Réactiver',
    resolve: 'Résoudre',
    sendBtn: 'Envoyer',
    messagePlaceholder: 'Écrire un message privé...',
    emptyPlatformTitle: 'Aucun trajet publié pour le moment',
    emptyPlatformDesc:
      'M3ana n’affiche aucun faux conducteur. Les annonces apparaîtront ici dès que des conducteurs vérifiés publieront leurs premiers trajets.',
    testimonialsTitle: 'Témoignages',
    testimonialsSubtitle:
      'Ce que les voyageurs et étudiants attendent du covoiturage à prix automatique au Maroc.',
    testimonialsDisclaimer:
      'Témoignages illustratifs — aucun faux compte conducteur ni faux trajet n’est affiché sur la plateforme.',
    fareGuideTitle: 'Tarifs automatiques par trajet',
    fareGuideSubtitle:
      'Calculés automatiquement selon la distance réelle et le tarif kilométrique en vigueur sur M3ana.',
    fareGuideNote:
      'Cliquez sur un axe pour afficher les trajets correspondants. Prix final par place.',
    fareColRoute: 'Axe',
    fareColDistance: 'Distance',
    fareColToll: 'Tarif / km',
    fareColRange: 'Durée estimée',
    fareColRecommended: 'Prix / place',
    fareColDriverNet: 'Net conducteur (90 %)',
    applyRecommendedBtn: 'Tarif automatique M3ana',
    autoPriceTitle: 'Prix calculé automatiquement',
    autoPriceDesc:
      'Chaque trajet applique un tarif kilométrique fixe défini par M3ana pour garantir un partage équitable des frais au Maroc.',
    autoPriceLockedNotice:
      'Le prix est fixé automatiquement par M3ana selon la distance réelle et le tarif au kilomètre. Il ne peut pas être modifié par le conducteur.',
    autoPriceEstimateLabel: 'Estimation automatique du trajet',
    adminPricingTab: 'Tarification (DH/km)',
    adminPricingSaved: 'Nouveau tarif kilométrique enregistré et appliqué sur toute la plateforme.',
    totalToPayLabel: 'Prix total final',
    becomeDriver: 'Devenir conducteur',
    becomeDriverSubtitle:
      'Complétez votre profil, vérifiez votre téléphone et déposez vos justificatifs pour proposer des trajets au Maroc.',
    createDriverAccountBtn: 'Créer mon compte conducteur',
    needsDocuments: 'Documents complémentaires requis',
    publishLockedTitle: 'Publication verrouillée',
    publishLockedDesc:
      'Tant que votre dossier n’est pas validé par l’administration M3ana, vous ne pouvez pas publier de trajet.',
    requestExtraDocs: 'Demander des documents',
  },
  ar: {
    dir: 'rtl',
    navExplore: 'الرحلات',
    navMap: 'الخريطة',
    navPassenger: 'الراكب',
    navDriver: 'السائق',
    navAdmin: 'الإدارة',
    signIn: 'تسجيل الدخول',
    signOut: 'تسجيل الخروج',
    heroEyebrow: 'في جميع أنحاء المغرب · بين المدن ويومي',
    heroTitle: 'شارك طريقك بين مدن المغرب بكل أمان.',
    heroSubtitle:
      'رحلات بين المدن (الدار البيضاء–الرباط، طنجة–فاس، أكادير–مراكش) وتنقلات يومية إلى العمل والجامعة بتقاسم المصاريف.',
    typeAll: 'جميع الرحلات',
    typeIntercity: 'بين المدن',
    typeDaily: 'يومي',
    fromLabel: 'الانطلاق',
    toLabel: 'الوصول',
    dateLabel: 'التاريخ',
    timeLabel: 'الساعة',
    seatsLabel: 'المقاعد',
    searchBtn: 'بحث',
    clearFilter: 'إعادة تعيين',
    popularRoutes: 'المسارات الأكثر طلباً',
    availableRides: 'الرحلات المتاحة',
    noRidesTitle: 'لا توجد رحلات مطابقة لبحثك',
    noRidesDesc: 'جرّب تاريخاً آخر أو مدينة مجاورة أو أعد ضبط المرشحات.',
    perSeat: '/ للمقعد',
    seatsLeft: 'مقاعد متاحة',
    seatLeft: 'مقعد متاح',
    verifiedDriver: 'سائق موثّق',
    pendingVerification: 'قيد المراجعة',
    recurringLabel: 'متكرر',
    demoModeBadge: 'وضع تجريبي (بدون أموال حقيقية)',
    bookSeat: 'حجز',
    viewDetails: 'التفاصيل',
    confirmBooking: 'تأكيد الحجز (تجريبي)',
    cancelBooking: 'إلغاء',
    commissionTitle: 'تقاسم شفاف للمصاريف',
    commissionExplain: 'عمولة معانا 10% يتحملها السائق عن كل حجز مؤكد.',
    commissionGross: 'المبلغ الإجمالي للراكب',
    commissionFee: 'عمولة معانا (10%)',
    commissionNet: 'صافي مستحق للسائق',
    demoPaymentNotice:
      'المدفوعات الحقيقية معطلة حالياً في انتظار المصادقة القانونية وربط مزود دفع مرخص في المغرب. جميع الحجوزات تتم في وضع تجريبي قابل للتتبع.',
    legalBanner:
      'تُسهّل معانا فقط التنقل المشترك بتقاسم المصاريف بين الأفراد وفق القوانين المغربية المعمول بها، ولا تسمح بأي نقل مهني غير مرخص.',
    publishRideTitle: 'نشر رحلة جديدة',
    publishRideBtn: 'نشر الرحلة',
    driverWalletTitle: 'محفظة السائق والعمولات',
    passengerHistoryTitle: 'سجل حجوزاتي',
    adminTitle: 'إدارة معانا',
    contactDriver: 'تواصل',
    reportIssue: 'إبلاغ',
    reviewsTitle: 'تقييمات الركاب',
    leaveReview: 'أضف تقييماً',
    installApp: 'تثبيت التطبيق',
    offlineMessage: 'وضع دون اتصال — يتم عرض البيانات المحفوظة.',
    distanceLabel: 'المسافة التقديرية',
    durationLabel: 'المدة التقديرية',
    cityPlaceholder: 'جميع المدن',
    districtPlaceholder: 'الحي أو المعلم (مثال: المعاريف، أكدال)',
    vehicleLabel: 'السيارة',
    notesLabel: 'ملاحظات للركاب',
    verifyDocsTitle: 'توثيق الهوية والوثائق',
    verifyDocsBtn: 'إرسال للتوثيق',
    allMorocco: 'كل المغرب',
    statsUsers: 'المسجلون',
    statsDrivers: 'السائقون',
    statsPassengers: 'الركاب',
    statsRides: 'الرحلات',
    statsBookings: 'الحجوزات',
    statsCommissions: 'عمولات معانا',
    approve: 'موافقة',
    reject: 'رفض',
    suspend: 'توقيف',
    reactivate: 'إعادة تفعيل',
    resolve: 'معالجة',
    sendBtn: 'إرسال',
    messagePlaceholder: 'اكتب رسالة خاصة...',
    emptyPlatformTitle: 'لا توجد رحلات منشورة حالياً',
    emptyPlatformDesc:
      'لا تعرض معانا أي سائقين وهميين. ستظهر الرحلات هنا فور نشرها من طرف سائقين موثّقين.',
    testimonialsTitle: 'شهادات وآراء',
    testimonialsSubtitle:
      'آراء تعكس ما ينتظره المسافرون والطلبة من التنقل المشترك بالتسعيرة التلقائية في المغرب.',
    testimonialsDisclaimer:
      'شهادات توضيحية فقط — لا يتم عرض أي حسابات سائقين وهمية أو رحلات غير حقيقية على المنصة.',
    fareGuideTitle: 'الأسعار التلقائية حسب المسافة',
    fareGuideSubtitle:
      'تُحسب تلقائياً بناءً على المسافة الفعلية والتعريفة الكيلومترية المعتمدة في معانا.',
    fareGuideNote:
      'اضغط على أي مسار لعرض الرحلات المتاحة. السعر النهائي للمقعد.',
    fareColRoute: 'المسار',
    fareColDistance: 'المسافة',
    fareColToll: 'السعر / كلم',
    fareColRange: 'المدة التقديرية',
    fareColRecommended: 'السعر / للمقعد',
    fareColDriverNet: 'صافي السائق (90%)',
    applyRecommendedBtn: 'السعر التلقائي معانا',
    autoPriceTitle: 'حساب تلقائي للسعر',
    autoPriceDesc:
      'يُطبّق على كل رحلة سعر كيلومتري موحد تحدده منصة معانا لضمان تقاسم عادل للمصاريف في المغرب.',
    autoPriceLockedNotice:
      'يتم تحديد السعر تلقائياً من طرف معانا حسب المسافة الفعلية والتعريفة الكيلومترية. لا يمكن للسائق تعديله.',
    autoPriceEstimateLabel: 'التقدير التلقائي للرحلة',
    adminPricingTab: 'التسعيرة (درهم/كلم)',
    adminPricingSaved: 'تم حفظ التعريفة الكيلومترية الجديدة وتطبيقها فوراً على المنصة.',
    totalToPayLabel: 'السعر الإجمالي النهائي',
    becomeDriver: 'كن سائقاً',
    becomeDriverSubtitle:
      'أكمل ملفك الشخصي ووثّق رقم هاتفك وأرسل وثائق السيارة لبدء اقتراح الرحلات في المغرب.',
    createDriverAccountBtn: 'إنشاء حساب سائق',
    needsDocuments: 'مطلوب وثائق إضافية',
    publishLockedTitle: 'نشر الرحلات مقفل',
    publishLockedDesc:
      'لا يمكنك نشر أي رحلة إلا بعد مصادقة إدارة معانا على ملفك ووثائقك.',
    requestExtraDocs: 'طلب وثائق إضافية',
  },
  darija: {
    dir: 'ltr',
    navExplore: 'Trajets',
    navMap: 'Karta',
    navPassenger: 'Rakkab',
    navDriver: 'Chafour',
    navAdmin: 'Idara',
    signIn: 'Dkhol',
    signOut: 'Khrj',
    heroEyebrow: 'F ga3 l-Maghrib · Bin l-modon w yawmi',
    heroTitle: 'Charek triq m3a nas f ga3 l-Maghrib.',
    heroSubtitle:
      'Safar bin l-modon (Casa–Rabat, Tanger–Fès, Agadir–Marrakech) w l-khedma wla l-jami3a kol nhar b taman msharek.',
    typeAll: 'Kolchi',
    typeIntercity: 'Bin l-modon',
    typeDaily: 'Kol nhar',
    fromLabel: 'Mnin ghadi',
    toLabel: 'Fin ghadi',
    dateLabel: 'Nhar',
    timeLabel: 'Sa3a',
    seatsLabel: 'Blayes',
    searchBtn: 'Qelleb',
    clearFilter: 'Msa7 l-filtre',
    popularRoutes: 'Triqat li kayn fihom t-talab',
    availableRides: 'Trajets li mojoudin daba',
    noRidesTitle: 'Ma lqina hta trajet b had l-recherche',
    noRidesDesc: 'Jerreb nhar akhor wla mdina qriba wla msa7 l-filtres.',
    perSeat: '/ l-blasa',
    seatsLeft: 'blayes baqin',
    seatLeft: 'blasa baqa',
    verifiedDriver: 'Chafour mwattaq',
    pendingVerification: 'F intidar t-tawtiq',
    recurringLabel: 'Dima',
    demoModeBadge: 'Mode démo (bla flous haqiqiyin)',
    bookSeat: 'Chdd blasa',
    viewDetails: 'Chouf kter',
    confirmBooking: 'Aked l-blasa (démo)',
    cancelBooking: 'Lghi',
    commissionTitle: 'Kifach kaytqssem l-masrof',
    commissionExplain: 'Commission M3ana hiya 10% kaykhellesha ch-chafour f kol blasa m-akda.',
    commissionGross: 'Taman li kaykhelles r-rakkab',
    commissionFee: 'Commission M3ana (10%)',
    commissionNet: 'Li kaybqqa l ch-chafour',
    demoPaymentNotice:
      'L-paiement haqiqi baqi ma tfa3elch hta ykoun l-moufaqa l-qanouniya w prestataire mrakhas f l-Maghrib. Daba kolchi f mode démo.',
    legalBanner:
      'M3ana hiya wasita ghir bach nas ycharko masrof t-triq binathom b ihtiram l-qanoun l-maghribi. Naql sirri mamnou3.',
    publishRideTitle: 'Lo7 trajet jdid',
    publishRideBtn: 'Lo7 trajet',
    driverWalletTitle: 'Bortfeille ch-chafour w commissions',
    passengerHistoryTitle: 'Trajets li chddit',
    adminTitle: 'Idara dyal M3ana',
    contactDriver: 'Sifet msg',
    reportIssue: 'Ballegh',
    reviewsTitle: 'Ra2y d r-rokkab',
    leaveReview: '3ti noqta',
    installApp: 'Installi l-app',
    offlineMessage: 'Bla connexion — kayban lik li t-sajjel men qbel.',
    distanceLabel: 'L-masafa',
    durationLabel: 'L-waqt',
    cityPlaceholder: 'Ga3 l-modon',
    districtPlaceholder: 'L-hay (matalan: Maârif, Agdal)',
    vehicleLabel: 'Tomobil',
    notesLabel: 'Mola7adat l r-rokkab',
    verifyDocsTitle: 'Tawtiq l-wata2iq',
    verifyDocsBtn: 'Sifet l l-idara',
    allMorocco: 'Ga3 l-Maghrib',
    statsUsers: 'Nas li m-sajlin',
    statsDrivers: 'Chafourin',
    statsPassengers: 'Rokkab',
    statsRides: 'Trajets',
    statsBookings: 'Réservations',
    statsCommissions: 'Commissions M3ana',
    approve: 'Qbel',
    reject: 'Rfed',
    suspend: 'Wqqef',
    reactivate: 'Rja3',
    resolve: 'Sali',
    sendBtn: 'Sifet',
    messagePlaceholder: 'Kteb risala khassa...',
    emptyPlatformTitle: 'Ma kayn hta trajet mnchour daba',
    emptyPlatformDesc:
      'M3ana ma katbiyyench chafourin ghalatin wla wehmiyin. Trajets ghadi ybano hna melli ylo7ohom chafourin mwattaqin.',
    testimonialsTitle: 'Chahadat w ara2',
    testimonialsSubtitle:
      'Chno kaytsennaw r-rokkab w t-tolaba men covoiturage b taman automatique f l-Maghrib.',
    testimonialsDisclaimer:
      'Chahadat tawdihiya faqat — ma kayn hta chafour wehmi wla trajet kadeb f l-app.',
    fareGuideTitle: 'Atmina automatiques 3la hisab l-masafa',
    fareGuideSubtitle:
      'Kaythseb taman b tariqa automatique b hisab l-kilométrage w ta3rifa dyal M3ana.',
    fareGuideNote:
      'Cliqui 3la ay triq bach tchouf trajets. Taman niha2i dyal l-blasa.',
    fareColRoute: 'Triq',
    fareColDistance: 'L-masafa',
    fareColToll: 'Taman / km',
    fareColRange: 'L-waqt',
    fareColRecommended: 'Taman / blasa',
    fareColDriverNet: 'Safy chafour (90%)',
    applyRecommendedBtn: 'Taman automatique M3ana',
    autoPriceTitle: 'Taman kaythseb automatiquement',
    autoPriceDesc:
      'Kol trajet 3ando taman/km wahed kayhddou M3ana bach ykoun sharek dyal l-masrof 3adel f l-Maghrib.',
    autoPriceLockedNotice:
      'Taman kaythseb automatiquement b l-masafa w ta3rifa dyal M3ana. Ch-chafour ma yqderch ybedlo.',
    autoPriceEstimateLabel: 'Hisab automatique dyal triq',
    adminPricingTab: 'Ta3rifa (DH/km)',
    adminPricingSaved: 'T-sajlat ta3rifa jdida w t-tabqat 3la ga3 trajets.',
    totalToPayLabel: 'Taman niha2i total',
    becomeDriver: 'Wlli chafour',
    becomeDriverSubtitle:
      'Kmmel l-profil dyalek, aked nmra d t-tilifoun w sifet l-wata2iq bach tbdaw tlo7o trajets f l-Maghrib.',
    createDriverAccountBtn: 'Sajjel k-chafour',
    needsDocuments: 'Khassek wata2iq idafiya',
    publishLockedTitle: 'N-nachr msdoud daba',
    publishLockedDesc:
      'Hta ywafeq l-admin dyal M3ana 3la dossier dyalek 3ad tqder tlo7 trajet.',
    requestExtraDocs: 'Tleb wata2iq khra',
  },
};
