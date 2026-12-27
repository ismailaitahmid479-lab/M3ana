import { AppLanguage } from '../types/m3ana';

export interface TestimonialItem {
  id: string;
  author: Record<AppLanguage, string>;
  roleLabel: Record<AppLanguage, string>;
  routeLabel: Record<AppLanguage, string>;
  tripType: 'intercity' | 'daily';
  rating: number;
  quote: Record<AppLanguage, string>;
}

/**
 * Témoignages illustratifs affichés séparément des trajets réels.
 * Ils ne représentent aucun compte conducteur ni aucune annonce réservable.
 */
export const COMMUNITY_TESTIMONIALS: TestimonialItem[] = [
  {
    id: 'testi_casa_rabat',
    author: { fr: 'Salma', ar: 'سلمى', darija: 'Salma' },
    roleLabel: {
      fr: 'Passagère régulière',
      ar: 'راكبة منتظمة',
      darija: 'Rakkaba dima',
    },
    routeLabel: {
      fr: 'Casablanca ↔ Rabat',
      ar: 'الدار البيضاء ↔ الرباط',
      darija: 'Casa ↔ Rabat',
    },
    tripType: 'intercity',
    rating: 5,
    quote: {
      fr: 'Connaître le prix automatique avant de réserver change tout. Plus besoin de négocier, le trajet est clair et rassurant.',
      ar: 'معرفة السعر التلقائي قبل الحجز تمنح راحة كبيرة. لا حاجة للتفاوض وكل تفاصيل الرحلة واضحة ومطمئنة.',
      darija: 'Taman automatique kayban men l-lowel qbel ma tchdd blasa. Bla moufawadat, kolchi wade7 w mri7.',
    },
  },
  {
    id: 'testi_sale_rabat',
    author: { fr: 'Hamza', ar: 'حمزة', darija: 'Hamza' },
    roleLabel: {
      fr: 'Étudiant',
      ar: 'طالب جامعي',
      darija: 'Talib',
    },
    routeLabel: {
      fr: 'Salé → Université Mohammed V',
      ar: 'سلا ← جامعة محمد الخامس',
      darija: 'Salé → L-Jami3a',
    },
    tripType: 'daily',
    rating: 5,
    quote: {
      fr: 'Le covoiturage quotidien m’aide à partager les frais de transport vers la faculté tout en voyageant avec des personnes de confiance.',
      ar: 'التنقل اليومي المشترك يساعدني على تقاسم مصاريف الطريق نحو الجامعة والسفر رفقة أشخاص موثوقين.',
      darija: 'Covoiturage dyal kol nhar kay3awenni nqsem masrof t-triq l-fac m3a nas dyal t-tiqa.',
    },
  },
  {
    id: 'testi_agadir_marrakech',
    author: { fr: 'Kenza', ar: 'كنزة', darija: 'Kenza' },
    roleLabel: {
      fr: 'Voyageuse week-end',
      ar: 'مسافرة نهاية الأسبوع',
      darija: 'Msafra f l-weekend',
    },
    routeLabel: {
      fr: 'Agadir ↔ Marrakech',
      ar: 'أكادير ↔ مراكش',
      darija: 'Agadir ↔ Marrakech',
    },
    tripType: 'intercity',
    rating: 5,
    quote: {
      fr: 'J’apprécie surtout que chaque conducteur doive soumettre son permis, sa carte grise et son assurance avant de pouvoir publier.',
      ar: 'أُقدّر كثيراً إلزام كل سائق بتقديم رخصة السياقة والبطاقة الرمادية والتأمين قبل نشر أي رحلة.',
      darija: 'Kaye3jebni bzaf belli kol chafour khasso ywattaq l-permis, carte grise w l-assurance qbel ma ylo7 trajet.',
    },
  },
];
