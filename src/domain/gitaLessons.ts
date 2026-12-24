export interface GitaParagraph {
  id: string;
  verseRef: string;
  sanskritDevanagari: string;
  transliteration: string;
  wordMeaningsHi: string;
  hindiExplanation: string;
  englishTranslation: string;
}

export interface GitaLessonChapter {
  id: string;
  adhyayaNumber: number;
  totalShlokas: number;
  titleSanskrit: string;
  titleHi: string;
  titleEn: string;
  chapterOverviewHi: string;
  themeEn: string;
  paragraphs: GitaParagraph[];
}

export const BHAGAVAD_GITA_LESSONS: GitaLessonChapter[] = [
  {
    id: "gita-ch-1",
    adhyayaNumber: 1,
    totalShlokas: 47,
    titleSanskrit: "प्रथमोऽध्यायः — अर्जुनविषादयोगः",
    titleHi: "अध्याय १: अर्जुनविषाद योग",
    titleEn: "Chapter 1: Arjuna Vishada Yoga",
    chapterOverviewHi:
      "प्रथम अध्याय में कुरुक्षेत्र के युद्धक्षेत्र में दोनों सेनाओं का वर्णन है। अपने ही गुरुजनों, भाइयों और सम्बन्धियों को सामने देखकर अर्जुन मोह और शोक से व्याकुल हो जाते हैं और धनुष रख देते हैं। यहीं से श्रीकृष्ण के गीता उपदेश की पृष्ठभूमि तैयार होती है।",
    themeEn: "Setting at Kurukshetra and Arjuna's moral dilemma and grief.",
    paragraphs: [
      {
        id: "bg-1-1",
        verseRef: "श्लोक १.१",
        sanskritDevanagari:
          "धर्मक्षेत्रे कुरुक्षेत्रे समवेता युयुत्सवः।\nमामकाः पाण्डवाश्चैव किमकुर्वत सञ्जय॥",
        transliteration:
          "dharmakṣetre kurukṣetre samavetā yuyutsavaḥ |\nmāmakāḥ pāṇḍavāścaiva kim-akurvata sañjaya ||",
        wordMeaningsHi:
          "धर्मक्षेत्रे = धर्म की भूमि पर; कुरुक्षेत्रे = कुरुक्षेत्र में; समवेताः = एकत्र हुए; युयुत्सवः = युद्ध के इच्छुक; मामकाः = मेरे पुत्र (कौरव); किम् अकुर्वत = क्या किया।",
        hindiExplanation:
          "धृतराष्ट्र सञ्जय से पूछते हैं कि हे सञ्जय! धर्मभूमि कुरुक्षेत्र में युद्ध की इच्छा से एकत्र हुए मेरे पुत्रों और पाण्डु के पुत्रों ने क्या किया? यह श्लोक 'धर्मक्षेत्र' शब्द से आरम्भ होता है जो कर्तव्य और सत्य के संघर्ष का प्रतीक है।",
        englishTranslation:
          "Dhritarashtra asked: O Sanjaya, assembled on the sacred field of Kurukshetra eager to fight, what did my sons and the sons of Pandu do?",
      },
      {
        id: "bg-1-47",
        verseRef: "श्लोक १.४७",
        sanskritDevanagari:
          "एवमुक्त्वाऽर्जुनः सङ्ख्ये रथोपस्थ उपाविशत्।\nविसृज्य सशरं चापं शोकसंविग्नमानसः॥",
        transliteration:
          "evam-uktvā'rjunaḥ saṅkhye rathopastha upāviśat |\nvisṛjya saśaraṃ cāpaṃ śoka-saṃvigna-mānasaḥ ||",
        wordMeaningsHi:
          "एवम् उक्त्वा = ऐसा कहकर; सङ्ख्ये = युद्धभूमि में; रथोपस्थे = रथ के पिछले भाग में; उपाविशत् = बैठ गए; विसृज्य = छोड़कर; चापम् = धनुष।",
        hindiExplanation:
          "इस प्रकार कहकर शोक से व्याकुल मन वाले अर्जुन युद्धभूमि में बाण सहित धनुष को छोड़कर रथ पर बैठ गए। जब मनुष्य मोह और घबराहट में कर्तव्य से विमुख होता है, तब उसे सच्चे गुरु के मार्गदर्शन की आवश्यकता होती है।",
        englishTranslation:
          "Having spoken thus on the battlefield, Arjuna cast aside his bow and arrows and sank onto the chariot seat, overwhelmed with grief.",
      },
    ],
  },
  {
    id: "gita-ch-2",
    adhyayaNumber: 2,
    totalShlokas: 72,
    titleSanskrit: "द्वितीयोऽध्यायः — सांख्ययोगः",
    titleHi: "अध्याय २: सांख्ययोग (आत्मज्ञान एवं कर्मयोग)",
    titleEn: "Chapter 2: Sankhya Yoga",
    chapterOverviewHi:
      "द्वितीय अध्याय सम्पूर्ण गीता का सार है। इसमें श्रीकृष्ण आत्मा की अमरता, स्वधर्म का पालन, निष्काम कर्म (कर्मण्येवाधिकारस्ते) और सुख-दुःख में समभाव रखने वाले स्थितप्रज्ञ के लक्षण समझाते हैं।",
    themeEn: "Immortality of the self, Karma Yoga, and steady wisdom (Sthitaprajna).",
    paragraphs: [
      {
        id: "bg-2-20",
        verseRef: "श्लोक २.२०",
        sanskritDevanagari:
          "न जायते म्रियते वा कदाचिन्नायं भूत्वा भविता वा न भूयः।\nअजो नित्यः शाश्वतोऽयं पुराणो न हन्यते हन्यमाने शरीरे॥",
        transliteration:
          "na jāyate mriyate vā kadācin nāyaṃ bhūtvā bhavitā vā na bhūyaḥ |\najo nityaḥ śāśvato'yaṃ purāṇo na hanyate hanyamāne śarīre ||",
        wordMeaningsHi:
          "न जायते = जन्म नहीं लेता; म्रियते = मरता है; अजः = अजन्मा; नित्यः = सदा रहने वाला; शाश्वतः = अविनाशी; पुराणः = सनातन।",
        hindiExplanation:
          "आत्मा न कभी जन्म लेती है और न कभी मरती है। यह अजन्मा, नित्य, शाश्वत और सनातन है। शरीर के नष्ट होने पर भी आत्मा का नाश कभी नहीं होता। अतः साधक को निर्भय होकर कर्तव्य निभाना चाहिए।",
        englishTranslation:
          "The soul is never born nor dies; unborn, eternal, and ancient, it is not slain when the body is slain.",
      },
      {
        id: "bg-2-47",
        verseRef: "श्लोक २.४७",
        sanskritDevanagari:
          "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।\nमा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि॥",
        transliteration:
          "karmaṇy-evādhikāras-te mā phaleṣu kadācana |\nmā karma-phala-hetur-bhūr-mā te saṅgo'stv-akarmaṇi ||",
        wordMeaningsHi:
          "कर्मणि एव = केवल कर्म में ही; अधिकारः ते = तुम्हारा अधिकार है; मा फलेषु = फलों में नहीं; अकर्मणि = आलस्य में।",
        hindiExplanation:
          "तुम्हारा अधिकार केवल श्रेष्ठ कर्म करने में है, उसके फल पर कभी नहीं। न तो फल के लोभ से कर्म करो और न आलस्य में पड़कर कर्म करना छोड़ो। अध्ययन और जीवन में पूरा ध्यान परिश्रम पर रखें।",
        englishTranslation:
          "You have a right to action alone, never to its fruits. Do not be motivated by the results, nor attached to inaction.",
      },
      {
        id: "bg-2-48",
        verseRef: "श्लोक २.४८",
        sanskritDevanagari:
          "योगस्थः कुरु कर्माणि सङ्गं त्यक्त्वा धनञ्जय।\nसिद्ध्यसिद्ध्योः समो भूत्वा समत्वं योग उच्यते॥",
        transliteration:
          "yogasthaḥ kuru karmāṇi saṅgaṃ tyaktvā dhanañjaya |\nsiddhy-asiddhyoḥ samo bhūtvā samatvaṃ yoga ucyate ||",
        wordMeaningsHi:
          "योगस्थः = योग में स्थित; सङ्गम् त्यक्त्वा = आसक्ति छोड़कर; सिद्ध्यसिद्ध्योः = सफलता-असफलता में; समत्वम् = समभाव।",
        hindiExplanation:
          "आसक्ति त्यागकर योग में स्थित होकर कर्म करो। सफलता और असफलता दोनों में मन को शान्त और समान रखो—मन की यही समता योग कहलाती है।",
        englishTranslation:
          "Perform actions steadfast in Yoga, abandoning attachment and remaining balanced in success and failure; equanimity is Yoga.",
      },
    ],
  },
  {
    id: "gita-ch-3",
    adhyayaNumber: 3,
    totalShlokas: 43,
    titleSanskrit: "तृतीयोऽध्यायः — कर्मयोगः",
    titleHi: "अध्याय ३: कर्मयोग",
    titleEn: "Chapter 3: Karma Yoga",
    chapterOverviewHi:
      "तृतीय अध्याय में श्रीकृष्ण समझाते हैं कि कोई भी व्यक्ति एक क्षण भी कर्म किए बिना नहीं रह सकता। लोककल्याण और कर्तव्य-निष्ठा के लिए निस्वार्थ कर्म करना आलस्य से कहीं श्रेष्ठ है।",
    themeEn: "Selfless duty, discipline, and leading by example.",
    paragraphs: [
      {
        id: "bg-3-8",
        verseRef: "श्लोक ३.८",
        sanskritDevanagari:
          "नियतं कुरु कर्म त्वं कर्म ज्यायो ह्यकर्मणः।\nशरीरयात्रापि च ते न प्रसिद्ध्येदकर्मणः॥",
        transliteration:
          "niyataṃ kuru karma tvaṃ karma jyāyo hy-akarmaṇaḥ |\nśarīra-yātrāpi ca te na prasiddhyed-akarmaṇaḥ ||",
        wordMeaningsHi:
          "नियतम् = निर्धारित कर्तव्य; ज्यायः = श्रेष्ठ; अकर्मणः = कर्म न करने की अपेक्षा; शरीरयात्रा = जीवन निर्वाह।",
        hindiExplanation:
          "अपने निर्धारित कर्तव्य कर्म को निरन्तर करो, क्योंकि कर्म न करने से कर्म करना सदा श्रेष्ठ है। बिना कर्म के तो शरीर का सामान्य निर्वाह भी सम्भव नहीं।",
        englishTranslation:
          "Perform your prescribed duty, for action is superior to inaction; without action, even maintaining the body is impossible.",
      },
      {
        id: "bg-3-21",
        verseRef: "श्लोक ३.२१",
        sanskritDevanagari:
          "यद्यदाचरति श्रेष्ठस्तत्तदेवेतरो जनः।\nस यत्प्रमाणं कुरुते लोकस्तदनुवर्तते॥",
        transliteration:
          "yad-yad-ācarati śreṣṭhas-tat-tad-evetaro janaḥ |\nsa yat-pramāṇaṃ kurute lokas-tad-anuvartate ||",
        wordMeaningsHi:
          "श्रेष्ठः = उत्तम पुरुष; यत् आचरति = जैसा आचरण करता है; लोकः = समाज; अनुवर्तते = अनुसरण करता है।",
        hindiExplanation:
          "श्रेष्ठ व्यक्ति जैसा आचरण करते हैं, अन्य लोग भी वैसा ही करते हैं। वे अपने कर्म से जो आदर्श स्थापित करते हैं, सारा समाज उसी का अनुसरण करता है।",
        englishTranslation:
          "Whatever a noble person does, others follow; whatever standard they set, the world pursues.",
      },
    ],
  },
  {
    id: "gita-ch-4",
    adhyayaNumber: 4,
    totalShlokas: 42,
    titleSanskrit: "चतुर्थोऽध्यायः — ज्ञानकर्मसंन्यासयोगः",
    titleHi: "अध्याय ४: ज्ञान-कर्म-संन्यास योग",
    titleEn: "Chapter 4: Jnana Karma Sanyasa Yoga",
    chapterOverviewHi:
      "चतुर्थ अध्याय में भगवान कर्म के रहस्य, धर्म की रक्षा हेतु अवतार, और इस संसार में ज्ञान की पवित्रता तथा श्रद्धा के महत्व का वर्णन करते हैं।",
    themeEn: "Divine wisdom, protecting righteousness, and the purifying power of knowledge.",
    paragraphs: [
      {
        id: "bg-4-7",
        verseRef: "श्लोक ४.७",
        sanskritDevanagari:
          "यदा यदा हि धर्मस्य ग्लानिर्भवति भारत।\nअभ्युत्थानमधर्मस्य तदात्मानं सृजाम्यहम्॥",
        transliteration:
          "yadā yadā hi dharmasya glānir-bhavati bhārata |\nabhyutthānam-adharmasya tadātmānaṃ sṛjāmy-aham ||",
        wordMeaningsHi:
          "यदा यदा = जब-जब; धर्मस्य ग्लानिः = धर्म की हानि; अधर्मस्य अभ्युत्थानम् = अधर्म की वृद्धि; तदा = तब।",
        hindiExplanation:
          "हे भारत! जब-जब धर्म की हानि होती है और अधर्म बढ़ने लगता है, तब-तब मैं धर्म की स्थापना और सज्जनों की रक्षा के लिए स्वयं प्रकट होता हूँ।",
        englishTranslation:
          "Whenever righteousness declines and unrighteousness rises, O Arjuna, I manifest Myself.",
      },
      {
        id: "bg-4-38",
        verseRef: "श्लोक ४.३८–३९",
        sanskritDevanagari:
          "न हि ज्ञानेन सदृशं पवित्रमिह विद्यते।\nश्रद्धावाँल्लभते ज्ञानं तत्परः संयतेन्द्रियः॥",
        transliteration:
          "na hi jñānena sadṛśaṃ pavitram-iha vidyate |\nśraddhāvāl-labhate jñānaṃ tatparaḥ saṃyatendriyaḥ ||",
        wordMeaningsHi:
          "ज्ञानेन सदृशम् = ज्ञान के समान; पवित्रम् = शुद्ध; श्रद्धावान् = श्रद्धा रखने वाला; तत्परः = एकाग्र।",
        hindiExplanation:
          "इस संसार में ज्ञान के समान पवित्र कुछ भी नहीं है। जो विद्यार्थी श्रद्धावान्, एकाग्र और संयमित है, वही सच्चा ज्ञान और परम शान्ति प्राप्त करता है।",
        englishTranslation:
          "Nothing in this world purifies like wisdom; one who has faith, dedication, and self-control attains it.",
      },
    ],
  },
  {
    id: "gita-ch-5",
    adhyayaNumber: 5,
    totalShlokas: 29,
    titleSanskrit: "पञ्चमोऽध्यायः — कर्मसंन्यासयोगः",
    titleHi: "अध्याय ५: कर्मसंन्यास योग",
    titleEn: "Chapter 5: Karma Sanyasa Yoga",
    chapterOverviewHi:
      "पञ्चम अध्याय में बाहरी त्याग (संन्यास) और निस्वार्थ कर्मयोग की एकता बताई गई है। सच्चा ज्ञानी सभी प्राणियों में समदृष्टि रखता है और भीतर से सदा शान्त रहता है।",
    themeEn: "Inner renunciation while acting selflessly with equal vision.",
    paragraphs: [
      {
        id: "bg-5-10",
        verseRef: "श्लोक ५.१०",
        sanskritDevanagari:
          "ब्रह्मण्याधाय कर्माणि सङ्गं त्यक्त्वा करोति यः।\nलिप्यते न स पापेन पद्मपत्रमिवाम्भसा॥",
        transliteration:
          "brahmaṇy-ādhāya karmāṇi saṅgaṃ tyaktvā karoti yaḥ |\nlipyate na sa pāpena padma-patram-ivāmbhasā ||",
        wordMeaningsHi:
          "ब्रह्मणि आधाय = ईश्वर को समर्पित कर; सङ्गम् त्यक्त्वा = मोह त्यागकर; न लिप्यते = लिप्त नहीं होता; पद्मपत्रम् इव अम्भसा = जैसे कमल का पत्ता जल से।",
        hindiExplanation:
          "जो व्यक्ति आसक्ति छोड़कर सभी कर्म ईश्वर को समर्पित करते हुए करता है, वह संसार के दोषों से उसी प्रकार अछूता रहता है जैसे कमल का पत्ता पानी में रहकर भी उससे भीगता नहीं।",
        englishTranslation:
          "One who performs actions dedicating them to the Divine, free from attachment, is untouched by taint just as a lotus leaf is untouched by water.",
      },
      {
        id: "bg-5-18",
        verseRef: "श्लोक ५.१८",
        sanskritDevanagari:
          "विद्याविनयसम्पन्ने ब्राह्मणे गवि हस्तिनि।\nशुनि चैव श्वपाके च पण्डिताः समदर्शिनः॥",
        transliteration:
          "vidyā-vinaya-sampanne brāhmaṇe gavi hastini |\nśuni caiva śvapāke ca paṇḍitāḥ samadarśinaḥ ||",
        wordMeaningsHi:
          "विद्याविनयसम्पन्ने = विद्या और विनम्रता से युक्त; गवि = गाय में; हस्तिनि = हाथी में; पण्डिताः = ज्ञानीजन; समदर्शिनः = समान दृष्टि रखने वाले।",
        hindiExplanation:
          "सच्चे ज्ञानीजन विद्या-विनययुक्त विद्वान, गाय, हाथी, कुत्ते तथा किसी भी व्यक्ति—सबमें एक ही परम चेतना का दर्शन करते हैं और किसी से भेदभाव नहीं रखते।",
        englishTranslation:
          "True sages look with equal vision upon a learned humble scholar, a cow, an elephant, a dog, and an outcaste alike.",
      },
    ],
  },
  {
    id: "gita-ch-6",
    adhyayaNumber: 6,
    totalShlokas: 47,
    titleSanskrit: "षष्ठोऽध्यायः — आत्मसंयमयोगः",
    titleHi: "अध्याय ६: आत्मसंयम योग (ध्यानयोग)",
    titleEn: "Chapter 6: Dhyana Yoga",
    chapterOverviewHi:
      "षष्ठ अध्याय ध्यान, आत्म-नियन्त्रण और मन की शान्ति का विज्ञान सिखाता है। इसमें बताया गया है कि निरन्तर अभ्यास और वैराग्य से चञ्चल मन को मित्र बनाया जा सकता है।",
    themeEn: "Self-mastery, meditation, and turning the mind into a friend.",
    paragraphs: [
      {
        id: "bg-6-5",
        verseRef: "श्लोक ६.५",
        sanskritDevanagari:
          "उद्धरेदात्मनात्मानं नात्मानमवसादयेत्।\nआत्मैव ह्यात्मनो बन्धुरात्मैव रिपुरात्मनः॥",
        transliteration:
          "uddhared-ātmanātmānaṃ nātmānam-avasādayet |\nātmaiva hy-ātmano bandhur-ātmaiva ripur-ātmanaḥ ||",
        wordMeaningsHi:
          "उद्धरेत् = ऊपर उठाए; न अवसादयेत् = निराश न करे; बन्धुः = मित्र; रिपुः = शत्रु।",
        hindiExplanation:
          "मनुष्य को अपने प्रयत्न से स्वयं का उत्थान करना चाहिए, कभी स्वयं को कमजोर या निराश न समझे। आपका मन ही आपका सबसे बड़ा मित्र है और अनियन्त्रित होने पर शत्रु भी।",
        englishTranslation:
          "Elevate yourself through your own effort and never discourage yourself; the mind is your best friend and can also be your enemy.",
      },
      {
        id: "bg-6-35",
        verseRef: "श्लोक ६.३५",
        sanskritDevanagari:
          "असंशयं महाबाहो मनो दुर्निग्रहं चलम्।\nअभ्यासेन तु कौन्तेय वैराग्येण च गृह्यते॥",
        transliteration:
          "asaṃśayaṃ mahābāho mano durnigrahaṃ calam |\nabhyāsena tu kaunteya vairāgyeṇa ca gṛhyate ||",
        wordMeaningsHi:
          "दुर्निग्रहम् = कठिनता से वश में आने वाला; चलम् = चञ्चल; अभ्यासेन = निरन्तर अभ्यास से; वैराग्येण = संयम से।",
        hindiExplanation:
          "निस्सन्देह मन अत्यन्त चञ्चल है, किन्तु रोज़ के शान्त अभ्यास और व्यर्थ के भटकाव के त्याग से इसे पूरी तरह वश में किया जा सकता है।",
        englishTranslation:
          "Though the mind is restless and hard to control, it can be mastered through steady practice and detachment.",
      },
    ],
  },
  {
    id: "gita-ch-7",
    adhyayaNumber: 7,
    totalShlokas: 30,
    titleSanskrit: "सप्तमोऽध्यायः — ज्ञानविज्ञानयोगः",
    titleHi: "अध्याय ७: ज्ञान-विज्ञान योग",
    titleEn: "Chapter 7: Jnana Vijnana Yoga",
    chapterOverviewHi:
      "सप्तम अध्याय में परमात्मा की परा और अपरा प्रकृति का वर्णन है। श्रीकृष्ण समझाते हैं कि जैसे धागे में मणियाँ पिरोई होती हैं, वैसे ही सम्पूर्ण सृष्टि एक ही सत्य में पिरोई है।",
    themeEn: "Knowing the Divine as the unifying thread behind all nature.",
    paragraphs: [
      {
        id: "bg-7-7",
        verseRef: "श्लोक ७.७",
        sanskritDevanagari:
          "मत्तः परतरं नान्यत्किञ्चिदस्ति धनञ्जय।\nमयि सर्वमिदं प्रोतं सूत्रे मणिगणा इव॥",
        transliteration:
          "mattaḥ parataraṃ nānyat-kiñcid-asti dhanañjaya |\nmayi sarvam-idaṃ protaṃ sūtre maṇigaṇā iva ||",
        wordMeaningsHi:
          "मत्तः परतरम् = मुझसे श्रेष्ठ; न अन्यत् = कोई अन्य नहीं; प्रोतम् = पिरोया हुआ; सूत्रे मणिगणाः इव = धागे में मोतियों के समान।",
        hindiExplanation:
          "हे धनञ्जय! मुझसे परे कोई अन्य परम सत्य नहीं है। यह सम्पूर्ण दृश्य जगत मुझमें ठीक उसी तरह पिरोया हुआ है जैसे एक सूत्र (धागे) में अनेक मोती पिरोए रहते हैं।",
        englishTranslation:
          "There is nothing higher than Me, O Arjuna. All this universe is strung upon Me like clusters of pearls on a thread.",
      },
    ],
  },
  {
    id: "gita-ch-8",
    adhyayaNumber: 8,
    totalShlokas: 28,
    titleSanskrit: "अष्टमोऽध्यायः — अक्षरब्रह्मयोगः",
    titleHi: "अध्याय ८: अक्षरब्रह्म योग",
    titleEn: "Chapter 8: Akshara Brahma Yoga",
    chapterOverviewHi:
      "अष्टम अध्याय में 'अक्षर' (अविनाशी ब्रह्म), प्राण-संयम, ॐ (ओंकार) के स्मरण और निरन्तर स्मृति के महत्व का वर्णन है।",
    themeEn: "The imperishable Absolute, meditating on Om, and steady remembrance.",
    paragraphs: [
      {
        id: "bg-8-7",
        verseRef: "श्लोक ८.७",
        sanskritDevanagari:
          "तस्मात्सर्वेषु कालेषु मामनुस्मर युध्य च।\nमय्यर्पितमनोबुद्धिर्मामेवैष्यस्यसंशयम्॥",
        transliteration:
          "tasmāt-sarveṣu kāleṣu mām-anusmara yudhya ca |\nmayy-arpita-mano-buddhir-mām-evaiṣyasy-asaṃśayam ||",
        wordMeaningsHi:
          "सर्वेषु कालेषु = हर समय; माम् अनुस्मर = मेरा स्मरण करो; युध्य च = अपना कर्तव्य निभाओ; मयि अर्पित मनोबुद्धिः = मन-बुद्धि समर्पित करके।",
        hindiExplanation:
          "इसलिए हर समय शान्त भाव से सत्य का स्मरण करते रहो और साथ ही अपना कर्तव्य कर्म भी निष्ठा से करो। ईश्वर में मन-बुद्धि लगाने से लक्ष्य निस्सन्देह प्राप्त होता है।",
        englishTranslation:
          "Therefore, remember Me at all times and fulfill your duty; with mind and intellect offered to Me, you shall surely attain Me.",
      },
    ],
  },
  {
    id: "gita-ch-9",
    adhyayaNumber: 9,
    totalShlokas: 34,
    titleSanskrit: "नवमोऽध्यायः — राजविद्याराजगुह्ययोगः",
    titleHi: "अध्याय ९: राजविद्या-राजगुह्य योग",
    titleEn: "Chapter 9: Raja Vidya Raja Guhya Yoga",
    chapterOverviewHi:
      "नवम अध्याय भक्ति और समर्पण की सरलता बताता है। भगवान कहते हैं कि प्रेम और शुद्ध हृदय से अर्पित एक पत्ता, फूल या जल भी वे प्रसन्नता से स्वीकार करते हैं।",
    themeEn: "The royal wisdom of pure devotion offered with a sincere heart.",
    paragraphs: [
      {
        id: "bg-9-26",
        verseRef: "श्लोक ९.२६",
        sanskritDevanagari:
          "पत्रं पुष्पं फलं तोयं यो मे भक्त्या प्रयच्छति।\nतदहं भक्त्युपहृतमश्नामि प्रयतात्मनः॥",
        transliteration:
          "patraṃ puṣpaṃ phalaṃ toyaṃ yo me bhaktyā prayacchati |\ntad-ahaṃ bhakty-upahṛtam-aśnāmi prayatātmanaḥ ||",
        wordMeaningsHi:
          "पत्रम् = पत्ता; पुष्पम् = फूल; फलम् = फल; तोयम् = जल; भक्त्या = प्रेमपूर्वक; प्रयतात्मनः = शुद्ध हृदय वाले का।",
        hindiExplanation:
          "जो कोई शुद्ध मन वाला भक्त मुझे प्रेमपूर्वक एक पत्ता, फूल, फल या थोड़ा-सा जल भी अर्पित करता है, उसकी उस प्रेम-भरी भेंट को मैं सहर्ष स्वीकार करता हूँ। आडम्बर नहीं, भाव की शुद्धता मुख्य है।",
        englishTranslation:
          "Whoever offers Me with devotion a leaf, a flower, a fruit, or water—that offering of love from a pure heart I gladly accept.",
      },
    ],
  },
  {
    id: "gita-ch-10",
    adhyayaNumber: 10,
    totalShlokas: 42,
    titleSanskrit: "दशमोऽध्यायः — विभूतियोगः",
    titleHi: "अध्याय १०: विभूति योग",
    titleEn: "Chapter 10: Vibhuti Yoga",
    chapterOverviewHi:
      "दशम अध्याय में श्रीकृष्ण प्रकृति, विद्या, कला और सम्पूर्ण सृष्टि में व्याप्त अपनी श्रेष्ठ विभूतियों (ऐश्वर्यों) का वर्णन करते हैं—जहाँ भी कोई गुण, सौन्दर्य या प्रतिभा है, वह दिव्यता का ही अंश है।",
    themeEn: "Recognizing the Divine brilliance in all excellence and nature.",
    paragraphs: [
      {
        id: "bg-10-41",
        verseRef: "श्लोक १०.४१",
        sanskritDevanagari:
          "यद्यद्विभूतिमत्सत्त्वं श्रीमदूर्जितमेव वा।\nतत्तदेवावगच्छ त्वं मम तेजोऽंशसम्भवम्॥",
        transliteration:
          "yad-yad-vibhūtimat-sattvaṃ śrīmad-ūrjitam-eva vā |\ntat-tad-evāvagaccha tvaṃ mama tejo'ṃśa-sambhavam ||",
        wordMeaningsHi:
          "यत् यत् = जो-जो; विभूतिमत् = ऐश्वर्ययुक्त; श्रीमत् = शोभायुक्त; ऊर्जितम् = शक्तिशाली; तेजोऽंशसम्भवम् = मेरे तेज के अंश से उत्पन्न।",
        hindiExplanation:
          "संसार में जो कुछ भी श्रेष्ठ, सुन्दर, शोभायमान या ऊर्जावान दिखाई देता है, उस सबको तुम मेरे ही तेज के एक अंश से उत्पन्न हुआ समझो। यह दृष्टि हर वस्तु के प्रति सम्मान सिखाती है।",
        englishTranslation:
          "Whatever being possesses splendor, beauty, or strength—know that every such excellence springs from a spark of My glory.",
      },
    ],
  },
  {
    id: "gita-ch-11",
    adhyayaNumber: 11,
    totalShlokas: 55,
    titleSanskrit: "एकादशोऽध्यायः — विश्वरूपदर्शनयोगः",
    titleHi: "अध्याय ११: विश्वरूपदर्शन योग",
    titleEn: "Chapter 11: Vishwarupa Darshana Yoga",
    chapterOverviewHi:
      "एकादश अध्याय में श्रीकृष्ण अर्जुन को दिव्य दृष्टि देकर अपने विराट विश्वरूप के दर्शन कराते हैं, जिसमें सम्पूर्ण ब्रह्माण्ड, समय और सृष्टि समाहित दिखाई देती है।",
    themeEn: "The awe-inspiring cosmic vision of the universal form.",
    paragraphs: [
      {
        id: "bg-11-55",
        verseRef: "श्लोक ११.५५",
        sanskritDevanagari:
          "मत्कर्मकृन्मत्परमो मद्भक्तः सङ्गवर्जितः।\nनिर्वैरः सर्वभूतेषु यः स मामेति पाण्डव॥",
        transliteration:
          "mat-karma-kṛn-mat-paramo mad-bhaktaḥ saṅga-varjitaḥ |\nnirvairaḥ sarva-bhūteṣu yaḥ sa mām-eti pāṇḍava ||",
        wordMeaningsHi:
          "मत्कर्मकृत् = श्रेष्ठ कर्तव्य करने वाला; सङ्गवर्जितः = आसक्ति से रहित; निर्वैरः = किसी से शत्रुता न रखने वाला; सर्वभूतेषु = सभी प्राणियों में।",
        hindiExplanation:
          "हे पाण्डव! जो अपने सभी कर्तव्य निष्ठा से करता है, मोह से मुक्त है और किसी भी प्राणी के प्रति वैर-भाव नहीं रखता, वही परम सत्य को प्राप्त करता है।",
        englishTranslation:
          "One who works for the highest good, is free from attachment, and bears no enmity toward any creature attains Me, O Arjuna.",
      },
    ],
  },
  {
    id: "gita-ch-12",
    adhyayaNumber: 12,
    totalShlokas: 20,
    titleSanskrit: "द्वादशोऽध्यायः — भक्तियोगः",
    titleHi: "अध्याय १२: भक्तियोग",
    titleEn: "Chapter 12: Bhakti Yoga",
    chapterOverviewHi:
      "द्वादश अध्याय गीता के सबसे मधुर अध्यायों में से एक है। इसमें करुणा, मित्रता, क्षमा, अहङ्कार-शून्यता और मानसिक सन्तुलन जैसे मानवीय सद्गुणों का सुन्दर वर्णन है।",
    themeEn: "Devotion expressed through compassion, forgiveness, and inner peace.",
    paragraphs: [
      {
        id: "bg-12-13",
        verseRef: "श्लोक १२.१३–१४",
        sanskritDevanagari:
          "अद्वेष्टा सर्वभूतानां मैत्रः करुण एव च।\nनिर्ममो निरहङ्कारः समदुःखसुखः क्षमी॥",
        transliteration:
          "adveṣṭā sarva-bhūtānāṃ maitraḥ karuṇa eva ca |\nnirmamo nirahaṅkāraḥ sama-duḥkha-sukhaḥ kṣamī ||",
        wordMeaningsHi:
          "अद्वेष्टा = द्वेष से रहित; मैत्रः = मित्रभाव वाला; करुणः = दयालु; निर्ममः = मोह रहित; निरहङ्कारः = अहङ्कार रहित; क्षमी = क्षमाशील।",
        hindiExplanation:
          "जो किसी से द्वेष नहीं रखता, सबका मित्र और दयालु है, जो 'मैं और मेरा' के अहङ्कार से मुक्त है, सुख-दुःख में शान्त और क्षमाशील रहता है—ऐसा संतुष्ट साधक मुझे अत्यन्त प्रिय है।",
        englishTranslation:
          "Free from malice toward all beings, friendly and compassionate, humble, balanced in joy and sorrow, and forgiving—such a serene devotee is dear to Me.",
      },
    ],
  },
  {
    id: "gita-ch-13",
    adhyayaNumber: 13,
    totalShlokas: 35,
    titleSanskrit: "त्रयोदशोऽध्यायः — क्षेत्रक्षेत्रज्ञविभागयोगः",
    titleHi: "अध्याय १३: क्षेत्र-क्षेत्रज्ञ विभाग योग",
    titleEn: "Chapter 13: Kshetra Kshetrajna Vibhaga Yoga",
    chapterOverviewHi:
      "तेरहवें अध्याय में शरीर को 'क्षेत्र' और उसे जानने वाली चेतना को 'क्षेत्रज्ञ' कहा गया है। साथ ही विनम्रता, अहिंसा, सरलता और धैर्य को सच्चे ज्ञान के लक्षण बताया गया है।",
    themeEn: "Distinguishing the body (field) from the conscious knower within.",
    paragraphs: [
      {
        id: "bg-13-8",
        verseRef: "श्लोक १३.८",
        sanskritDevanagari:
          "अमानित्वमदम्भित्वमहिंसा क्षान्तिरार्जवम्।\nआचार्योपासनं शौचं स्थैर्यमात्मविनिग्रहः॥",
        transliteration:
          "amānitvam-adambhitvam-ahiṃsā kṣāntir-ārjavam |\nācāryopāsanaṃ śaucaṃ sthairyam-ātma-vinigrahaḥ ||",
        wordMeaningsHi:
          "अमानित्वम् = घमण्ड न होना; अदम्भित्वम् = दिखावा न करना; अहिंसा = किसी को पीड़ा न देना; क्षान्तिः = सहनशीलता; आर्जवम् = सरलता; आचार्योपासनम् = गुरु का सम्मान।",
        hindiExplanation:
          "विनम्रता, दिखावे से दूर रहना, अहिंसा, क्षमा, सरल स्वभाव, गुरुजनों की सेवा-सम्मान, मन-तन की स्वच्छता, स्थिरता और आत्म-संयम—यही सच्चे ज्ञान के गुण हैं।",
        englishTranslation:
          "Humility, sincerity, non-violence, patience, uprightness, reverence for one's teacher, purity, steadiness, and self-restraint—these constitute true wisdom.",
      },
    ],
  },
  {
    id: "gita-ch-14",
    adhyayaNumber: 14,
    totalShlokas: 27,
    titleSanskrit: "चतुर्दशोऽध्यायः — गुणत्रयविभागयोगः",
    titleHi: "अध्याय १४: गुणत्रय विभाग योग",
    titleEn: "Chapter 14: Gunatraya Vibhaga Yoga",
    chapterOverviewHi:
      "चौदहवें अध्याय में प्रकृति के तीन गुणों—सत्त्व (प्रकाश और शान्ति), रजस् (चञ्चलता और इच्छा) तथा तमस् (आलस्य और अज्ञान)—का स्पष्ट विश्लेषण है।",
    themeEn: "Understanding the three Gunas (Sattva, Rajas, Tamas) and rising above them.",
    paragraphs: [
      {
        id: "bg-14-6",
        verseRef: "श्लोक १४.६",
        sanskritDevanagari:
          "तत्र सत्त्वं निर्मलत्वात्प्रकाशकमनामयम्।\nसुखसङ्गेन बध्नाति ज्ञानसङ्गेन चानघ॥",
        transliteration:
          "tatra sattvaṃ nirmalatvāt-prakāśakam-anāmayam |\nsukha-saṅgena badhnāti jñāna-saṅgena cānagha ||",
        wordMeaningsHi:
          "सत्त्वम् = सत्त्वगुण; निर्मलत्वात् = शुद्ध होने से; प्रकाशकम् = ज्ञान का प्रकाश देने वाला; अनामयम् = निर्दोष और शान्त।",
        hindiExplanation:
          "तीनों गुणों में सत्त्वगुण अत्यन्त निर्मल, ज्ञान को प्रकाशित करने वाला और शान्ति प्रदान करने वाला है। विद्यार्थी को सात्त्विक दिनचर्या और स्वच्छ विचारों को अपनाना चाहिए।",
        englishTranslation:
          "Among these, Sattva, being pure, is luminous and serene; it brings clarity of knowledge and peaceful well-being.",
      },
    ],
  },
  {
    id: "gita-ch-15",
    adhyayaNumber: 15,
    totalShlokas: 20,
    titleSanskrit: "पञ्चदशोऽध्यायः — पुरुषोत्तमयोगः",
    titleHi: "अध्याय १५: पुरुषोत्तम योग",
    titleEn: "Chapter 15: Purushottama Yoga",
    chapterOverviewHi:
      "पन्द्रहवें अध्याय में संसार को उल्टे अश्वत्थ वृक्ष के रूप में समझाया गया है और बताया गया है कि परमात्मा प्रत्येक जीव के हृदय में स्थित होकर स्मृति, ज्ञान और विवेक प्रदान करते हैं।",
    themeEn: "The cosmic tree and the supreme indwelling presence in every heart.",
    paragraphs: [
      {
        id: "bg-15-15",
        verseRef: "श्लोक १५.१५",
        sanskritDevanagari:
          "सर्वस्य चाहं हृदि सन्निविष्टो मत्तः स्मृतिर्ज्ञानमपोहनं च।\nवेदैश्च सर्वैरहमेव वेद्यो वेदान्तकृद्वेदविदेव चाहम्॥",
        transliteration:
          "sarvasya cāhaṃ hṛdi sanniviṣṭo mattaḥ smṛtir-jñānam-apohanaṃ ca |\nvedaiś-ca sarvair-aham-eva vedyo vedāntakṛd-vedavid-eva cāham ||",
        wordMeaningsHi:
          "सर्वस्य हृदि = सबके हृदय में; सन्निविष्टः = विराजमान; मत्तः = मुझसे ही; स्मृतिः = याददाश्त; ज्ञानम् = बोध; अपोहनम् = संशय दूर होना।",
        hindiExplanation:
          "मैं प्रत्येक प्राणी के हृदय में स्थित हूँ; मुझसे ही स्मरण शक्ति, ज्ञान और सन्देहों का निवारण होता है। सभी वेदों और शास्त्रों का अन्तिम लक्ष्य इसी आन्तरिक सत्य को जानना है।",
        englishTranslation:
          "I am seated in the hearts of all; from Me come memory, knowledge, and the clearing of doubts.",
      },
    ],
  },
  {
    id: "gita-ch-16",
    adhyayaNumber: 16,
    totalShlokas: 24,
    titleSanskrit: "षोडशोऽध्यायः — दैवासुरसम्पद्विभागयोगः",
    titleHi: "अध्याय १६: दैवासुर-सम्पद् विभाग योग",
    titleEn: "Chapter 16: Daivasura Sampad Vibhaga Yoga",
    chapterOverviewHi:
      "सोलहवें अध्याय में दैवी गुणों (निर्भयता, सत्य, दया, दान, स्वाध्याय) और आसुरी वृत्तियों (क्रोध, लोभ, अभिमान) का अन्तर समझाया गया है ताकि हम अच्छे संस्कार चुन सकें।",
    themeEn: "Cultivating noble virtues (fearlessness, truth, study) over ego and anger.",
    paragraphs: [
      {
        id: "bg-16-1",
        verseRef: "श्लोक १६.१–२",
        sanskritDevanagari:
          "अभयं सत्त्वसंशुद्धिर्ज्ञानयोगव्यवस्थितिः।\nअहिंसा सत्यमक्रोधस्त्यागः शान्तिरपैशुनम्॥",
        transliteration:
          "abhayaṃ sattva-saṃśuddhir-jñāna-yoga-vyavasthitiḥ |\nahiṃsā satyam-akrodhas-tyāgaḥ śāntir-apaiśunam ||",
        wordMeaningsHi:
          "अभयम् = निडरता; सत्त्वसंशुद्धिः = मन की पवित्रता; अहिंसा = दया; सत्यम् = सच बोलना; अक्रोधः = क्रोध न करना; शान्तिः = शान्त स्वभाव; अपैशुनम् = किसी की निन्दा न करना।",
        hindiExplanation:
          "निर्भयता, अन्तःकरण की शुद्धता, ज्ञान की साधना, अहिंसा, सत्य, क्रोध न करना, त्याग, शान्ति और दूसरों की चुगली या निन्दा न करना—ये सब दैवी और श्रेष्ठ गुण हैं।",
        englishTranslation:
          "Fearlessness, purity of heart, steadfastness in knowledge, non-violence, truthfulness, freedom from anger, peace, and avoiding slander—these are divine virtues.",
      },
    ],
  },
  {
    id: "gita-ch-17",
    adhyayaNumber: 17,
    totalShlokas: 28,
    titleSanskrit: "सप्तदशोऽध्यायः — श्रद्धात्रयविभागयोगः",
    titleHi: "अध्याय १७: श्रद्धात्रय विभाग योग",
    titleEn: "Chapter 17: Shraddhatraya Vibhaga Yoga",
    chapterOverviewHi:
      "सत्रहवें अध्याय में तीन प्रकार की श्रद्धा, भोजन, यज्ञ और वाणी के तप का वर्णन है—मधुर, सत्य, हितकारी और शान्त वाणी बोलना ही वाणी का तप कहलाता है।",
    themeEn: "The discipline of gentle, truthful speech and wholesome habits.",
    paragraphs: [
      {
        id: "bg-17-15",
        verseRef: "श्लोक १७.१५",
        sanskritDevanagari:
          "अनुद्वेगकरं वाक्यं सत्यं प्रियहितं च यत्।\nस्वाध्यायाभ्यसनं चैव वाङ्मयं तप उच्यते॥",
        transliteration:
          "anudvegakaraṃ vākyaṃ satyaṃ priya-hitaṃ ca yat |\nsvādhyāyābhyasanaṃ caiva vāṅmayaṃ tapa ucyate ||",
        wordMeaningsHi:
          "अनुद्वेगकरम् = किसी को कष्ट न देने वाला; सत्यम् = सच्चा; प्रियहितम् = मधुर और कल्याणकारी; स्वाध्यायाभ्यसनम् = अच्छी पुस्तकों/मन्त्रों का नियमित अध्ययन; वाङ्मयं तपः = वाणी का तप।",
        hindiExplanation:
          "ऐसी वाणी बोलना जो किसी के मन को ठेस न पहुँचाए, जो सत्य हो, मधुर हो और सुनने वाले के हित में हो, तथा नियमित स्वाध्याय करना—यही वाणी का सच्चा तप है।",
        englishTranslation:
          "Speaking words that cause no distress, that are truthful, pleasant, and beneficial, along with regular self-study, is called austerity of speech.",
      },
    ],
  },
  {
    id: "gita-ch-18",
    adhyayaNumber: 18,
    totalShlokas: 78,
    titleSanskrit: "अष्टादशोऽध्यायः — मोक्षसंन्यासयोगः",
    titleHi: "अध्याय १८: मोक्षसंन्यास योग (सम्पूर्ण गीता का उपसंहार)",
    titleEn: "Chapter 18: Moksha Sanyasa Yoga",
    chapterOverviewHi:
      "अठारहवाँ अध्याय सम्पूर्ण भगवद्गीता का निष्कर्ष और शिखर है। इसमें त्याग और संन्यास का भेद, कर्तव्य-पालन से सिद्धि, और अन्त में श्रीकृष्ण द्वारा अर्जुन को अभयदान तथा संजय की प्रसिद्ध घोषणा समाहित है।",
    themeEn: "Culmination of the Gita: clarity, fearless surrender, and triumph of righteousness.",
    paragraphs: [
      {
        id: "bg-18-66",
        verseRef: "श्लोक १८.६६",
        sanskritDevanagari:
          "सर्वधर्मान्परित्यज्य मामेकं शरणं व्रज।\nअहं त्वां सर्वपापेभ्यो मोक्षयिष्यामि मा शुचः॥",
        transliteration:
          "sarva-dharmān-parityajya mām-ekaṃ śaraṇaṃ vraja |\nahaṃ tvāṃ sarva-pāpebhyo mokṣayiṣyāmi mā śucaḥ ||",
        wordMeaningsHi:
          "सर्वधर्मान् परित्यज्य = सब प्रकार की चिन्ता/आडम्बर छोड़कर; माम् एकम् = एकमात्र सत्य की; शरणं व्रज = शरण में आओ; मोक्षयिष्यामि = मुक्त कर दूँगा; मा शुचः = शोक मत करो।",
        hindiExplanation:
          "भगवान कहते हैं कि सब व्यर्थ के संशय और मानसिक बोझ छोड़कर पूर्ण विश्वास के साथ एकमात्र परमात्मा की शरण में आ जाओ। मैं तुम्हें समस्त भय और दोषों से मुक्त कर दूँगा—तुम तनिक भी चिन्ता या शोक मत करो।",
        englishTranslation:
          "Setting aside all anxieties and rigidities, take refuge in Me alone. I shall free you from all fear and error; do not grieve.",
      },
      {
        id: "bg-18-78",
        verseRef: "श्लोक १८.७८",
        sanskritDevanagari:
          "यत्र योगेश्वरः कृष्णो यत्र पार्थो धनुर्धरः।\nतत्र श्रीर्विजयो भूतिर्ध्रुवा नीतिर्मतिर्मम॥",
        transliteration:
          "yatra yogeśvaraḥ kṛṣṇo yatra pārtho dhanurdharaḥ |\ntatra śrīr-vijayo bhūtir-dhruvā nītir-matir-mama ||",
        wordMeaningsHi:
          "यत्र = जहाँ; योगेश्वरः कृष्णः = ज्ञान और योग के स्वामी श्रीकृष्ण; पार्थः धनुर्धरः = पुरुषार्थी अर्जुन; श्रीः = शोभा/समृद्धि; विजयः = सफलता; भूतिः = कल्याण; ध्रुवा नीतिः = अटल धर्म।",
        hindiExplanation:
          "सञ्जय कहते हैं कि जहाँ योगेश्वर श्रीकृष्ण रूपी उच्च ज्ञान और मार्गदर्शन है, तथा जहाँ धनुर्धारी अर्जुन रूपी निरन्तर पुरुषार्थ और परिश्रम है—वहाँ निश्चय ही समृद्धि, विजय, कल्याण और अटल नीति रहती है। यही मेरा दृढ़ विश्वास है।",
        englishTranslation:
          "Wherever there is Krishna, the Lord of Wisdom, and Arjuna, the dedicated seeker of action—there dwell prosperity, victory, well-being, and unwavering righteousness.",
      },
    ],
  },
];
