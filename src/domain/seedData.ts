import { hashPassword } from "@/lib/password";
import { SanskritDbSchema } from "./types";

function isoDaysAgo(days: number): string {
  const d = new Date(Date.now() - days * 86400_000);
  return d.toISOString();
}

function dateKeyDaysAgo(days: number): string {
  return isoDaysAgo(days).slice(0, 10);
}

export function buildSeedDatabase(): SanskritDbSchema {
  const demoUserId = "user-demo-student";
  const nowIso = new Date().toISOString();
  const todayKey = nowIso.slice(0, 10);

  return {
    users: [
      {
        id: demoUserId,
        name: "Aarav Sharma",
        email: "demo@guruvani.local",
        passwordHash: hashPassword("sanskrit123"),
        preferredLanguage: "en",
        dailyReminderTime: "19:00",
        notificationsEnabled: true,
        level: "Prarambhika",
        aiProvider: "auto",
        createdAt: isoDaysAgo(14),
      },
    ],
    sessions: [],
    chapters: [
      {
        id: "chap-subhashitani",
        userId: demoUserId,
        title: "Chapter 1: Subhashitani (Wise Sanskrit Verses)",
        sanskritTitle: "प्रथमः पाठः — सुभाषितानि",
        sourceType: "sample",
        fileName: "subhashitani-chapter-1.pdf",
        extractedText:
          "पृथिव्यां त्रीणि रत्नानि जलमन्नं सुभाषितम्। मूढैः पाषाणखण्डेषु रत्नसंज्ञा विधीयते॥\nविद्या ददाति विनयं विनयाद्याति पात्रताम्। पात्रत्वाद्धनमाप्नोति धनाद्धर्मं ततः सुखम्॥",
        preferredLanguage: "en",
        aiEngineUsed: "GuruVani Curated Acharya Engine",
        createdAt: isoDaysAgo(5),
        summaries: {
          en: {
            language: "en",
            overview:
              "This foundational chapter introduces classical Subhashitas (wise epigrams) celebrating knowledge, humility, and true inner wealth over material gems.",
            keyThemes: [
              "Water, food, and wise speech are the three true jewels on Earth",
              "True knowledge (Vidya) naturally cultivates humility (Vinaya)",
              "Character and worthiness flow from discipline, leading to righteous prosperity and peace",
            ],
            vocabularyHighlights: [
              { sanskrit: "सुभाषितम् (Subhashitam)", meaning: "Well-spoken wise saying" },
              { sanskrit: "पृथिव्याम् (Prithivyam)", meaning: "On the Earth (Locative singular)" },
              { sanskrit: "पात्रताम् (Patratam)", meaning: "Worthiness / capability" },
              { sanskrit: "विनयम् (Vinayam)", meaning: "Humility / gentle discipline" },
            ],
            grammarTakeaways: [
              "Saptami Vibhakti (Locative): पृथिव्याम् = on Earth",
              "Panchami Vibhakti (Ablative): विनयात् = from humility; पात्रत्वात् = from worthiness",
              "Sandhi: विद्या + ददाति, विनयात् + याति (Jashva Sandhi: त् -> द्)",
            ],
            moralOrMessage:
              "Wisdom and gentle character outshine stones and gold; education is complete only when it creates humility.",
            generatedAt: isoDaysAgo(5),
          },
          hi: {
            language: "hi",
            overview:
              "यह प्रथम अध्याय संस्कृत के प्रसिद्ध सुभाषितों के माध्यम से ज्ञान, विनम्रता और वास्तविक जीवन मूल्यों का महत्व सिखाता है।",
            keyThemes: [
              "पृथ्वी पर तीन ही सच्चे रत्न हैं — जल, अन्न और सुभाषित (सुंदर वचन)",
              "विद्या से विनम्रता आती है और विनम्रता से पात्रता (योग्यता) प्राप्त होती है",
              "योग्यता से धन, धन से धर्म और धर्म से सच्चे सुख की प्राप्ति होती है",
            ],
            vocabularyHighlights: [
              { sanskrit: "सुभाषितम्", meaning: "सुंदर और ज्ञानपूर्ण वचन" },
              { sanskrit: "पृथिव्याम्", meaning: "धरती पर (सप्तमी विभक्ति)" },
              { sanskrit: "मूढैः", meaning: "मूर्खों के द्वारा (तृतीया बहुवचन)" },
              { sanskrit: "पात्रताम्", meaning: "योग्यता को (द्वितीया विभक्ति)" },
            ],
            grammarTakeaways: [
              "सप्तमी विभक्ति एकवचन: पृथिव्याम् (पृथ्वी पर)",
              "पञ्चमी विभक्ति: विनयात् (विनय से), पात्रत्वात् (पात्रता से), धनात् (धन से)",
              "सन्धि: विनयात् + याति = विनयाद्याति (जश्त्व सन्धि), पात्रत्वात् + धनम् = पात्रत्वाद्धनम्",
            ],
            moralOrMessage:
              "पत्थर के टुकड़ों से बढ़कर सच्चा रत्न मधुर ज्ञान और विनम्र चरित्र है।",
            generatedAt: isoDaysAgo(5),
          },
        },
        shlokas: [
          {
            id: "shloka-sub-1",
            sanskritDevanagari:
              "पृथिव्यां त्रीणि रत्नानि जलमन्नं सुभाषितम्।\nमूढैः पाषाणखण्डेषु रत्नसंज्ञा विधीयते॥",
            transliteration:
              "prithivyam trini ratnani jalam-annam subhashitam |\nmudhaih pashana-khandeshu ratna-samjna vidhiyate ||",
            padachheda:
              "पृथिव्याम् त्रीणि रत्नानि जलम् अन्नम् सुभाषितम् । मूढैः पाषाण-खण्डेषु रत्न-संज्ञा विधीयते ॥",
            anvaya:
              "पृथिव्याम् जलम् अन्नम् सुभाषितम् (इति) त्रीणि रत्नानि (सन्ति)। मूढैः पाषाणखण्डेषु रत्नसंज्ञा विधीयते।",
            vocabulary: [
              { word: "पृथिव्याम्", meaningEn: "on Earth", meaningHi: "धरती पर", grammar: "स्त्रीलिङ्ग, सप्तमी एकवचन" },
              { word: "त्रीणि", meaningEn: "three", meaningHi: "तीन", grammar: "नपुंसकलिङ्ग, प्रथमा बहुवचन" },
              { word: "रत्नानि", meaningEn: "jewels", meaningHi: "रत्न", grammar: "नपुंसकलिङ्ग, प्रथमा बहुवचन" },
              { word: "मूढैः", meaningEn: "by fools", meaningHi: "मूर्खों द्वारा", grammar: "पुंलिङ्ग, तृतीया बहुवचन" },
              { word: "विधीयते", meaningEn: "is given / assigned", meaningHi: "दी जाती है", grammar: "कर्मणि प्रयोग (Passive), लट् लकार" },
            ],
            grammarNotesEn:
              "Passive voice ('विधीयते') with instrumental agent 'मूढैः' (by fools). Note the neuter plural agreement 'त्रीणि रत्नानि'.",
            grammarNotesHi:
              "यहाँ 'मूढैः' कर्ता तृतीया विभक्ति बहुवचन में है क्योंकि क्रिया 'विधीयते' कर्मवाच्य में है। 'त्रीणि रत्नानि' नपुंसकलिङ्ग बहुवचन है।",
            explanationEn:
              "On Earth, there are only three real jewels: water, food, and wise speech. Foolish people mistakenly give the name 'jewel' to mere pieces of stone.",
            explanationHi:
              "इस पृथ्वी पर केवल तीन ही सच्चे रत्न हैं — जल, अन्न और मधुर सुभाषित। मूर्ख लोग पत्थर के टुकड़ों को रत्न की संज्ञा देते हैं।",
          },
          {
            id: "shloka-sub-2",
            sanskritDevanagari:
              "विद्या ददाति विनयं विनयाद्याति पात्रताम्।\nपात्रत्वाद्धनमाप्नोति धनाद्धर्मं ततः सुखम्॥",
            transliteration:
              "vidya dadati vinayam vinayad-yati patratam |\npatratvad-dhanam-apnoti dhanad-dharmam tatah sukham ||",
            padachheda:
              "विद्या ददाति विनयम् विनयात् याति पात्रताम् । पात्रत्वात् धनम् आप्नोति धनात् धर्मम् ततः सुखम् ॥",
            anvaya:
              "विद्या विनयं ददाति, विनयात् पात्रतां याति, पात्रत्वात् धनम् आप्नोति, धनात् धर्मं (करोति), ततः सुखम् (आप्नोति)।",
            vocabulary: [
              { word: "ददाति", meaningEn: "gives", meaningHi: "देती है", grammar: "दा धातु, लट् लकार, प्रथम पुरुष एकवचन" },
              { word: "याति", meaningEn: "attains / goes to", meaningHi: "प्राप्त करता है", grammar: "या धातु, लट् लकार" },
              { word: "आप्नोति", meaningEn: "obtains", meaningHi: "पाता है", grammar: "आप् धातु, लट् लकार" },
              { word: "ततः", meaningEn: "from that / then", meaningHi: "उससे / तत्पश्चात्", grammar: "अव्यय (Indeclinable)" },
            ],
            grammarNotesEn:
              "A chain of Panchami Vibhakti (ablative 'from X'): विनयात् -> पात्रत्वात् -> धनात् showing cause and effect.",
            grammarNotesHi:
              "पञ्चमी विभक्ति की श्रृंखला (विनयात् -> पात्रत्वात् -> धनात्) कारण और परिणाम का सुन्दर क्रम दिखाती है।",
            explanationEn:
              "Knowledge gives humility; from humility one attains worthiness; from worthiness one earns wealth; from wealth comes righteous duty (dharma), and from that, lasting happiness.",
            explanationHi:
              "विद्या विनम्रता देती है, विनम्रता से योग्यता आती है, योग्यता से धन प्राप्त होता है, धन से धर्म (सत्कर्म) और उससे सच्चा सुख मिलता है।",
          },
        ],
        lessons: [
          {
            id: "less-sub-1",
            chapterId: "chap-subhashitani",
            order: 1,
            titleEn: "Lesson 1: Chanting & Rhythm of Subhashitani",
            titleHi: "पाठ १: सुभाषितानि का शुद्ध उच्चारण एवं लय",
            objectiveEn: "Master slow, clear Sanskrit Anushtubh meter pronunciation with proper visarga and anusvara.",
            objectiveHi: "अनुष्टुप् छन्द में विसर्ग और अनुस्वार के शुद्ध उच्चारण का अभ्यास करना।",
            contentEn:
              "Read each quarter (pada) of 8 syllables evenly. Hold long vowels (आ, ई, ऊ) for two beats and pronounce the final visarga (ः) in 'मूढैः' softly with an 'h' breath.",
            contentHi:
              "अनुष्टुप् छन्द के प्रत्येक पाद में ८ अक्षर होते हैं। दीर्घ स्वरों (आ, ई, ऊ) पर दो मात्रा का समय दें और 'मूढैः' के विसर्ग का स्पष्ट उच्चारण करें।",
            keyPointsEn: [
              "8 syllables per pada (Anushtubh Chhandas)",
              "Separate compound words mentally while breathing at the caesura",
              "Keep हलन्त (त्, म्) crisp without adding an extra 'a'",
            ],
            keyPointsHi: [
              "प्रत्येक पाद में ८ अक्षर (अनुष्टुप् छन्द)",
              "यति पर स्वाभाविक विराम लें",
              "हलन्त वर्णों (त्, म्) का शुद्ध उच्चारण करें",
            ],
            pronunciationDrills: [
              {
                sanskrit: "पृथिव्यां त्रीणि रत्नानि",
                transliteration: "prithivyam trini ratnani",
                tipEn: "Pronounce 'ऋ' cleanly without turning it into 'ri' harshly; keep 'त्रीणि' retroflex.",
                tipHi: "'पृ' में ऋ की ध्वनि कोमल रखें और 'णि' मूर्धन्य बोलें।",
              },
              {
                sanskrit: "विनयाद्याति पात्रताम्",
                transliteration: "vinayad-yati patratam",
                tipEn: "Join 'विनयाद्' smoothly into 'याति' without breaking the beat.",
                tipHi: "'विनयाद्' और 'याति' को एक प्रवाह में उच्चारित करें।",
              },
            ],
            completed: true,
            completedAt: isoDaysAgo(4),
          },
          {
            id: "less-sub-2",
            chapterId: "chap-subhashitani",
            order: 2,
            titleEn: "Lesson 2: Pada-chheda & Sandhi Splitting",
            titleHi: "पाठ २: पदच्छेद एवं सन्धि-विच्छेद",
            objectiveEn: "Learn to split combined Sanskrit words in verses into individual grammatical words.",
            objectiveHi: "श्लोक के संयुक्त पदों को अलग-अलग व्याकरणिक शब्दों में तोड़ना सीखना।",
            contentEn:
              "Sanskrit verses fuse words via Sandhi. Look at 'पात्रत्वाद्धनमाप्नोति' -> पात्रत्वात् + धनम् + आप्नोति. Here final 'त्' becomes 'द्' before voiced 'ध' (Jashva Sandhi), and 'म्' joins 'आ' directly.",
            contentHi:
              "'पात्रत्वाद्धनमाप्नोति' को तोड़ने पर 'पात्रत्वात् + धनम् + आप्नोति' बनता है। यहाँ 'त्' के बाद 'ध' आने से जश्त्व सन्धि द्वारा 'द्' हो गया है।",
            keyPointsEn: [
              "Always identify verb endings first (ददाति, आप्नोति, विधीयते)",
              "Spot Jashva Sandhi: त् + voiced consonant -> द्",
              "Separate final म् before vowels",
            ],
            keyPointsHi: [
              "सबसे पहले क्रियापद (ददाति, आप्नोति) पहचानें",
              "जश्त्व सन्धि: त् के बाद सघोष व्यञ्जन होने पर द् होता है",
              "स्वर से पहले आने वाले हलन्त म् को अलग करें",
            ],
            pronunciationDrills: [
              {
                sanskrit: "जलमन्नं सुभाषितम्",
                transliteration: "jalam-annam subhashitam",
                tipEn: "Split as जलम् + अन्नम् + सुभाषितम्.",
                tipHi: "पदच्छेद: जलम् + अन्नम् + सुभाषितम्।",
              },
            ],
            completed: true,
            completedAt: isoDaysAgo(3),
          },
          {
            id: "less-sub-3",
            chapterId: "chap-subhashitani",
            order: 3,
            titleEn: "Lesson 3: Vibhakti & Anvaya Construction",
            titleHi: "पाठ ३: विभक्ति परिचय एवं अन्वय निर्माण",
            objectiveEn: "Reorder poetic words into prose (Anvaya) using case endings.",
            objectiveHi: "विभक्तियों की सहायता से श्लोक का गद्यात्मक अन्वय बनाना सीखना।",
            contentEn:
              "In Sanskrit poetry, word order is flexible because Vibhakti marks each noun's role. Arrange Subject (Prathama) -> Object (Dvitiya) -> Verb (Kriya) to uncover the clear meaning.",
            contentHi:
              "संस्कृत पद्य में विभक्तियाँ शब्द का कार्य तय करती हैं। अन्वय बनाने के लिए कर्ता (प्रथमा) -> कर्म (द्वितीया) -> क्रिया के क्रम में शब्द रखें।",
            keyPointsEn: [
              "Panchami (-आत्) answers 'from what?'",
              "Saptami (-आम् / -एषु) answers 'where / in what?'",
              "Tritiya (-ऐः) marks the agent in passive voice",
            ],
            keyPointsHi: [
              "पञ्चमी विभक्ति (-आत्) 'किससे?' का उत्तर देती है",
              "सप्तमी विभक्ति (-आम् / -एषु) 'कहाँ / किसमें?' बताती है",
              "तृतीया विभक्ति (-ऐः) कर्मवाच्य में कर्ता दिखाती है",
            ],
            pronunciationDrills: [],
            completed: false,
          },
          {
            id: "less-sub-4",
            chapterId: "chap-subhashitani",
            order: 4,
            titleEn: "Lesson 4: Guided Reflection & Oral Recall",
            titleHi: "पाठ ४: मौखिक अभ्यास एवं भाव-चिन्तन",
            objectiveEn: "Recite both verses from memory and explain their meaning in your own words.",
            objectiveHi: "दोनों श्लोकों का सस्वर पाठ करके उनका भावार्थ अपने शब्दों में व्यक्त करना।",
            contentEn:
              "Practice speaking the Anvaya aloud with the Verbal Acharya, then test yourself on the cause-and-effect chain from Vidya to Sukham.",
            contentHi:
              "मौखिक आचार्य के साथ श्लोकों का उच्चारण करें और विद्या से सुख तक की श्रृंखला को बिना देखे दोहराएँ।",
            keyPointsEn: [
              "Recall the 6-step ladder: Vidya -> Vinaya -> Patrata -> Dhana -> Dharma -> Sukha",
              "Contrast material jewels vs inner jewels",
            ],
            keyPointsHi: [
              "६ चरण याद करें: विद्या -> विनय -> पात्रता -> धन -> धर्म -> सुख",
              "भौतिक रत्न बनाम वास्तविक रत्न का अन्तर समझें",
            ],
            pronunciationDrills: [],
            completed: false,
          },
        ],
      },
      {
        id: "chap-gita-2",
        userId: demoUserId,
        title: "Chapter 2: Bhagavad Gita — Sankhya Yoga (Selected Verses)",
        sanskritTitle: "श्रीमद्भगवद्गीता — द्वितीयोऽध्यायः (सांख्ययोगः)",
        sourceType: "sample",
        fileName: "gita-chapter-2-karma-yoga.pdf",
        extractedText:
          "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन। मा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि॥\nयोगस्थः कुरु कर्माणि सङ्गं त्यक्त्वा धनञ्जय। सिद्ध्यसिद्ध्योः समो भूत्वा समत्वं योग उच्यते॥",
        preferredLanguage: "en",
        aiEngineUsed: "GuruVani Curated Acharya Engine",
        createdAt: isoDaysAgo(2),
        summaries: {
          en: {
            language: "en",
            overview:
              "Verses 2.47 and 2.48 present the heart of Karma Yoga: dedicate yourself fully to rightful action without clinging anxiously to outcomes, maintaining equanimity in success and failure.",
            keyThemes: [
              "Your right is to action alone, never to the fruits",
              "Avoid both fruit-obsession and laziness (akarma)",
              "Equanimity (Samatva) in success and failure is true Yoga",
            ],
            vocabularyHighlights: [
              { sanskrit: "अधिकारः (Adhikarah)", meaning: "Right / jurisdiction / duty" },
              { sanskrit: "फलेषु (Phaleshu)", meaning: "In the results (Locative plural)" },
              { sanskrit: "योगस्थः (Yogasthah)", meaning: "Steadfast in Yoga" },
              { sanskrit: "समत्वम् (Samatvam)", meaning: "Evenness of mind / equanimity" },
            ],
            grammarTakeaways: [
              "Sandhi: कर्मणि + एव = कर्मण्येव (Yan Sandhi: इ + ए -> ये)",
              "Avagraha (ऽ): सङ्गोऽस्तु = सङ्गः + अस्तु (Visarga Sandhi)",
              "Ktva Pratyaya: त्यक्त्वा (having abandoned), भूत्वा (having become)",
            ],
            moralOrMessage:
              "Focus 100% on excellence in effort and stay calm regardless of outcome—that balance is Yoga.",
            generatedAt: isoDaysAgo(2),
          },
          hi: {
            language: "hi",
            overview:
              "भगवद्गीता के द्वितीय अध्याय के ये प्रसिद्ध श्लोक (२.४७-४८) कर्मयोग का सार सिखाते हैं — फल की आसक्ति छोड़कर समभाव से श्रेष्ठ कर्म करना।",
            keyThemes: [
              "मनुष्य का अधिकार केवल कर्म करने में है, फल में कभी नहीं",
              "न फल की कामना से कर्म करें और न अकर्मण्यता (आलस्य) में जाएँ",
              "सफलता और असफलता में समभाव रखना ही सच्चा योग है",
            ],
            vocabularyHighlights: [
              { sanskrit: "अधिकारः", meaning: "हक / कर्तव्य क्षेत्र" },
              { sanskrit: "फलेषु", meaning: "फलों में (सप्तमी बहुवचन)" },
              { sanskrit: "योगस्थः", meaning: "योग में स्थित होकर" },
              { sanskrit: "समत्वम्", meaning: "समान भाव / मानसिक सन्तुलन" },
            ],
            grammarTakeaways: [
              "यण् सन्धि: कर्मणि + एव = कर्मण्येव",
              "विसर्ग सन्धि: सङ्गः + अस्तु = सङ्गोऽस्तु",
              "क्त्वा प्रत्यय: त्यक्त्वा (त्यागकर), भूत्वा (होकर)",
            ],
            moralOrMessage:
              "परिणाम की चिन्ता छोड़ पूरी निष्ठा से कर्तव्य निभाना और हर परिस्थिति में सम रहना ही योग है।",
            generatedAt: isoDaysAgo(2),
          },
        },
        shlokas: [
          {
            id: "shloka-gita-47",
            sanskritDevanagari:
              "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।\nमा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि॥",
            transliteration:
              "karmany-evadhikaras-te ma phaleshu kadachana |\nma karma-phala-hetur-bhur-ma te sango'stv-akarmani ||",
            padachheda:
              "कर्मणि एव अधिकारः ते मा फलेषु कदाचन । मा कर्म-फल-हेतुः भूः मा ते सङ्गः अस्तु अकर्मणि ॥",
            anvaya:
              "ते कर्मणि एव अधिकारः (अस्ति), फलेषु कदाचन मा (अस्तु)। (त्वम्) कर्मफलहेतुः मा भूः, ते अकर्मणि सङ्गः मा अस्तु।",
            vocabulary: [
              { word: "कर्मणि", meaningEn: "in action", meaningHi: "कर्म में", grammar: "नपुंसकलिङ्ग, सप्तमी एकवचन" },
              { word: "मा", meaningEn: "do not / never", meaningHi: "मत / नहीं", grammar: "निषेधार्थक अव्यय" },
              { word: "भूः", meaningEn: "become (imperative sense)", meaningHi: "बनो / होओ", grammar: "भू धातु, लुङ् लकार (माङ् योगे)" },
              { word: "सङ्गः", meaningEn: "attachment", meaningHi: "आसक्ति / लगाव", grammar: "पुंलिङ्ग, प्रथमा एकवचन" },
            ],
            grammarNotesEn:
              "Notice triple Sandhi in 'कर्मण्येवाधिकारस्ते': कर्मणि + एव (Yan) + अधिकारः + ते (Visarga -> स्).",
            grammarNotesHi:
              "'कर्मण्येवाधिकारस्ते' में तीन सन्धियाँ हैं: कर्मणि + एव (यण्), एव + अधिकारः (दीर्घ), अधिकारः + ते (सत्व विसर्ग)।",
            explanationEn:
              "You have a right to action alone, never to its fruits. Never consider yourself the ultimate producer of results, nor ever be attached to inaction.",
            explanationHi:
              "तुम्हारा अधिकार केवल कर्म करने पर है, उसके फल पर कभी नहीं। न तो कर्मफल का हेतु बनो और न ही अकर्म (आलस्य) में आसक्त हो।",
          },
        ],
        lessons: [
          {
            id: "less-gita-1",
            chapterId: "chap-gita-2",
            order: 1,
            titleEn: "Lesson 1: Yan & Visarga Sandhi in Gita 2.47",
            titleHi: "पाठ १: गीता २.४७ में यण् एवं विसर्ग सन्धि",
            objectiveEn: "Decode compound Sanskrit words using Yan Sandhi and Avagraha rules.",
            objectiveHi: "यण् सन्धि और अवग्रह (ऽ) के नियम से कठिन पद तोड़ना।",
            contentEn:
              "Whenever you see 'ऽ' (Avagraha), it usually marks an elided 'अ' after 'ओ' or 'ए'. Thus 'सङ्गोऽस्तु' cleanly splits to 'सङ्गः + अस्तु'.",
            contentHi:
              "जहाँ 'ऽ' (अवग्रह) दिखे, वहाँ प्रायः 'ओ' के बाद 'अ' लुप्त होता है। अतः 'सङ्गोऽस्तु' = 'सङ्गः + अस्तु'।",
            keyPointsEn: [
              "इ/ई + vowel -> य् (कर्मणि + एव = कर्मण्येव)",
              "अः + अ -> ओऽ (सङ्गः + अस्तु = सङ्गोऽस्तु)",
            ],
            keyPointsHi: [
              "इ/ई + भिन्न स्वर -> य् (कर्मणि + एव = कर्मण्येव)",
              "अः + अ -> ओऽ (सङ्गः + अस्तु = सङ्गोऽस्तु)",
            ],
            pronunciationDrills: [
              {
                sanskrit: "कर्मण्येवाधिकारस्ते",
                transliteration: "karmany-evadhikaras-te",
                tipEn: "Keep 'ण्ये' crisp and hold 'वा' for two counts.",
                tipHi: "'ण्ये' का स्पष्ट और 'वा' का दीर्घ उच्चारण करें।",
              },
            ],
            completed: false,
          },
          {
            id: "less-gita-2",
            chapterId: "chap-gita-2",
            order: 2,
            titleEn: "Lesson 2: Gerunds (-त्वा) & Samatvam Philosophy",
            titleHi: "पाठ २: क्त्वा प्रत्यय और समत्व दर्शन",
            objectiveEn: "Understand how '-त्वा' links sequential actions and grasp Karma Yoga.",
            objectiveHi: "'-त्वा' प्रत्यय से पूर्वकालिक क्रिया और समत्व योग का भाव समझना।",
            contentEn:
              "In 'सङ्गं त्यक्त्वा... समो भूत्वा', both 'त्यक्त्वा' (having given up) and 'भूत्वा' (having become) prepare the main imperative 'कुरु' (do/perform).",
            contentHi:
              "'सङ्गं त्यक्त्वा... समो भूत्वा' में 'त्यक्त्वा' (त्यागकर) और 'भूत्वा' (होकर) मुख्य क्रिया 'कुरु' (करो) के पूर्वकालिक चरण हैं।",
            keyPointsEn: [
              "त्यज् + क्त्वा = त्यक्त्वा (having abandoned)",
              "भू + क्त्वा = भूत्वा (having become)",
            ],
            keyPointsHi: [
              "त्यज् + क्त्वा = त्यक्त्वा (छोड़कर)",
              "भू + क्त्वा = भूत्वा (होकर)",
            ],
            pronunciationDrills: [],
            completed: false,
          },
        ],
      },
    ],
    tests: [
      {
        id: "test-subhashitani-1",
        userId: demoUserId,
        chapterId: "chap-subhashitani",
        chapterTitle: "Chapter 1: Subhashitani (Wise Sanskrit Verses)",
        title: "Subhashitani Mastery Quiz #1",
        language: "en",
        status: "completed",
        markedDone: true,
        score: 75,
        createdAt: isoDaysAgo(3),
        completedAt: isoDaysAgo(3),
        questions: [
          {
            id: "q-sub-1",
            type: "mcq",
            promptEn: "According to Subhashitani, which three are the true jewels on Earth?",
            promptHi: "सुभाषितानि के अनुसार पृथ्वी पर तीन सच्चे रत्न कौन-से हैं?",
            sanskritSnippet: "पृथिव्यां त्रीणि रत्नानि...",
            options: [
              "Gold, Silver, Diamond",
              "Water, Food, Wise Speech (Subhashitam)",
              "Knowledge, Wealth, Fame",
              "Rivers, Mountains, Forests",
            ],
            correctAnswer: "Water, Food, Wise Speech (Subhashitam)",
            explanationEn: "Verse 1 explicitly states: जलम् (water), अन्नम् (food), सुभाषितम् (wise speech).",
            explanationHi: "प्रथम श्लोक में स्पष्ट है: जल, अन्न और सुभाषित ही तीन सच्चे रत्न हैं।",
            skillTag: "Comprehension",
          },
          {
            id: "q-sub-2",
            type: "sandhi",
            promptEn: "Split the Sandhi in 'विनयाद्याति':",
            promptHi: "'विनयाद्याति' का सही सन्धि-विच्छेद चुनें:",
            sanskritSnippet: "विनयाद्याति",
            options: [
              "विनया + द्याति",
              "विनयात् + याति",
              "विनय + आद्याति",
              "विनयाद् + आति",
            ],
            correctAnswer: "विनयात् + याति",
            explanationEn: "By Jashva Sandhi, final त् becomes द् before voiced य्, giving विनयाद्याति.",
            explanationHi: "जश्त्व सन्धि के नियम से 'त्' के बाद 'य्' आने पर 'द्' हो जाता है।",
            skillTag: "Sandhi & Grammar",
          },
          {
            id: "q-sub-3",
            type: "grammar",
            promptEn: "Which Vibhakti (case) is used in 'पृथिव्याम्'?",
            promptHi: "'पृथिव्याम्' पद में कौन-सी विभक्ति है?",
            sanskritSnippet: "पृथिव्याम्",
            options: ["Prathama (Nominative)", "Tritiya (Instrumental)", "Panchami (Ablative)", "Saptami (Locative)"],
            correctAnswer: "Saptami (Locative)",
            explanationEn: "पृथिव्याम् means 'on Earth', which is feminine Saptami (Locative) singular.",
            explanationHi: "'पृथिव्याम्' का अर्थ 'धरती पर' है — यह स्त्रीलिङ्ग सप्तमी एकवचन है।",
            skillTag: "Sandhi & Grammar",
          },
          {
            id: "q-sub-4",
            type: "translation",
            promptEn: "What does 'पात्रताम्' mean in 'विनयाद्याति पात्रताम्'?",
            promptHi: "'विनयाद्याति पात्रताम्' में 'पात्रताम्' का क्या अर्थ है?",
            sanskritSnippet: "पात्रताम्",
            options: ["Vessel", "Worthiness / Capability", "Danger", "Pride"],
            correctAnswer: "Worthiness / Capability",
            explanationEn: "पात्रता means deservingness or capability cultivated through humility.",
            explanationHi: "'पात्रताम्' का अर्थ 'योग्यता / पात्र होने की क्षमता' है।",
            skillTag: "Vocabulary",
          },
        ],
        answers: {
          "q-sub-1": "Water, Food, Wise Speech (Subhashitam)",
          "q-sub-2": "विनयात् + याति",
          "q-sub-3": "Panchami (Ablative)",
          "q-sub-4": "Worthiness / Capability",
        },
        evaluations: [
          {
            questionId: "q-sub-1",
            isCorrect: true,
            feedbackEn: "Correct! Water, food, and wise speech are the three true jewels.",
            feedbackHi: "सही उत्तर! जल, अन्न और सुभाषित तीन रत्न हैं।",
          },
          {
            questionId: "q-sub-2",
            isCorrect: true,
            feedbackEn: "Exact Sandhi split: विनयात् + याति.",
            feedbackHi: "सटीक सन्धि-विच्छेद: विनयात् + याति।",
          },
          {
            questionId: "q-sub-3",
            isCorrect: false,
            feedbackEn: "Not Panchami—पृथिव्याम् ('on Earth') is Saptami (Locative) singular.",
            feedbackHi: "पञ्चमी नहीं—'पृथिव्याम्' ('धरती पर') सप्तमी विभक्ति एकवचन है।",
          },
          {
            questionId: "q-sub-4",
            isCorrect: true,
            feedbackEn: "Great vocabulary recall!",
            feedbackHi: "उत्कृष्ट शब्दार्थ ज्ञान!",
          },
        ],
      },
      {
        id: "test-gita-pending",
        userId: demoUserId,
        chapterId: "chap-gita-2",
        chapterTitle: "Chapter 2: Bhagavad Gita — Sankhya Yoga (Selected Verses)",
        title: "Bhagavad Gita Ch. 2 Readiness Test",
        language: "en",
        status: "pending",
        markedDone: false,
        createdAt: isoDaysAgo(1),
        questions: [
          {
            id: "q-gita-1",
            type: "sandhi",
            promptEn: "What is the Sandhi split of 'कर्मण्येव'?",
            promptHi: "'कर्मण्येव' का सन्धि-विच्छेद क्या है?",
            sanskritSnippet: "कर्मण्येव",
            options: ["कर्मणि + एव", "कर्मन् + येव", "कर्म + ण्येव", "कर्मणा + एव"],
            correctAnswer: "कर्मणि + एव",
            explanationEn: "Yan Sandhi converts 'इ' in कर्मणि into 'य्' before 'ए', producing कर्मण्येव.",
            explanationHi: "यण् सन्धि में 'इ' के बाद भिन्न स्वर आने पर 'य्' हो जाता है: कर्मणि + एव = कर्मण्येव।",
            skillTag: "Sandhi & Grammar",
          },
          {
            id: "q-gita-2",
            type: "mcq",
            promptEn: "According to verse 2.48, what is defined as Yoga ('समत्वं योग उच्यते')?",
            promptHi: "श्लोक २.४८ के अनुसार 'योग' किसे कहा गया है?",
            sanskritSnippet: "समत्वं योग उच्यते",
            options: [
              "Physical posture alone",
              "Equanimity in success and failure",
              "Avoiding all work",
              "Chasing only results",
            ],
            correctAnswer: "Equanimity in success and failure",
            explanationEn: "सिद्ध्यसिद्ध्योः समो भूत्वा — remaining balanced in success and failure is Yoga.",
            explanationHi: "सिद्धि और असिद्धि दोनों में समान भाव रखना ही योग कहलाता है।",
            skillTag: "Comprehension",
          },
          {
            id: "q-gita-3",
            type: "grammar",
            promptEn: "Which Pratyaya (suffix) is used in 'त्यक्त्वा' and 'भूत्वा'?",
            promptHi: "'त्यक्त्वा' और 'भूत्वा' में कौन-सा प्रत्यय है?",
            sanskritSnippet: "त्यक्त्वा / भूत्वा",
            options: ["तुमुन्", "ल्यप्", "क्त्वा", "शतृ"],
            correctAnswer: "क्त्वा",
            explanationEn: "The क्त्वा suffix forms indeclinable past participles meaning 'having done X'.",
            explanationHi: "'क्त्वा' प्रत्यय पूर्वकालिक क्रिया ('करके' अर्थ में) बनाता है।",
            skillTag: "Sandhi & Grammar",
          },
        ],
        answers: {},
      },
    ],
    homework: [
      {
        id: "hw-sub-1",
        userId: demoUserId,
        chapterId: "chap-subhashitani",
        chapterTitle: "Chapter 1: Subhashitani (Wise Sanskrit Verses)",
        title: "Notebook Practice: Subhashitani Sandhi & Anvaya",
        dueDate: dateKeyDaysAgo(1),
        tasksEn: [
          "Write both Subhashitani verses neatly in Devanagari script in your notebook.",
          "Write the Pada-chheda (word split) of 'पात्रत्वाद्धनमाप्नोति'.",
          "Translate the 6-step ladder from Vidya to Sukham in English or Hindi.",
        ],
        tasksHi: [
          "दोनों सुभाषित श्लोकों को देवनागरी लिपि में साफ-सुथरा लिखें।",
          "'पात्रत्वाद्धनमाप्नोति' का पदच्छेद लिखें।",
          "विद्या से सुख तक की ६-चरणीय श्रृंखला का हिन्दी या अंग्रेजी में अनुवाद लिखें।",
        ],
        status: "checked",
        markedDone: true,
        submissionNotes: "Written in notebook and reviewed.",
        crossCheck: {
          overallScore: 92,
          status: "approved",
          summaryEn:
            "Very neat Devanagari handwriting! Your Pada-chheda was completely accurate; just remember to place the Visarga clearly on 'ततः'.",
          summaryHi:
            "बहुत सुन्दर देवनागरी लेखन! आपका पदच्छेद बिल्कुल सही था; केवल 'ततः' के विसर्ग को थोड़ा अधिक स्पष्ट लिखें।",
          itemChecks: [
            {
              questionPrompt: "Devanagari verse transcription",
              studentWorkDetected: "Both verses transcribed clearly with accurate matras",
              verdict: "correct",
              correctionEn: "Great matra and anusvara alignment.",
              correctionHi: "मात्राओं और अनुस्वार का सटीक प्रयोग।",
            },
            {
              questionPrompt: "Pada-chheda of पात्रत्वाद्धनमाप्नोति",
              studentWorkDetected: "पात्रत्वात् + धनम् + आप्नोति",
              verdict: "correct",
              correctionEn: "Spot-on Jashva Sandhi split.",
              correctionHi: "जश्त्व सन्धि का बिल्कुल सही विच्छेद।",
            },
            {
              questionPrompt: "6-step ladder translation",
              studentWorkDetected: "Vidya -> humility -> worthiness -> wealth -> dharma -> happiness",
              verdict: "partial",
              correctionEn: "Accurate sequence! Add a brief note explaining 'dharma' as righteous duty.",
              correctionHi: "क्रम सही है! 'धर्म' का अर्थ कर्तव्य/सदाचार के रूप में जोड़ें।",
            },
          ],
          checkedAt: isoDaysAgo(2),
        },
        createdAt: isoDaysAgo(4),
      },
      {
        id: "hw-gita-2",
        userId: demoUserId,
        chapterId: "chap-gita-2",
        chapterTitle: "Chapter 2: Bhagavad Gita — Sankhya Yoga (Selected Verses)",
        title: "Camera Homework: Gita 2.47 Sandhi & Meaning Sheet",
        dueDate: dateKeyDaysAgo(0),
        tasksEn: [
          "Write Shloka 2.47 ('कर्मण्येवाधिकारस्ते...') in Devanagari by hand.",
          "Break 'कर्मण्येवाधिकारस्ते' into 4 separate words.",
          "Write 2 sentences explaining what 'समत्वं योग उच्यते' means in daily study.",
        ],
        tasksHi: [
          "श्लोक २.४७ ('कर्मण्येवाधिकारस्ते...') को हाथ से देवनागरी में लिखें।",
          "'कर्मण्येवाधिकारस्ते' को ४ अलग-अलग पदों में तोड़कर लिखें।",
          "'समत्वं योग उच्यते' का दैनिक जीवन में महत्व २ वाक्यों में लिखें।",
        ],
        status: "assigned",
        markedDone: false,
        createdAt: isoDaysAgo(1),
      },
    ],
    tracker: [
      {
        id: "trk-1",
        userId: demoUserId,
        date: dateKeyDaysAgo(4),
        category: "class_attended",
        title: "Subhashitani Lesson 1 — Chanting & Meter",
        relatedId: "less-sub-1",
        chapterTitle: "Chapter 1: Subhashitani",
        completed: true,
        durationMinutes: 25,
        notes: "Practiced Anushtubh meter aloud",
        createdAt: isoDaysAgo(4),
      },
      {
        id: "trk-2",
        userId: demoUserId,
        date: dateKeyDaysAgo(3),
        category: "class_attended",
        title: "Subhashitani Lesson 2 — Sandhi Splitting",
        relatedId: "less-sub-2",
        chapterTitle: "Chapter 1: Subhashitani",
        completed: true,
        durationMinutes: 30,
        notes: "Covered Jashva Sandhi",
        createdAt: isoDaysAgo(3),
      },
      {
        id: "trk-3",
        userId: demoUserId,
        date: dateKeyDaysAgo(3),
        category: "test_done",
        title: "Subhashitani Mastery Quiz #1 (75%)",
        relatedId: "test-subhashitani-1",
        chapterTitle: "Chapter 1: Subhashitani",
        completed: true,
        createdAt: isoDaysAgo(3),
      },
      {
        id: "trk-4",
        userId: demoUserId,
        date: dateKeyDaysAgo(2),
        category: "homework_done",
        title: "Notebook Practice: Subhashitani Sandhi & Anvaya",
        relatedId: "hw-sub-1",
        chapterTitle: "Chapter 1: Subhashitani",
        completed: true,
        createdAt: isoDaysAgo(2),
      },
      {
        id: "trk-5",
        userId: demoUserId,
        date: todayKey,
        category: "class_attended",
        title: "Bhagavad Gita Ch. 2 — Lesson 1",
        relatedId: "less-gita-1",
        chapterTitle: "Chapter 2: Bhagavad Gita",
        completed: false,
        durationMinutes: 20,
        notes: "Scheduled for today",
        createdAt: isoDaysAgo(0),
      },
    ],
    notifications: [
      {
        id: "notif-1",
        userId: demoUserId,
        type: "lesson_reminder",
        titleEn: "Time to start your Sanskrit lesson!",
        titleHi: "संस्कृत पाठ शुरू करने का समय हो गया है!",
        messageEn: "Continue Lesson 3 of Subhashitani or begin Bhagavad Gita Ch. 2 with your Acharya.",
        messageHi: "सुभाषितानि का पाठ ३ जारी रखें या आचार्य के साथ भगवद्गीता अध्याय २ आरम्भ करें।",
        actionHref: "/chapters",
        read: false,
        scheduledFor: nowIso,
        createdAt: nowIso,
      },
      {
        id: "notif-2",
        userId: demoUserId,
        type: "homework_due",
        titleEn: "Camera Homework Ready for Cross-Check",
        titleHi: "गृहकार्य जाँच के लिए तैयार है",
        messageEn: "Snap a photo of your Gita 2.47 handwritten sheet so AI Acharya can cross-check your work.",
        messageHi: "गीता २.४७ के हस्तलिखित गृहकार्य की फोटो अपलोड करें ताकि आचार्य उसकी जाँच कर सकें।",
        actionHref: "/homework",
        read: false,
        scheduledFor: nowIso,
        createdAt: isoDaysAgo(0),
      },
      {
        id: "notif-3",
        userId: demoUserId,
        type: "test_ready",
        titleEn: "Gita Ch. 2 Readiness Test Waiting",
        titleHi: "गीता अध्याय २ परीक्षा प्रतीक्षारत है",
        messageEn: "Take your 3-question Sanskrit checkup to update your progress report.",
        messageHi: "अपनी प्रगति रिपोर्ट अद्यतन करने के लिए ३ प्रश्नों की संस्कृत परीक्षा दें।",
        actionHref: "/tests",
        read: false,
        scheduledFor: nowIso,
        createdAt: isoDaysAgo(1),
      },
    ],
    voiceSessions: [
      {
        id: "voice-demo-1",
        userId: demoUserId,
        chapterId: "chap-subhashitani",
        chapterTitle: "Chapter 1: Subhashitani (Wise Sanskrit Verses)",
        language: "en",
        updatedAt: isoDaysAgo(1),
        turns: [
          {
            id: "vt-1",
            role: "acharya",
            text: "Namaste! Welcome to your live Sanskrit Gurukul session. Would you like to practice pronouncing a Subhashita shloka, or ask a doubt in English or Hindi?",
            sanskritQuote: "विद्या ददाति विनयम्।",
            transliteration: "vidya dadati vinayam",
            language: "en",
            createdAt: isoDaysAgo(1),
          },
        ],
      },
    ],
  };
}
