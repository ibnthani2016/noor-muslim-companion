import type { DhikrItem } from "@/types";
import {
  BASE_ADHKAR_HISN_AUDIO_IDS,
  getHisnAudioIdForChapterItem,
} from "./adhkarAudioMap";
import hisnLibraryRaw from "./hisnLibrary.json" with { type: "json" };

type HisnChapterEntry = {
  i: number;
  t: string;
  a: string;
  d: [string, string, number][];
};

const HISN_CHAPTERS = hisnLibraryRaw as HisnChapterEntry[];
const HISN_CHAPTER_MAP = new Map<number, HisnChapterEntry>(
  HISN_CHAPTERS.map((ch) => [ch.i, ch])
);

export const HISN_CHAPTER_TOTAL = HISN_CHAPTERS.length;
export const HISN_LIBRARY_TOTAL = HISN_CHAPTERS.reduce((sum, ch) => sum + ch.d.length, 0);

export type AdhkarCategoryId =
  | "morning"
  | "evening"
  | "after-salah"
  | "sleep"
  | "waking"
  | "masjid"
  | "travel"
  | "anxiety"
  | "istikhara"
  | "eating"
  | "rain"
  | "ruqyah";

export interface AdhkarCategory {
  id: AdhkarCategoryId;
  title: string;
  shortLabel: string;
  arabicTitle: string;
  isHisnDaily?: boolean;
  items: DhikrItem[];
}

const THREE_QULS_AUDIO_REF: { surah: number; ayah: number }[] = [
  { surah: 112, ayah: 1 },
  { surah: 112, ayah: 2 },
  { surah: 112, ayah: 3 },
  { surah: 112, ayah: 4 },
  { surah: 113, ayah: 1 },
  { surah: 113, ayah: 2 },
  { surah: 113, ayah: 3 },
  { surah: 113, ayah: 4 },
  { surah: 113, ayah: 5 },
  { surah: 114, ayah: 1 },
  { surah: 114, ayah: 2 },
  { surah: 114, ayah: 3 },
  { surah: 114, ayah: 4 },
  { surah: 114, ayah: 5 },
  { surah: 114, ayah: 6 },
];

const BASE_ADHKAR_CATEGORIES: AdhkarCategory[] = [
  {
    id: "morning",
    title: "Morning Adhkar (Adhkar as-Sabah)",
    shortLabel: "Morning",
    arabicTitle: "أَذْكَارُ الصَّبَاحِ",
    items: [
      {
        id: "m-1",
        title: "Ayat al-Kursi (The Throne Verse)",
        arabic: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ",
        transliteration: "Allahu la ilaha illa Huwa, Al-Hayyul-Qayyum. La ta'khudhuhu sinatun wa la nawm. Lahu ma fis-samawati wa ma fil-ard. Man dhal-ladhi yashfa'u 'indahu illa bi-idhnih. Ya'lamu ma bayna aydihim wa ma khalfahum, wa la yuhituna bishay'im-min 'ilmihi illa bima sha'a. Wasi'a kursiyyuhus-samawati wal-arda, wa la ya'uduhu hifdhuhuma, wa Huwal-'Aliyyul-'Adhim.",
        translation: "Allah! There is no deity except Him, the Ever-Living, the Sustainer of all existence. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and whatever is on the earth. Who is it that can intercede with Him except by His permission? He knows what is before them and what will be after them, and they encompass not a thing of His knowledge except for what He wills. His Kursi extends over the heavens and the earth, and their preservation tires Him not. And He is the Most High, the Most Great.",
        reference: "Surah Al-Baqarah 2:255 | Hakim (Authentic)",
        benefit: "Whoever recites this when he rises in the morning will be protected from jinn and harm until evening.",
        targetCount: 1,
        quranAudioRef: [{ surah: 2, ayah: 255 }],
      },
      {
        id: "m-2",
        title: "We have reached the morning...",
        arabic: "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
        transliteration: "Asbahna wa asbahal-mulku lillah, wal-hamdu lillah, la ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa Huwa 'ala kulli shay'in Qadir.",
        translation: "We have entered the morning and the dominion belongs to Allah, and all praise is for Allah. None has the right to be worshipped except Allah alone, without partner. To Him belongs the sovereignty and praise, and He has power over all things.",
        reference: "Sahih Muslim (2723)",
        benefit: "Affirms complete reliance upon Allah at the start of the day.",
        targetCount: 1,
      },
      {
        id: "m-3",
        title: "Sayyid al-Istighfar (The Master Supplication for Forgiveness)",
        arabic: "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ",
        transliteration: "Allahumma Anta Rabbi la ilaha illa Anta, khalaqtani wa ana 'abduka, wa ana 'ala 'ahdika wa wa'dika mastata'tu, a'udhu bika min sharri ma sana'tu, abu'u laka bini'matika 'alayya, wa abu'u bidhanbi faghfir li fa-innahu la yaghfirudh-dhunuba illa Anta.",
        translation: "O Allah, You are my Lord, none has the right to be worshipped except You. You created me and I am Your slave. I abide by Your covenant and promise as best I can. I seek refuge in You from the evil of what I have done. I acknowledge before You Your blessing upon me, and I confess to You my sin, so forgive me, for none forgives sins except You.",
        reference: "Sahih al-Bukhari (6306)",
        benefit: "Whoever recites this with firm faith in the morning and dies before evening will be among the people of Paradise.",
        targetCount: 1,
      },
      {
        id: "m-4",
        title: "Protection with Allah's Name",
        arabic: "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ",
        transliteration: "Bismillahil-ladhi la yadurru ma'as-mihi shay'un fil-ardi wa la fis-sama'i wa Huwas-Sami'ul-'Alim.",
        translation: "In the Name of Allah, with Whose Name nothing upon earth or in the heavens can cause harm, and He is the All-Hearing, the All-Knowing.",
        reference: "Abu Dawud (5088), At-Tirmidhi (3388)",
        benefit: "Whoever recites this three times in the morning will not be harmed by anything until evening.",
        targetCount: 3,
      },
      {
        id: "m-5",
        title: "Pleasure with Allah, Islam, and Muhammad",
        arabic: "رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا",
        transliteration: "Raditu billahi Rabba, wa bil-Islami dina, wa bi-Muhammadin sallallahu 'alayhi wa sallama Nabiyya.",
        translation: "I am pleased with Allah as my Lord, with Islam as my religion, and with Muhammad (peace and blessings be upon him) as my Prophet.",
        reference: "Ahmad (4/337), At-Tirmidhi (3389)",
        benefit: "Allah has promised that whoever says this three times in the morning and evening, He will surely please him on the Day of Resurrection.",
        targetCount: 3,
      },
      {
        id: "m-6",
        title: "Subhanallah wa bihamdihi (100 times)",
        arabic: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
        transliteration: "Subhanallahi wa bihamdih.",
        translation: "Glory be to Allah and all praise is due to Him.",
        reference: "Sahih Muslim (2692)",
        benefit: "Whoever says this 100 times in the morning and evening, their sins will be erased even if they are like the foam of the sea.",
        targetCount: 100,
      },
    ],
  },
  {
    id: "evening",
    title: "Evening Adhkar (Adhkar al-Masaa)",
    shortLabel: "Evening",
    arabicTitle: "أَذْكَارُ المَسَاءِ",
    items: [
      {
        id: "e-1",
        title: "We have reached the evening...",
        arabic: "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
        transliteration: "Amsayna wa amsal-mulku lillah, wal-hamdu lillah, la ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa Huwa 'ala kulli shay'in Qadir.",
        translation: "We have entered the evening and the dominion belongs to Allah, and all praise is for Allah. None has the right to be worshipped except Allah alone, without partner. To Him belongs the sovereignty and praise, and He has power over all things.",
        reference: "Sahih Muslim (2723)",
        benefit: "Proclaims submission to Allah as day turns to night.",
        targetCount: 1,
      },
      {
        id: "e-2",
        title: "Ayat al-Kursi",
        arabic: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ",
        transliteration: "Allahu la ilaha illa Huwa, Al-Hayyul-Qayyum. La ta'khudhuhu sinatun wa la nawm...",
        translation: "Allah! There is no deity except Him, the Ever-Living, the Sustainer of all existence. Neither drowsiness overtakes Him nor sleep...",
        reference: "Surah Al-Baqarah 2:255",
        benefit: "Protection from harm and evil spirits through the night until morning.",
        targetCount: 1,
        quranAudioRef: [{ surah: 2, ayah: 255 }],
      },
      {
        id: "e-3",
        title: "Seeking refuge in the Perfect Words of Allah",
        arabic: "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ",
        transliteration: "A'udhu bikalimatil-lahit-tammati min sharri ma khalaq.",
        translation: "I seek refuge in the perfect words of Allah from the evil of what He has created.",
        reference: "Sahih Muslim (2709)",
        benefit: "Whoever recites this three times in the evening will be protected from venomous bites and harm that night.",
        targetCount: 3,
      },
      {
        id: "e-4",
        title: "Sayyid al-Istighfar",
        arabic: "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ",
        transliteration: "Allahumma Anta Rabbi la ilaha illa Anta, khalaqtani wa ana 'abduka...",
        translation: "O Allah, You are my Lord, none has the right to be worshipped except You...",
        reference: "Sahih al-Bukhari (6306)",
        benefit: "Whoever recites this with firm faith in the evening and dies before morning will enter Paradise.",
        targetCount: 1,
      },
    ],
  },
  {
    id: "after-salah",
    title: "After Prayer Adhkar (Ba'd as-Salah)",
    shortLabel: "After Salah",
    arabicTitle: "أَذْكَارُ بَعْدَ الصَّلَاةِ",
    items: [
      {
        id: "s-1",
        title: "Astaghfirullah (3 times)",
        arabic: "أَسْتَغْفِرُ اللَّهَ، أَسْتَغْفِرُ اللَّهَ، أَسْتَغْفِرُ اللَّهَ",
        transliteration: "Astaghfirullah, Astaghfirullah, Astaghfirullah.",
        translation: "I ask Allah for forgiveness (three times).",
        reference: "Sahih Muslim (591)",
        benefit: "Recited immediately upon completing the obligatory prayer.",
        targetCount: 3,
      },
      {
        id: "s-2",
        title: "Allahumma Antas-Salam",
        arabic: "اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ",
        transliteration: "Allahumma Antas-Salamu wa minkas-salam, tabarakta ya Dhal-Jalali wal-Ikram.",
        translation: "O Allah, You are Peace and from You comes peace. Blessed are You, O Owner of majesty and honor.",
        reference: "Sahih Muslim (591)",
        benefit: "Sunnah praise after concluding prayer.",
        targetCount: 1,
      },
      {
        id: "s-3",
        title: "Subhanallah (33 times)",
        arabic: "سُبْحَانَ اللَّهِ",
        transliteration: "Subhanallah.",
        translation: "Glory be to Allah.",
        reference: "Sahih Muslim (597)",
        benefit: "Part of the 33-33-33 Tasbih after prayer that wipes out sins.",
        targetCount: 33,
      },
      {
        id: "s-4",
        title: "Alhamdulillah (33 times)",
        arabic: "الْحَمْدُ لِلَّهِ",
        transliteration: "Alhamdulillah.",
        translation: "All praise is for Allah.",
        reference: "Sahih Muslim (597)",
        benefit: "Exalts gratitude to Allah after prayer.",
        targetCount: 33,
      },
      {
        id: "s-5",
        title: "Allahu Akbar (34 times / 33 times)",
        arabic: "اللَّهُ أَكْبَرُ",
        transliteration: "Allahu Akbar.",
        translation: "Allah is the Greatest.",
        reference: "Sahih Muslim (597)",
        benefit: "Complete the remembrance after prayer.",
        targetCount: 34,
      },
    ],
  },
  {
    id: "sleep",
    title: "Before Sleep Adhkar (Adhkar an-Nawm)",
    shortLabel: "Before Sleep",
    arabicTitle: "أَذْكَارُ النَّوْمِ",
    items: [
      {
        id: "n-1",
        title: "In Your Name O Allah, I die and I live",
        arabic: "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا",
        transliteration: "Bismika Allahumma amutu wa ahya.",
        translation: "In Your Name, O Allah, I die (sleep) and I live (wake).",
        reference: "Sahih al-Bukhari (6324)",
        benefit: "Entrusts the soul to Allah before entering sleep, the minor death.",
        targetCount: 1,
      },
      {
        id: "n-2",
        title: "Three Quls Blown into Palms",
        arabic: "قُلْ هُوَ اللَّهُ أَحَدٌ ۝ قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ قُلْ أَعُوذُ بِرَبِّ النَّاسِ",
        transliteration: "Qul Huwallahu Ahad... Qul A'udhu bi-Rabbil-Falaq... Qul A'udhu bi-Rabbin-Nas...",
        translation: "Cup the palms together, blow gently into them, recite Surah Al-Ikhlas, Al-Falaq, and An-Nas, then wipe over the head, face, and body.",
        reference: "Sahih al-Bukhari (5017)",
        benefit: "Prophetic nightly Sunnah for complete physical and spiritual protection while sleeping.",
        targetCount: 3,
        quranAudioRef: THREE_QULS_AUDIO_REF,
      },
      {
        id: "n-3",
        title: "Tasbih of Fatimah Before Sleep (Subhanallah 33, Alhamdulillah 33, Allahu Akbar 34)",
        arabic: "سُبْحَانَ اللَّهِ (٣٣) ۝ الْحَمْدُ لِلَّهِ (٣٣) ۝ اللَّهُ أَكْبَرُ (٣٤)",
        transliteration: "Subhanallah (33), Alhamdulillah (33), Allahu Akbar (34).",
        translation: "Glory be to Allah (33), Praise be to Allah (33), Allah is the Greatest (34).",
        reference: "Sahih al-Bukhari (5361)",
        benefit: "Taught by the Prophet ﷺ to Fatimah & Ali as better than having a servant, granting strength and barakah.",
        targetCount: 34,
      },
      {
        id: "n-4",
        title: "Surrendering the Soul to Allah",
        arabic: "اللَّهُمَّ أَسْلَمْتُ نَفْسِي إِلَيْكَ، وَفَوَّضْتُ أَمْرِي إِلَيْكَ، وَوَجَّهْتُ وَجْهِي إِلَيْكَ، وَأَلْجَأْتُ ظَهْرِي إِلَيْكَ، رَغْبَةً وَرَهْبَةً إِلَيْكَ، لَا مَلْجَأَ وَلَا مَنْجَا مِنْكَ إِلَّا إِلَيْكَ، آمَنْتُ بِكِتَابِكَ الَّذِي أَنْزَلْتَ، وَبِنَبِيِّكَ الَّذِي أَرْسَلْتَ",
        transliteration: "Allahumma aslamtu nafsi ilayk, wa fawwadtu amri ilayk, wa wajjahtu wajhi ilayk, wa alja'tu dhahri ilayk, raghbatan wa rahbatan ilayk, la malja'a wa la manja minka illa ilayk, amantu bikitabikal-ladhi anzalt, wa binabiyyikal-ladhi arsalt.",
        translation: "O Allah, I submit my soul unto You, and I entrust my affair unto You, and I turn my face towards You, and I totally rely on You, in hope and fear of You. There is no refuge or safe haven from You except with You. I believe in Your Book which You have revealed and in Your Prophet whom You have sent.",
        reference: "Sahih al-Bukhari (6311)",
        benefit: "If you die that night after reciting this as your final words, you die upon the natural Islamic Fitrah.",
        targetCount: 1,
      },
    ],
  },
  // --- 8 Hisn al-Muslim Daily Situation Categories ---
  {
    id: "waking",
    title: "Waking Up (Adhkar al-Istiqadh)",
    shortLabel: "Waking Up",
    arabicTitle: "الاستيقاظ",
    isHisnDaily: true,
    items: [
      {
        id: "w-1",
        title: "Praise upon Waking from Sleep",
        arabic: "الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ",
        transliteration: "Al-hamdu lillahil-ladhi ahyana ba'da ma amatana wa ilayhin-nushur.",
        translation: "All praise is for Allah who gave us life after having taken it from us and unto Him is the resurrection.",
        reference: "Sahih al-Bukhari (6312)",
        benefit: "Begins every waking moment with gratitude for a new day of life.",
        targetCount: 1,
      },
      {
        id: "w-2",
        title: "Gratitude for Health & Soul Returned",
        arabic: "الْحَمْدُ لِلَّهِ الَّذِي عَافَانِي فِي جَسَدِي، وَرَدَّ عَلَيَّ رُوحِي، وَأَذِنَ لِي بِذِكْرِهِ",
        transliteration: "Al-hamdu lillahil-ladhi 'afani fi jasadi, wa radda 'alayya ruhi, wa adhina li bidhikrih.",
        translation: "All praise is for Allah who restored to me my health, returned my soul, and permitted me to remember Him.",
        reference: "At-Tirmidhi (3401)",
        benefit: "Acknowledges physical wellbeing and the privilege of remembering Allah.",
        targetCount: 1,
      },
    ],
  },
  {
    id: "masjid",
    title: "Masjid Duas (Entering & Leaving)",
    shortLabel: "Masjid",
    arabicTitle: "المسجد",
    isHisnDaily: true,
    items: [
      {
        id: "mj-1",
        title: "Upon Entering the Masjid (Right Foot First)",
        arabic: "بِسْمِ اللَّهِ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى رَسُولِ اللَّهِ، اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ",
        transliteration: "Bismillah, was-salatu was-salamu 'ala Rasulillah. Allahummaf-tah li abwaba rahmatik.",
        translation: "In the Name of Allah, and prayers and peace be upon the Messenger of Allah. O Allah, open for me the gates of Your mercy.",
        reference: "Sahih Muslim (713), Ibn Majah (771)",
        benefit: "Sunnah supplication asking for Allah's mercy upon entering His house.",
        targetCount: 1,
      },
      {
        id: "mj-2",
        title: "Upon Leaving the Masjid (Left Foot First)",
        arabic: "بِسْمِ اللَّهِ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى رَسُولِ اللَّهِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ",
        transliteration: "Bismillah, was-salatu was-salamu 'ala Rasulillah. Allahumma inni as'aluka min fadlik.",
        translation: "In the Name of Allah, and prayers and peace be upon the Messenger of Allah. O Allah, I ask You from Your bounty.",
        reference: "Sahih Muslim (713)",
        benefit: "Seeks lawful provision and blessing as you return to daily life.",
        targetCount: 1,
      },
    ],
  },
  {
    id: "travel",
    title: "Travel & Commute (Dua as-Safar)",
    shortLabel: "Travel",
    arabicTitle: "السفر",
    isHisnDaily: true,
    items: [
      {
        id: "tr-1",
        title: "Boarding a Vehicle / Starting a Journey",
        arabic: "سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَٰذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ ۝ وَإِنَّا إِلَىٰ رَبِّنَا لَمُنقَلِبُونَ",
        transliteration: "Subhanal-ladhi sakhkhara lana hadha wa ma kunna lahu muqrinin, wa inna ila Rabbina lamunqalibun.",
        translation: "Glory to Him who has brought this vehicle under our control, though we were unable to control it ourselves. Indeed, to our Lord we will surely return.",
        reference: "Surah Az-Zukhruf 43:13-14 | Sahih Muslim (1342)",
        benefit: "Recited by the Prophet ﷺ whenever mounting or starting travel.",
        targetCount: 1,
        quranAudioRef: [
          { surah: 43, ayah: 13 },
          { surah: 43, ayah: 14 },
        ],
      },
      {
        id: "tr-2",
        title: "Asking Ease & Protection in Travel",
        arabic: "اللَّهُمَّ إِنَّا نَسْأَلُكَ فِي سَفَرِنَا هَذَا الْبِرَّ وَالتَّقْوَى، وَمِنَ الْعَمَلِ مَا تَرْضَى، اللَّهُمَّ هَوِّنْ عَلَيْنَا سَفَرَنَا هَذَا وَاطْوِ عَنَّا بُعْدَهُ",
        transliteration: "Allahumma inna nas'aluka fi safarina hadhal-birra wat-taqwa, wa minal-'amali ma tarda. Allahumma hawwin 'alayna safarana hadha watwi 'anna bu'dah.",
        translation: "O Allah, we ask You on this journey for righteousness, piety, and deeds pleasing to You. O Allah, make this journey easy for us and shorten its distance for us.",
        reference: "Sahih Muslim (1342)",
        benefit: "Places your journey, family, and belongings in Allah's safekeeping.",
        targetCount: 1,
      },
    ],
  },
  {
    id: "anxiety",
    title: "Anxiety, Grief & Distress",
    shortLabel: "Anxiety",
    arabicTitle: "الهم والكرب",
    isHisnDaily: true,
    items: [
      {
        id: "ax-1",
        title: "Supplication of Prophet Yunus in Distress",
        arabic: "لَا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ",
        transliteration: "La ilaha illa Anta, Subhanaka inni kuntu minadh-dhalimin.",
        translation: "There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.",
        reference: "Surah Al-Anbiya 21:87 | At-Tirmidhi (3505)",
        benefit: "No Muslim supplicates with these words for any matter except that Allah responds to him.",
        targetCount: 3,
      },
      {
        id: "ax-2",
        title: "Seeking Relief from Worry & Sorrow",
        arabic: "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ",
        transliteration: "Allahumma inni a'udhu bika minal-hammi wal-hazan, wal-'ajzi wal-kasal, wal-bukhli wal-jubn, wa dala'id-dayni wa ghalabatir-rijal.",
        translation: "O Allah, I seek refuge in You from anxiety and sorrow, weakness and laziness, miserliness and cowardice, the burden of debts and from being overpowered by men.",
        reference: "Sahih al-Bukhari (6369)",
        benefit: "Comprehensive prophetic refuge against emotional weight and financial pressure.",
        targetCount: 1,
      },
      {
        id: "ax-3",
        title: "Calling upon the Ever-Living Sustainer",
        arabic: "يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ",
        transliteration: "Ya Hayyu ya Qayyumu birahmatika astaghith, aslih li sha'ni kullahu wa la takilni ila nafsi tarfata 'ayn.",
        translation: "O Ever-Living, O Sustainer, in Your mercy I seek relief. Set right all of my affairs and do not leave me to myself even for the blink of an eye.",
        reference: "An-Nasa'i, Al-Hakim (Authentic)",
        benefit: "Anchors the heart in total reliance on Allah during moments of overwhelm.",
        targetCount: 1,
      },
    ],
  },
  {
    id: "istikhara",
    title: "Istikhara (Seeking Guidance)",
    shortLabel: "Istikhara",
    arabicTitle: "الاستخارة",
    isHisnDaily: true,
    items: [
      {
        id: "is-1",
        title: "Dua al-Istikhara (After 2 Voluntary Rak'ahs)",
        arabic: "اللَّهُمَّ إِنِّي أَسْتَخِيرُكَ بِعِلْمِكَ، وَأَسْتَقْدِرُكَ بِقُدْرَتِكَ، وَأَسْأَلُكَ مِنْ فَضْلِكَ الْعَظِيمِ، فَإِنَّكَ تَقْدِرُ وَلَا أَقْدِرُ، وَتَعْلَمُ وَلَا أَعْلَمُ، وَأَنْتَ عَلَّامُ الْغُيُوبِ",
        transliteration: "Allahumma inni astakhiruka bi'ilmika, wa astaqdiruka biqudratika, wa as'aluka min fadlikal-'adhim, fa-innaka taqdiru wa la aqdir, wa ta'lamu wa la a'lam, wa Anta 'Allamul-ghuyub.",
        translation: "O Allah, I seek Your counsel by Your knowledge and by Your power I seek strength, and I ask You from Your immense favor. For surely You are able while I am not, and You know while I do not, and You are the Knower of the unseen.",
        reference: "Sahih al-Bukhari (1162)",
        benefit: "Opening half of the prophetic guidance prayer before making any major life decision.",
        targetCount: 1,
      },
      {
        id: "is-2",
        title: "Dua al-Istikhara (Decree & Contentment)",
        arabic: "اللَّهُمَّ إِنْ كُنْتَ تَعْلَمُ أَنَّ هَذَا الْأَمْرَ خَيْرٌ لِي فِي دِينِي وَمَعَاشِي وَعَاقِبَةِ أَمْرِي فَاقْدُرْهُ لِي وَيَسِّرْهُ لِي ثُمَّ بَارِكْ لِي فِيهِ، وَإِنْ كُنْتَ تَعْلَمُ أَنَّ هَذَا الْأَمْرَ شَرٌّ لِي فِي دِينِي وَمَعَاشِي وَعَاقِبَةِ أَمْرِي فَاصْرِفْهُ عَنِّي وَاصْرِفْنِي عَنْهُ وَاقْدُرْ لِي الْخَيْرَ حَيْثُ كَانَ ثُمَّ أَرْضِنِي بِهِ",
        transliteration: "Allahumma in kunta ta'lamu anna hadhal-amra khayrun li fi dini wa ma'ashi wa 'aqibati amri faqdurhu li wa yassirhu li thumma barik li fih; wa in kunta ta'lamu anna hadhal-amra sharrun li fi dini wa ma'ashi wa 'aqibati amri fasrifhu 'anni wasrifni 'anhu waqdur liyal-khayra haythu kana thumma ardini bih.",
        translation: "O Allah, if You know that this matter (mention your need) is good for me in my religion, my livelihood, and the outcome of my affairs, then decree it for me, make it easy for me, and bless me in it. And if You know it is harmful for me, then turn it away from me and turn me away from it, and decree for me what is good wherever it may be, and make me pleased with it.",
        reference: "Sahih al-Bukhari (1162)",
        benefit: "Entrusts the outcome to Allah's wisdom and asks for inner peace with what He chooses.",
        targetCount: 1,
      },
    ],
  },
  {
    id: "eating",
    title: "Before & After Eating",
    shortLabel: "Eating",
    arabicTitle: "الطعام",
    isHisnDaily: true,
    items: [
      {
        id: "et-1",
        title: "Before Eating (or if Forgotten Mid-Meal)",
        arabic: "بِسْمِ اللَّهِ ۝ بِسْمِ اللَّهِ فِي أَوَّلِهِ وَآخِرِهِ",
        transliteration: "Bismillah. (If forgotten at the start: Bismillahi fi awwalihi wa akhirih.)",
        translation: "In the Name of Allah. (If forgotten at the start: In the Name of Allah at its beginning and its end.)",
        reference: "Abu Dawud (3767), At-Tirmidhi (1858)",
        benefit: "Brings barakah (blessing) to the meal and keeps Shaytan from sharing in it.",
        targetCount: 1,
      },
      {
        id: "et-2",
        title: "Praise After Finishing a Meal",
        arabic: "الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ",
        transliteration: "Al-hamdu lillahil-ladhi at'amani hadha wa razaqanihi min ghayri hawlin minni wa la quwwah.",
        translation: "All praise is for Allah who fed me this and provided it for me without any might or power from myself.",
        reference: "Abu Dawud (4023), At-Tirmidhi (3458)",
        benefit: "Whoever says this after eating has their past minor sins forgiven.",
        targetCount: 1,
      },
    ],
  },
  {
    id: "rain",
    title: "Rain & Wind Duas",
    shortLabel: "Rain",
    arabicTitle: "المطر",
    isHisnDaily: true,
    items: [
      {
        id: "rn-1",
        title: "When Rain Begins to Fall",
        arabic: "اللَّهُمَّ صَيِّبًا نَافِعًا",
        transliteration: "Allahumma sayyiban nafi'a.",
        translation: "O Allah, make it a beneficial and plentiful rain.",
        reference: "Sahih al-Bukhari (1032)",
        benefit: "Supplications made while rain is falling are among the times when Dua is answered.",
        targetCount: 1,
      },
      {
        id: "rn-2",
        title: "After Rain Has Fallen",
        arabic: "مُطِرْنَا بِفَضْلِ اللَّهِ وَرَحْمَتِهِ",
        transliteration: "Mutirna bifadlillahi wa rahmatih.",
        translation: "We have been given rain by the grace and mercy of Allah.",
        reference: "Sahih al-Bukhari (846), Sahih Muslim (71)",
        benefit: "Attributes every drop of provision directly to Allah's mercy.",
        targetCount: 1,
      },
    ],
  },
  {
    id: "ruqyah",
    title: "Prophetic Ruqyah (Healing & Shielding)",
    shortLabel: "Ruqyah",
    arabicTitle: "الرقية",
    isHisnDaily: true,
    items: [
      {
        id: "rq-1",
        title: "Surah Al-Fatihah (The Opening Cure)",
        arabic: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ۝ الرَّحْمَٰنِ الرَّحِيمِ ۝ مَالِكِ يَوْمِ الدِّينِ ۝ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ۝ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ۝ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ",
        transliteration: "Bismillahir-Rahmanir-Rahim. Al-hamdu lillahi Rabbil-'alamin...",
        translation: "In the name of Allah, the Entirely Merciful, the Especially Merciful. All praise is due to Allah, Lord of the worlds...",
        reference: "Surah Al-Fatihah 1:1-7 | Sahih al-Bukhari (2276)",
        benefit: "Confirmed by the Prophet ﷺ as the greatest Surah and a prophetic Ruqyah for healing.",
        targetCount: 1,
        quranAudioRef: [
          { surah: 1, ayah: 1 },
          { surah: 1, ayah: 2 },
          { surah: 1, ayah: 3 },
          { surah: 1, ayah: 4 },
          { surah: 1, ayah: 5 },
          { surah: 1, ayah: 6 },
          { surah: 1, ayah: 7 },
        ],
      },
      {
        id: "rq-2",
        title: "Prophetic Healing Supplication",
        arabic: "أَذْهِبِ الْبَأْسَ رَبَّ النَّاسِ، وَاشْفِ أَنْتَ الشَّافِي، لَا شِفَاءَ إِلَّا شِفَاؤُكَ، شِفَاءً لَا يُغَادِرُ سَقَمًا",
        transliteration: "Adh-hibil-ba'sa Rabban-nas, washfi Antash-Shafi, la shifa'a illa shifa'uk, shifa'an la yughadiru saqama.",
        translation: "Remove the harm, O Lord of mankind, and heal, for You are the Healer. There is no healing except Your healing, a healing that leaves behind no illness.",
        reference: "Sahih al-Bukhari (5675), Sahih Muslim (2191)",
        benefit: "Recited by the Prophet ﷺ while wiping gently over an area of pain or visiting the sick.",
        targetCount: 3,
      },
      {
        id: "rq-3",
        title: "Final Two Verses of Surah Al-Baqarah",
        arabic: "آمَنَ الرَّسُولُ بِمَا أُنزِلَ إِلَيْهِ مِن رَّبِّهِ وَالْمُؤْمِنُونَ ۚ كُلٌّ آمَنَ بِاللَّهِ وَمَلَائِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ لَا نُفَرِّقُ بَيْنَ أَحَدٍ مِّن رُّسُلِهِ ۚ وَقَالُوا سَمِعْنَا وَأَطَعْنَا ۖ غُفْرَانَكَ رَبَّنَا وَإِلَيْكَ الْمَصِيرُ",
        transliteration: "Amanar-Rasulu bima unzila ilayhi min Rabbihi wal-mu'minun... Rabbana la tu'akhidhna in nasina aw akhta'na...",
        translation: "The Messenger has believed in what was revealed to him from his Lord, and so have the believers... Our Lord, do not impose blame upon us if we have forgotten or erred...",
        reference: "Surah Al-Baqarah 2:285-286 | Sahih al-Bukhari (5009)",
        benefit: "Whoever recites the last two verses of Surah Al-Baqarah at night, they will suffice him for protection.",
        targetCount: 1,
        quranAudioRef: [
          { surah: 2, ayah: 285 },
          { surah: 2, ayah: 286 },
        ],
      },
    ],
  },
];

interface HisnRefSpec {
  ch: number;
  idx: number;
  title: string;
  quranAudioRef?: { surah: number; ayah: number }[];
}

function cleanHisnArabic(raw: string): string {
  return raw
    .replace(/\s+/g, " ")
    .replace(/^\(\(+/, "")
    .replace(/\)\)+$/, "")
    .replace(/\(\(/g, "")
    .replace(/\)\)/g, "")
    .trim();
}

function cleanHisnEnglish(raw: string): string {
  let text = raw.replace(/\s+/g, " ").trim();
  if (text.startsWith("(") && text.endsWith(")")) {
    let depth = 0;
    let wrapsEntire = true;
    for (let i = 0; i < text.length; i++) {
      if (text[i] === "(") depth++;
      else if (text[i] === ")") depth--;
      if (depth === 0 && i < text.length - 1) {
        wrapsEntire = false;
        break;
      }
    }
    if (wrapsEntire) text = text.slice(1, -1).trim();
  }
  return text;
}

const AYAT_KURSI_AUDIO_REF: { surah: number; ayah: number }[] = [{ surah: 2, ayah: 255 }];
const BAQARAH_END_AUDIO_REF: { surah: number; ayah: number }[] = [
  { surah: 2, ayah: 285 },
  { surah: 2, ayah: 286 },
];

const THREE_QULS_TRANSLIT =
  "Bismillahir-Rahmanir-Rahim. Qul Huwallahu Ahad, Allahus-Samad, lam yalid wa lam yulad, wa lam yakun lahu kufuwan ahad. Bismillahir-Rahmanir-Rahim. Qul a'udhu bi-Rabbil-falaq, min sharri ma khalaq, wa min sharri ghasiqin idha waqab, wa min sharrin-naffathati fil-'uqad, wa min sharri hasidin idha hasad. Bismillahir-Rahmanir-Rahim. Qul a'udhu bi-Rabbin-nas, Malikin-nas, Ilahin-nas, min sharril-waswasil-khannas, alladhi yuwaswisu fi sudurin-nas, minal-jinnati wan-nas.";

const AYAT_KURSI_TRANSLIT =
  "Allahu la ilaha illa Huwa, Al-Hayyul-Qayyum. La ta'khudhuhu sinatun wa la nawm. Lahu ma fis-samawati wa ma fil-ard. Man dhal-ladhi yashfa'u 'indahu illa bi-idhnih. Ya'lamu ma bayna aydihim wa ma khalfahum, wa la yuhituna bishay'im-min 'ilmihi illa bima sha'a. Wasi'a kursiyyuhus-samawati wal-arda, wa la ya'uduhu hifdhuhuma, wa Huwal-'Aliyyul-'Adhim.";

const BAQARAH_END_TRANSLIT =
  "Amanar-Rasulu bima unzila ilayhi min Rabbihi wal-mu'minun, kullun amana billahi wa mala'ikatihi wa kutubihi wa rusulihi la nufarriqu bayna ahadim-min rusulih, wa qalu sami'na wa ata'na ghufranaka Rabbana wa ilaykal-masir. La yukallifullahu nafsan illa wus'aha, laha ma kasabat wa 'alayha maktasabat. Rabbana la tu'akhidhna in nasina aw akhta'na. Rabbana wa la tahmil 'alayna isran kama hamaltahu 'alal-ladhina min qablina. Rabbana wa la tuhammilna ma la taqata lana bih. Wa'fu 'anna, waghfir lana, warhamna. Anta Mawlana fansurna 'alal-qawmil-kafirin.";

const HISN_TRANSLITERATIONS: Record<string, string> = {
  "27:1": THREE_QULS_TRANSLIT,
  "27:3":
    "Allahumma bika asbahna, wa bika amsayna, wa bika nahya, wa bika namutu wa ilaykan-nushur. (Evening: Allahumma bika amsayna, wa bika asbahna, wa bika nahya, wa bika namutu wa ilaykal-masir.)",
  "27:5":
    "Allahumma inni asbahtu ush-hiduka wa ush-hidu hamalata 'arshika wa mala'ikataka wa jami'a khalqika annaka Antallahu la ilaha illa Anta wahdaka la sharika laka, wa anna Muhammadan 'abduka wa Rasuluk. (Evening: say 'amsaytu' instead of 'asbahtu'.)",
  "27:6":
    "Allahumma ma asbaha bi min ni'matin aw bi-ahadin min khalqika faminka wahdaka la sharika laka, falakal-hamdu wa lakash-shukr. (Evening: say 'amsa' instead of 'asbaha'.)",
  "27:7":
    "Allahumma 'afini fi badani, Allahumma 'afini fi sam'i, Allahumma 'afini fi basari, la ilaha illa Anta. Allahumma inni a'udhu bika minal-kufri wal-faqri, wa a'udhu bika min 'adhabil-qabri, la ilaha illa Anta.",
  "27:8":
    "Hasbiyallahu la ilaha illa Huwa, 'alayhi tawakkaltu wa Huwa Rabbul-'arshil-'adhim.",
  "27:9":
    "Allahumma inni as'alukal-'afwa wal-'afiyata fid-dunya wal-akhirah. Allahumma inni as'alukal-'afwa wal-'afiyata fi dini wa dunyaya wa ahli wa mali. Allahummastur 'awrati wa amin raw'ati. Allahummah-fadhni min bayni yadayya wa min khalfi wa 'an yamini wa 'an shimali wa min fawqi, wa a'udhu bi'adhamatika an ughtala min tahti.",
  "27:10":
    "Allahumma 'Alimal-ghaybi wash-shahadati Fatiras-samawati wal-ard, Rabba kulli shay'in wa malikahu, ash-hadu an la ilaha illa Anta, a'udhu bika min sharri nafsi wa min sharrish-shaytani wa sharakihi (wa shirkihi), wa an aqtarifa 'ala nafsi su'an aw ajurrahu ila Muslim.",
  "27:11":
    "Bismillahil-ladhi la yadurru ma'as-mihi shay'un fil-ardi wa la fis-sama'i wa Huwas-Sami'ul-'Alim.",
  "27:12":
    "Raditu billahi Rabba, wa bil-Islami dina, wa bi-Muhammadin (sallallahu 'alayhi wa sallam) Nabiyya.",
  "27:13":
    "Ya Hayyu Ya Qayyum birahmatika astaghith, aslih li sha'ni kullahu wa la takilni ila nafsi tarfata 'ayn.",
  "27:14":
    "Asbahna wa asbahal-mulku lillahi Rabbil-'alamin. Allahumma inni as'aluka khayra hadhal-yawm: fathahu wa nasrahu wa nurahu wa barakatahu wa hudahu, wa a'udhu bika min sharri ma fihi wa sharri ma ba'dah. (Evening: Amsayna wa amsal-mulku lillahi Rabbil-'alamin. Allahumma inni as'aluka khayra hadhihil-laylah: fathaha wa nasraha wa nuraha wa barakataha wa hudaha, wa a'udhu bika min sharri ma fiha wa sharri ma ba'daha.)",
  "27:15":
    "Asbahna 'ala fitratil-Islam, wa 'ala kalimatil-ikhlas, wa 'ala dini nabiyyina Muhammadin (sallallahu 'alayhi wa sallam), wa 'ala millati abina Ibrahima hanifan musliman wa ma kana minal-mushrikin. (Evening: say 'amsayna' instead of 'asbahna'.)",
  "27:16": "Subhanallahi wa bihamdih.",
  "27:17":
    "La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa Huwa 'ala kulli shay'in Qadir.",
  "27:18":
    "La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa Huwa 'ala kulli shay'in Qadir.",
  "27:19":
    "Subhanallahi wa bihamdihi: 'adada khalqihi, wa rida nafsihi, wa zinata 'arshihi, wa midada kalimatih.",
  "27:20":
    "Allahumma inni as'aluka 'ilman nafi'a, wa rizqan tayyiba, wa 'amalan mutaqabbala.",
  "27:21": "Astaghfirullaha wa atubu ilayh.",
  "27:23": "Allahumma salli wa sallim 'ala nabiyyina Muhammad.",
  "25:1":
    "La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa Huwa 'ala kulli shay'in Qadir. Allahumma la mani'a lima a'tayta, wa la mu'tiya lima mana'ta, wa la yanfa'u dhal-jaddi minkal-jadd.",
  "25:2":
    "La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa Huwa 'ala kulli shay'in Qadir. La hawla wa la quwwata illa billah, la ilaha illallahu wa la na'budu illa iyyahu, lahun-ni'matu wa lahul-fadlu wa lahuth-thana'ul-hasan. La ilaha illallahu mukhlisina lahud-dina wa law karihal-kafirun.",
  "25:4": THREE_QULS_TRANSLIT,
  "25:5": AYAT_KURSI_TRANSLIT,
  "25:6":
    "La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu, yuhyi wa yumitu wa Huwa 'ala kulli shay'in Qadir.",
  "25:7":
    "Allahumma inni as'aluka 'ilman nafi'a, wa rizqan tayyiba, wa 'amalan mutaqabbala.",
  "28:1": AYAT_KURSI_TRANSLIT,
  "28:2": BAQARAH_END_TRANSLIT,
  "28:3":
    "Bismika Rabbi wada'tu janbi, wa bika arfa'uhu, fa-in amsakta nafsi farhamha, wa in arsaltaha fahfadhha bima tahfadhu bihi 'ibadakas-salihin.",
  "28:4":
    "Allahumma innaka khalaqta nafsi wa Anta tawaffaha, laka mamatuha wa mahyaha, in ahyaytaha fahfadhha, wa in amattaha faghfir laha. Allahumma inni as'alukal-'afiyah.",
  "28:5": "Allahumma qini 'adhabaka yawma tab'athu 'ibadak.",
  "28:8":
    "Allahumma Rabbas-samawatis-sab'i wa Rabbal-ardi wa Rabbal-'arshil-'adhim, Rabbana wa Rabba kulli shay', Faliqal-habbi wan-nawa, wa Munzilat-Tawrati wal-Injili wal-Furqan, a'udhu bika min sharri kulli shay'in Anta akhidhun binasiyatih. Allahumma Antal-Awwalu falaysa qablaka shay', wa Antal-Akhiru falaysa ba'daka shay', wa Antadh-Dhahiru falaysa fawqaka shay', wa Antal-Batinu falaysa dunaka shay'. Iqdi 'annad-dayna wa aghnina minal-faqr.",
  "28:9":
    "Al-hamdu lillahil-ladhi at'amana wa saqana, wa kafana, wa awana, fakam mimman la kafiya lahu wa la mu'wiya.",
  "28:10":
    "Allahumma 'Alimal-ghaybi wash-shahadati Fatiras-samawati wal-ard, Rabba kulli shay'in wa malikahu, ash-hadu an la ilaha illa Anta, a'udhu bika min sharri nafsi wa min sharrish-shaytani wa shirkihi, wa an aqtarifa 'ala nafsi su'an aw ajurrahu ila Muslim.",
  "1:1":
    "La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa Huwa 'ala kulli shay'in Qadir. Subhanallah, wal-hamdu lillah, wa la ilaha illallahu wallahu Akbar, wa la hawla wa la quwwata illa billahil-'Aliyyil-'Adhim. Rabbigh-fir li.",
  "1:3":
    "Inna fi khalqis-samawati wal-ardi wakhtilafil-layli wan-nahari la-ayatil-li-ulil-albab. Alladhina yadhkurunallaha qiyaman wa qu'udan wa 'ala junubihim wa yatafakkaruna fi khalqis-samawati wal-ardi Rabbana ma khalaqta hadha batila, Subhanaka faqina 'adhaban-nar. Rabbana innaka man tudkhilin-nara faqad akhzaytahu wa ma lidh-dhalimina min ansar. Rabbana innana sami'na munadiyan yunadi lil-imani an aminu bi-Rabbikum fa-amanna. Rabbana faghfir lana dhunubana wa kaffir 'anna sayyi'atina wa tawaffana ma'al-abrar. Rabbana wa atina ma wa'adtana 'ala rusulika wa la tukhzina yawmal-qiyamah, innaka la tukhliful-mi'ad. Fastajaba lahum Rabbuhum anni la udi'u 'amala 'amilin minkum min dhakarin aw untha ba'dukum min ba'd. Falladhina hajaru wa ukhriju min diyarihim wa udhu fi sabili wa qatalu wa qutilu la-ukaffiranna 'anhum sayyi'atihim wa la-udkhilannahum jannatin tajri min tahtihal-anharu thawaban min 'indillah, wallahu 'indahu husnuth-thawab. La yaghurrannaka taqallubul-ladhina kafaru fil-bilad. Mata'un qalilun thumma ma'wahum Jahannamu wa bi'sal-mihad. Lakinil-ladhinat-taqaw Rabbahum lahum jannatun tajri min tahtihal-anharu khalidina fiha nuzulan min 'indillah, wa ma 'indallahi khayrun lil-abrar. Wa inna min ahlil-kitabi laman yu'minu billahi wa ma unzila ilaykum wa ma unzila ilayhim khashi'ina lillahi la yashtaruna bi-ayatillahi thamanan qalila, ula'ika lahum ajruhum 'inda Rabbihim, innallaha sari'ul-hisab. Ya ayyuhal-ladhina amanu-sbiru wa sabiru wa rabitu wattaqullaha la'allakum tuflihun.",
  "12:0":
    "Allahummaj-'al fi qalbi nura, wa fi lisani nura, wa fi sam'i nura, wa fi basari nura, wa min fawqi nura, wa min tahti nura, wa 'an yamini nura, wa 'an shimali nura, wa min amami nura, wa min khalfi nura, waj-'al fi nafsi nura, wa a'dhim li nura, wa 'adhhim li nura, waj-'al li nura, waj-'alni nura. Allahumma a'tini nura, waj-'al fi 'asabi nura, wa fi lahmi nura, wa fi dami nura, wa fi sha'ri nura, wa fi bashari nura. (Allahummaj-'al li nuran fi qabri, wa nuran fi 'idhami. Wa zidni nura, wa zidni nura, wa zidni nura. Wa hab li nuran 'ala nur.)",
  "13:0":
    "A'udhu billahil-'Adhim, wa bi-Wajhihil-Karim, wa Sultanihil-Qadim, minash-shaytanir-rajim. Bismillah, was-salatu was-salamu 'ala Rasulillah. Allahummaf-tah li abwaba rahmatik.",
  "15:1":
    "Wa ana ash-hadu an la ilaha illallahu wahdahu la sharika lahu wa anna Muhammadan 'abduhu wa Rasuluh. Raditu billahi Rabba, wa bi-Muhammadin Rasula, wa bil-Islami dina.",
  "15:3":
    "Allahumma Rabba hadhihid-da'watit-tammah, was-salatil-qa'imah, ati Muhammadanil-wasilata wal-fadilah, wab'ath-hu maqaman mahmudanil-ladhi wa'adtah (innaka la tukhliful-mi'ad).",
  "100:0": "Astawdi'ukumullaha-ladhi la tadi'u wada'i'uh.",
  "101:0": "Astawdi'ullaha dinaka wa amanataka wa khawatima 'amalik.",
  "101:1":
    "Zawwadakallahut-taqwa, wa ghafara dhanbaka, wa yassara lakal-khayra haythu ma kunt.",
  "103:0":
    "Samma'a sami'un bihamdillahi wa husni bala'ihi 'alayna. Rabbana sahibna wa afdil 'alayna, 'a'idhan billahi minan-nar.",
  "30:0":
    "A'udhu bikalimatil-lahit-tammati min ghadabihi wa 'iqabihi, wa sharri 'ibadihi, wa min hamazatish-shayatini wa an yahdurun.",
  "34:0":
    "Allahumma inni 'abduka, ibnu 'abdika, ibnu amatik, nasiyati bi-yadik, madin fiyya hukmuk, 'adlun fiyya qada'uk, as'aluka bikulli ismin Huwa laka sammayta bihi nafsaka, aw anzaltahu fi kitabika, aw 'allamtahu ahadan min khalqika, awista'tharta bihi fi 'ilmil-ghaybi 'indak, an taj'alal-Qur'ana rabi'a qalbi, wa nura sadri, wa jala'a huzni, wa dhahaba hammi.",
  "41:0":
    "Allahummak-fini bihalalika 'an haramika, wa aghnini bifadlika 'amman siwak.",
  "82:0": "A'udhu billahi minash-shaytanir-rajim.",
  "83:0":
    "Al-hamdu lillahil-ladhi 'afani mimmab-talaka bihi, wa faddalani 'ala kathirin mimman khalaqa tafdila.",
  "43:0":
    "Allahumma la sahla illa ma ja'altahu sahla, wa Anta taj'alul-hazna idha shi'ta sahla.",
  "69:1":
    "Allahumma barik lana fihi wa at'imna khayran minh (for food). Allahumma barik lana fihi wa zidna minh (for milk).",
  "70:1":
    "Al-hamdu lillahi hamdan kathiran tayyiban mubarakan fihi, ghayra makfiyyin wa la muwadda'in wa la mustaghnan 'anhu Rabbana.",
  "71:0": "Allahumma barik lahum fima razaqtahum, waghfir lahum warhamhum.",
  "72:0": "Allahumma at'im man at'amani, wasqi man saqani.",
  "68:0": "Dhahabaz-zama'u wabtallatil-'uruq, wa thabatal-ajru in sha' Allah.",
  "68:1":
    "Allahumma inni as'aluka birahmatikal-lati wasi'at kulla shay'in an taghfira li.",
  "73:0":
    "Aftara 'indakumus-sa'imun, wa akala ta'amakumul-abrar, wa sallat 'alaykumul-mala'ikah.",
  "61:0": "Allahumma inni as'aluka khayraha, wa a'udhu bika min sharriha.",
  "61:1":
    "Allahumma inni as'aluka khayraha, wa khayra ma fiha, wa khayra ma ursilat bih; wa a'udhu bika min sharriha, wa sharri ma fiha, wa sharri ma ursilat bih.",
  "62:0": "Subhanal-ladhi yusabbihur-ra'du bihamdihi wal-mala'ikatu min khifatih.",
  "63:0":
    "Allahummas-qina ghaythan mughithan mari'an mari'an, nafi'an ghayra darrin, 'ajilan ghayra ajil.",
  "63:1": "Allahumma aghithna, Allahumma aghithna, Allahumma aghithna.",
  "63:2":
    "Allahummas-qi 'ibadaka wa baha'imaka, wanshur rahmataka, wa ahyi baladakal-mayyit.",
  "66:0":
    "Allahumma hawalayna wa la 'alayna. Allahumma 'alal-akami wadh-dhirabi, wa butunil-awdiyati, wa manabitish-shajar.",
  "48:0":
    "U'idhukuma bikalimatil-lahit-tammati min kulli shaytanin wa hammah, wa min kulli 'aynin lammah. (Note: 'u'idhukuma' is for two children; say 'u'idhuka' for one boy or 'u'idhuki' for one girl.)",
  "49:0": "La ba'sa tahurun in sha' Allah.",
  "49:1": "As'alullahal-'Adhima Rabbal-'arshil-'Adhimi an yashfiyak.",
  "125:0":
    "Instruction: say 'Allahumma barik 'alayh / barik lah' (O Allah, bless it for him/her) when seeing something pleasing, fa-innal-'ayna haqq.",
  "128:0":
    "A'udhu bikalimatil-lahit-tammatil-lati la yujawizuhunna barrun wa la fajir, min sharri ma khalaqa wa bara'a wa dhara'a, wa min sharri ma yanzilu minas-sama'i wa min sharri ma ya'ruju fiha, wa min sharri ma dhara'a fil-ardi wa min sharri ma yakhruju minha, wa min sharri fitanil-layli wan-nahari, wa min sharri kulli tariqin illa tariqan yatruqu bikhayrin ya Rahman.",
};

const HISN_EXPANSIONS: Record<AdhkarCategoryId, HisnRefSpec[]> = {
  morning: [
    { ch: 27, idx: 1, title: "Al-Ikhlas, Al-Falaq & An-Nas (3x)", quranAudioRef: THREE_QULS_AUDIO_REF },
    { ch: 27, idx: 3, title: "By Allah We Enter Morning & Evening" },
    { ch: 27, idx: 5, title: "Witnessing Allah's Oneness (4x)" },
    { ch: 27, idx: 6, title: "Gratitude for Every Blessing" },
    { ch: 27, idx: 7, title: "Seeking Well-Being in Body & Senses (3x)" },
    { ch: 27, idx: 8, title: "Hasbiyallah (Allah Is Sufficient)" },
    { ch: 27, idx: 9, title: "Pardon & Well-Being in Both Worlds" },
    { ch: 27, idx: 10, title: "Creator of the Heavens & Earth" },
    { ch: 27, idx: 13, title: "Ya Hayyu Ya Qayyum" },
    { ch: 27, idx: 14, title: "Sovereignty Belongs to Allah (Morning)" },
    { ch: 27, idx: 15, title: "Upon the Fitrah of Islam" },
    { ch: 27, idx: 17, title: "Tahlil & Praise (10x)" },
    { ch: 27, idx: 18, title: "Tahlil & Praise (100x)" },
    { ch: 27, idx: 19, title: "SubhanAllahi wa bihamdihi Adada Khalqihi (3x)" },
    { ch: 27, idx: 20, title: "Beneficial Knowledge & Accepted Deeds" },
    { ch: 27, idx: 21, title: "Astaghfirullah wa Atubu Ilayh (100x)" },
    { ch: 27, idx: 23, title: "Salawat on the Prophet (10x)" },
  ],
  evening: [
    { ch: 27, idx: 1, title: "Al-Ikhlas, Al-Falaq & An-Nas (3x)", quranAudioRef: THREE_QULS_AUDIO_REF },
    { ch: 27, idx: 7, title: "Seeking Well-Being in Body & Senses (3x)" },
    { ch: 27, idx: 8, title: "Hasbiyallah (Allah Is Sufficient)" },
    { ch: 27, idx: 9, title: "Pardon & Well-Being in Both Worlds" },
    { ch: 27, idx: 10, title: "Creator of the Heavens & Earth" },
    { ch: 27, idx: 11, title: "Protection from Every Harm (3x)" },
    { ch: 27, idx: 12, title: "Pleased with Allah, Islam & Muhammad (3x)" },
    { ch: 27, idx: 13, title: "Ya Hayyu Ya Qayyum" },
    { ch: 27, idx: 16, title: "SubhanAllahi wa bihamdihi (100x)" },
    { ch: 27, idx: 17, title: "Tahlil & Praise (10x)" },
    { ch: 27, idx: 18, title: "Tahlil & Praise (100x)" },
    { ch: 27, idx: 19, title: "SubhanAllahi wa bihamdihi Adada Khalqihi (3x)" },
    { ch: 27, idx: 21, title: "Astaghfirullah wa Atubu Ilayh (100x)" },
    { ch: 27, idx: 23, title: "Salawat on the Prophet (10x)" },
  ],
  "after-salah": [
    { ch: 25, idx: 1, title: "Tahlil & Power Belong to Allah" },
    { ch: 25, idx: 2, title: "Complete Praise & Devotion" },
    { ch: 25, idx: 4, title: "Al-Ikhlas, Al-Falaq & An-Nas", quranAudioRef: THREE_QULS_AUDIO_REF },
    { ch: 25, idx: 5, title: "Ayat al-Kursi After Prayer", quranAudioRef: AYAT_KURSI_AUDIO_REF },
    { ch: 25, idx: 6, title: "Tahlil After Fajr & Maghrib (10x)" },
    { ch: 25, idx: 7, title: "Beneficial Knowledge (After Fajr)" },
  ],
  sleep: [
    { ch: 28, idx: 1, title: "Ayat al-Kursi Before Sleep", quranAudioRef: AYAT_KURSI_AUDIO_REF },
    { ch: 28, idx: 2, title: "Final Two Verses of Al-Baqarah", quranAudioRef: BAQARAH_END_AUDIO_REF },
    { ch: 28, idx: 3, title: "Placing Your Side Down in Allah's Name" },
    { ch: 28, idx: 4, title: "Entrusting the Soul to Allah" },
    { ch: 28, idx: 5, title: "Protection on the Day of Resurrection" },
    { ch: 28, idx: 8, title: "Lord of the Seven Heavens" },
    { ch: 28, idx: 9, title: "Praise for Provision & Shelter" },
    { ch: 28, idx: 10, title: "Refuge from Evil of Self & Shaytan" },
  ],
  waking: [
    { ch: 1, idx: 1, title: "Tahlil & Istighfar Upon Waking" },
    { ch: 1, idx: 3, title: "Opening Verses of Aal-e-Imran (3:190-200)" },
  ],
  masjid: [
    { ch: 12, idx: 0, title: "Dua Walking to the Masjid (Light)" },
    { ch: 13, idx: 0, title: "Refuge from Shaytan When Entering" },
    { ch: 15, idx: 1, title: "Declaration After the Athan" },
    { ch: 15, idx: 3, title: "Dua for Al-Wasilah After the Athan" },
  ],
  travel: [
    { ch: 100, idx: 0, title: "Traveler's Farewell for Family" },
    { ch: 101, idx: 0, title: "Entrusting the Traveler's Faith" },
    { ch: 101, idx: 1, title: "Praying for Taqwa & Ease for Traveler" },
    { ch: 103, idx: 0, title: "Traveler's Supplication at Dawn" },
  ],
  anxiety: [
    { ch: 30, idx: 0, title: "Fear, Loneliness or Sleeplessness" },
    { ch: 34, idx: 0, title: "Grand Dua for Worry & Grief" },
    { ch: 41, idx: 0, title: "Relief from Debt with Halal Provision" },
    { ch: 82, idx: 0, title: "Seeking Refuge When Angry" },
    { ch: 83, idx: 0, title: "Seeing Someone Afflicted by Trial" },
  ],
  istikhara: [
    { ch: 43, idx: 0, title: "When a Matter Becomes Difficult" },
  ],
  eating: [
    { ch: 69, idx: 1, title: "Blessing Food & Milk" },
    { ch: 70, idx: 1, title: "Abundant Praise After a Meal" },
    { ch: 71, idx: 0, title: "Guest's Dua for the Host" },
    { ch: 72, idx: 0, title: "Dua for One Who Serves Food or Drink" },
    { ch: 68, idx: 0, title: "Breaking the Fast (Iftar)" },
    { ch: 68, idx: 1, title: "Asking for Mercy at Iftar" },
    { ch: 73, idx: 0, title: "Dua for Host Who Provided Iftar" },
  ],
  rain: [
    { ch: 61, idx: 0, title: "When the Wind Blows (Short)" },
    { ch: 61, idx: 1, title: "When the Wind Blows (Complete)" },
    { ch: 62, idx: 0, title: "Upon Hearing Thunder" },
    { ch: 63, idx: 0, title: "Asking for Wholesome Rain" },
    { ch: 63, idx: 1, title: "Allahumma Aghithna (3x)" },
    { ch: 63, idx: 2, title: "Asking Mercy for Land & Creatures" },
    { ch: 66, idx: 0, title: "When Rain Becomes Excessive" },
  ],
  ruqyah: [
    { ch: 48, idx: 0, title: "Protection Dua for Children" },
    { ch: 49, idx: 0, title: "Comforting the Sick (Tahoor)" },
    { ch: 49, idx: 1, title: "Praying for Healing (7x)" },
    { ch: 125, idx: 0, title: "Blessing to Guard Against Evil Eye" },
    { ch: 128, idx: 0, title: "Foiling Shaytan's Plots" },
  ],
};

export const ADHKAR_CATEGORIES: AdhkarCategory[] = BASE_ADHKAR_CATEGORIES.map((category) => {
  const baseWithAudio: DhikrItem[] = category.items.map((item) => {
    const hisnAudioId = item.hisnAudioId ?? BASE_ADHKAR_HISN_AUDIO_IDS[item.id];
    return hisnAudioId ? { ...item, hisnAudioId } : item;
  });
  const extras = HISN_EXPANSIONS[category.id] || [];
  const mapped: DhikrItem[] = [];
  for (const spec of extras) {
    const chapter = HISN_CHAPTER_MAP.get(spec.ch);
    const entry = chapter?.d[spec.idx];
    if (!chapter || !entry) continue;
    const hisnAudioId = getHisnAudioIdForChapterItem(spec.ch, spec.idx);
    mapped.push({
      id: `hisn-${category.id}-${spec.ch}-${spec.idx}`,
      title: spec.title,
      arabic: cleanHisnArabic(entry[0]),
      transliteration: HISN_TRANSLITERATIONS[`${spec.ch}:${spec.idx}`] || "",
      translation: cleanHisnEnglish(entry[1]),
      reference: `Hisn al-Muslim (Ch. ${spec.ch})`,
      benefit: "",
      targetCount: Math.max(1, entry[2]),
      ...(spec.quranAudioRef ? { quranAudioRef: spec.quranAudioRef } : {}),
      ...(hisnAudioId ? { hisnAudioId } : {}),
    });
  }
  return { ...category, items: [...baseWithAudio, ...mapped] };
});

export const HISN_DAILY_CATEGORIES: AdhkarCategory[] = ADHKAR_CATEGORIES.filter(
  (c) => c.isHisnDaily
);

export const TOTAL_MAIN_ADHKAR = ADHKAR_CATEGORIES.reduce(
  (sum, c) => sum + c.items.length,
  0
);

export function getAdhkarCategoryById(id: AdhkarCategoryId): AdhkarCategory | undefined {
  return ADHKAR_CATEGORIES.find((c) => c.id === id);
}

export const MORNING_ADHKAR: DhikrItem[] =
  ADHKAR_CATEGORIES.find((c) => c.id === "morning")?.items || [];

export const EVENING_ADHKAR: DhikrItem[] =
  ADHKAR_CATEGORIES.find((c) => c.id === "evening")?.items || [];

export const AFTER_SALAH_ADHKAR: DhikrItem[] =
  ADHKAR_CATEGORIES.find((c) => c.id === "after-salah")?.items || [];

export const SLEEP_ADHKAR: DhikrItem[] =
  ADHKAR_CATEGORIES.find((c) => c.id === "sleep")?.items || [];
