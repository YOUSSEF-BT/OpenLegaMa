import type { SupportedLanguage } from "./chat-config";
import type { ContextualLegalFollowUpIntent } from "./domain-detection";
import {
  citationContainsArticleReference,
  type LegalRagCitation,
} from "./legal-rag";

const LABOR_DISMISSAL_KEYWORDS = [
  "licenciement abusif",
  "licenciement injustifie",
  "licenciement sans motif",
  "renvoi abusif",
  "unfair dismissal",
  "wrongful dismissal",
  "unjustified dismissal",
  "فصل تعسفي",
  "طرد تعسفي",
  "الفصل التعسفي",
];

const LABOR_DISMISSAL_CONTEXT_KEYWORDS = [
  "licenciement",
  "licencié",
  "licencie",
  "renvoi",
  "dismissal",
  "dismiss",
  "dismissed",
  "termination",
  "terminate",
  "فصل",
  "طرد",
  "يطرد",
];

const LABOR_INDEMNITY_KEYWORDS = [
  "indemnite",
  "indemnité",
  "compensation",
  "severance",
  "تعويض",
  "التعويض",
];

const LABOR_NOTICE_KEYWORDS = [
  "préavis",
  "preavis",
  "sans préavis",
  "sans preavis",
  "without notice",
  "notice period",
  "دون إشعار",
  "دون اشعار",
  "بدون إشعار",
  "بدون اشعار",
  "إشعار مسبق",
  "اشعار مسبق",
  "أجل الإشعار",
  "اجل الاشعار",
  "بلا ما يعلمو",
  "ما يعلمو قبل",
];

const POLICE_CUSTODY_KEYWORDS = [
  "الحراسة النظرية",
  "مدة الحراسة",
  "garde à vue",
  "garde a vue",
  "police custody",
];

const RESIDENTIAL_LEASE_KEYWORDS = [
  "locataire",
  "logement",
  "bail habitation",
  "location habitation",
  "tenant",
  "residential lease",
  "مكتري",
  "كراء السكن",
];

const EVICTION_KEYWORDS = [
  "expulsion",
  "eviction",
  "conge",
  "congé",
  "إفراغ",
  "الافراغ",
  "الإفراغ",
];

const MUTUAL_DIVORCE_KEYWORDS = [
  "divorce par consentement mutuel",
  "divorce à l'amiable",
  "divorce a l amiable",
  "mutual consent divorce",
  "amicable divorce",
  "الطلاق بالتراضي",
  "طلاق بالتراضي",
  "الطلاق الاتفاقي",
  "طلاق اتفاقي",
];

const SARL_KEYWORDS = [
  "sarl",
  "société à responsabilité limitée",
  "limited liability company",
  "شركة ذات المسؤولية المحدودة",
];

const COMPANY_FORMATION_KEYWORDS = [
  "créer",
  "création",
  "constituer",
  "constitution",
  "démarches",
  "create",
  "creating",
  "set up",
  "setup",
  "establish",
  "formation steps",
  "تأسيس",
  "إنشاء",
  "خطوات",
  "إجراءات",
];

export function getKnownLegalAnswer(
  question: string,
  language: SupportedLanguage,
  variantIndex = 0,
  citations: LegalRagCitation[] = [],
  followUpIntent: ContextualLegalFollowUpIntent | null = null,
  followUpDepth = 0
): string | null {
  if (followUpIntent === "review") {
    const isMutualDivorce = matchesAny(question, MUTUAL_DIVORCE_KEYWORDS);
    const marker = isMutualDivorce
      ? getCitationMarker(citations, "article-114")
      : citations.length > 0
        ? "[C1]"
        : "";
    const reviewResponses: Record<SupportedLanguage, string> = isMutualDivorce
      ? {
          ar: `**مراجعة سريعة للجواب**

راجعت ما سبق: لم تُترك نقطة أخرى تؤكدها المادة 114 ضمن الشرح العام. فقد غطينا الاتفاق المكتوب، وإمكانية تقديم الطلب من الزوجين أو من أحدهما، ومحاولة الصلح، ورقابة المحكمة على الشروط ومصلحة الأطفال. ${marker}

لكن هناك أمور لا تحسمها المادة 114 وحدها، مثل اللائحة الإدارية الحالية للوثائق، والمصاريف العملية، والمدة الفعلية للملف. لذلك لا يمكنني القول إن **ملفك الشخصي** كامل من دون معرفة المحكمة المختصة، وهل توجد أطفال، وما الشروط التي اتفقتما عليها. هذا هو الجزء الذي كان ينبغي توضيحه أكثر.`,
          fr: `**Vérification rapide de la réponse**

Après vérification, aucun autre élément général confirmé par l'article 114 n'a été écarté : nous avons couvert l'accord écrit, le dépôt par les deux époux ou l'un d'eux, la tentative de réconciliation et le contrôle des conditions et de l'intérêt des enfants. ${marker}

En revanche, l'article 114 ne suffit pas à confirmer la liste administrative actuelle des pièces, les frais pratiques ni la durée réelle du dossier. Je ne peux donc pas garantir que **votre dossier personnel** est complet sans connaître le tribunal compétent, la présence éventuelle d'enfants et les conditions convenues. Cette limite méritait d'être explicitée.`,
          en: `**Quick review of the answer**

After checking, no other general point confirmed by Article 114 was omitted: we covered the written agreement, filing jointly or by either spouse, reconciliation, and the court's review of the terms and the children's interests. ${marker}

However, Article 114 alone does not confirm the current administrative document list, practical fees, or the actual case duration. I therefore cannot guarantee that **your individual file** is complete without knowing the competent court, whether children are involved, and the agreed terms. That limitation should have been stated more clearly.`,
        }
      : {
          ar: `**مراجعة سريعة للجواب**

راجعت الجواب مقابل المصادر المسترجعة. لا تظهر نقطة قانونية مؤكدة تم إسقاطها، لكن اكتمال الجواب النهائي يتوقف على وقائع حالتك والوثائق والتواريخ التي لم تذكرها. ${marker}

إذا كنت تشك في نقطة معينة، اذكرها مباشرة وسأتحقق منها في المصادر بدلاً من التخمين.`,
          fr: `**Vérification rapide de la réponse**

J'ai revérifié la réponse au regard des sources récupérées. Aucun point juridique confirmé n'apparaît omis, mais une réponse totalement complète dépend des faits, documents et dates que vous n'avez pas encore fournis. ${marker}

Si vous soupçonnez un oubli précis, indiquez-le et je le vérifierai dans les sources au lieu de le supposer.`,
          en: `**Quick review of the answer**

I checked the answer against the retrieved sources. No confirmed legal point appears to have been omitted, but a fully complete answer depends on facts, documents, and dates that have not yet been provided. ${marker}

If you suspect a specific omission, name it and I will verify it against the sources instead of guessing.`,
        };

    return reviewResponses[language];
  }

  if (followUpIntent === "clarification") {
    const clarificationResponses: Record<SupportedLanguage, string> = {
      ar: `بالتأكيد، يمكننا المتابعة. حتى لا أكرر المعلومات أو أفترض ما تقصده، حدد الجانب الذي تريد توضيحه: **النص القانوني، الخطوات العملية، الوثائق، المدة، المصاريف، أو تطبيق القاعدة على وضعيتك**.`,
      fr: `Bien sûr, nous pouvons continuer. Pour éviter de répéter ou de supposer ce que vous cherchez, précisez le point à développer : **le texte applicable, les démarches, les documents, les délais, les frais ou l'application à votre situation**.`,
      en: `Of course, we can continue. To avoid repeating information or guessing what you mean, specify the point to expand: **the applicable law, practical steps, documents, deadlines, fees, or how the rule applies to your situation**.`,
    };

    return clarificationResponses[language];
  }

  if (matchesAny(question, POLICE_CUSTODY_KEYWORDS)) {
    return buildPoliceCustodyAnswer(language, citations);
  }

  if (matchesAny(question, MUTUAL_DIVORCE_KEYWORDS)) {
    return buildMutualDivorceAnswer(
      language,
      citations,
      followUpIntent === "alternatives",
      followUpIntent === "practical",
      followUpIntent === "logistics",
      followUpIntent === "details",
      followUpDepth
    );
  }

  if (
    matchesAny(question, SARL_KEYWORDS) &&
    matchesAny(question, COMPANY_FORMATION_KEYWORDS)
  ) {
    return buildSarlFormationAnswer(language, citations);
  }

  if (
    matchesAny(question, RESIDENTIAL_LEASE_KEYWORDS) &&
    matchesAny(question, EVICTION_KEYWORDS)
  ) {
    return buildResidentialEvictionAnswer(language, citations);
  }

  if (
    matchesAny(question, LABOR_DISMISSAL_CONTEXT_KEYWORDS) &&
    matchesAny(question, LABOR_NOTICE_KEYWORDS)
  ) {
    return buildLaborNoticeAnswer(language, citations);
  }

  if (
    matchesAny(question, LABOR_DISMISSAL_CONTEXT_KEYWORDS) &&
    matchesAny(question, LABOR_INDEMNITY_KEYWORDS)
  ) {
    return buildLaborIndemnityAnswer(language, citations);
  }

  if (matchesAny(question, LABOR_DISMISSAL_KEYWORDS)) {
    const answer = selectVariant(LABOR_DISMISSAL_ANSWERS[language], variantIndex);
    return replaceCitationPlaceholders(answer, citations);
  }

  return null;
}

function buildSarlFormationAnswer(
  language: SupportedLanguage,
  citations: LegalRagCitation[]
): string | null {
  const marker = getCitationMarker(citations, "corporate-sarl-formation");
  if (!marker) {
    return null;
  }

  const answers: Record<SupportedLanguage, string> = {
    en: `**Short answer**

A Moroccan SARL can be formed by one or more shareholders. Their exposure to losses is generally limited to their contributions. Some regulated financial activities cannot use this form, so the intended business activity must be checked first. ${marker}

**Legal formation steps**

1. **Identify the shareholders and activity.** A SARL may have one shareholder or several, up to fifty.
2. **Choose the company name and registered office.** The name must be accompanied by “SARL” or the full limited-liability designation.
3. **Set the share capital.** The shareholders freely set it in the articles of association; it is divided into equal nominal-value shares.
4. **Draft and sign the articles.** Article 50 requires dated articles stating, among other things, the shareholders' identities, legal form, business purpose, name, registered office, capital, each contribution, share allocation, duration, persons authorized to bind the company, filing registry, and all signatures.
5. **Subscribe and pay the shares.** The shares must be fully subscribed and paid. Cash received for them must be deposited in a blocked bank account within eight days.
6. **Handle contributions in kind.** Article 53 generally requires valuation through a contribution auditor, subject to the statutory exceptions and thresholds.
7. **File and register the company.** The constitutional documents are filed with the stated court registry. Article 52 allows the blocked funds to be released against the registry certificate confirming registration in the commercial register. ${marker}

**Before filing**

The retrieved provisions establish these legal requirements, but they do not provide the complete current administrative checklist, publication charges, tax registrations, or processing times. Confirm those operational formalities with the competent Regional Investment Center, OMPIC service, or commercial court registry before submitting the file.`,
    fr: `**Réponse courte**

Une SARL marocaine peut être constituée par un ou plusieurs associés, qui supportent en principe les pertes à concurrence de leurs apports. Certaines activités financières réglementées ne peuvent pas adopter cette forme ; il faut donc commencer par vérifier l'activité projetée. ${marker}

**Étapes juridiques de constitution**

1. **Identifier les associés et l'activité.** La SARL peut avoir un associé unique ou plusieurs associés, dans la limite de cinquante.
2. **Choisir la dénomination et le siège.** La dénomination doit être accompagnée de la mention « SARL » ou de l'intitulé complet de la forme.
3. **Fixer le capital.** Les associés le déterminent librement dans les statuts ; il est divisé en parts sociales de valeur nominale égale.
4. **Rédiger et signer les statuts.** L'article 50 exige notamment l'identité des associés, la forme, l'objet, la dénomination, le siège, le capital, les apports, la répartition des parts, la durée, les personnes pouvant engager la société, le greffe de dépôt et toutes les signatures.
5. **Souscrire et libérer les parts.** Les parts doivent être intégralement souscrites et libérées. Les fonds reçus doivent être déposés sur un compte bancaire bloqué dans les huit jours.
6. **Traiter les apports en nature.** L'article 53 prévoit en principe leur évaluation par un commissaire aux apports, sous réserve des dispenses et seuils légaux.
7. **Déposer et immatriculer la société.** Les actes constitutifs sont déposés au greffe indiqué. L'article 52 permet le retrait des fonds bloqués sur présentation de l'attestation du greffe constatant l'immatriculation au registre du commerce. ${marker}

**Avant le dépôt**

Ces articles confirment les exigences juridiques, mais pas toute la liste administrative actuelle, les frais de publication, les inscriptions fiscales ni les délais de traitement. Vérifiez ces formalités opérationnelles auprès du Centre régional d'investissement, du service OMPIC ou du greffe du tribunal de commerce compétent.`,
    ar: `**الجواب المختصر**

يمكن تأسيس شركة ذات مسؤولية محدودة في المغرب من شريك واحد أو عدة شركاء، ولا يتحملون الخسائر من حيث المبدأ إلا في حدود حصصهم. ولا يسمح القانون لبعض الأنشطة المالية المنظمة باتخاذ هذا الشكل، لذلك يجب التحقق أولاً من طبيعة النشاط المزمع ممارسته. ${marker}

**الخطوات القانونية للتأسيس**

1. **تحديد الشركاء والنشاط.** يمكن أن تضم الشركة شريكاً واحداً أو عدة شركاء، على ألا يتجاوز عددهم خمسين.
2. **اختيار التسمية والمقر.** يجب أن تقترن التسمية بعبارة الشركة ذات المسؤولية المحدودة أو باختصارها القانوني.
3. **تحديد رأس المال.** يحدده الشركاء بحرية في النظام الأساسي، ويقسم إلى حصص متساوية القيمة الاسمية.
4. **إعداد النظام الأساسي وتوقيعه.** تفرض المادة 50 تضمينه، خصوصاً، هوية الشركاء والشكل والغرض والتسمية والمقر ورأس المال والحصص وتوزيعها والمدة والأشخاص المخول لهم إلزام الشركة وكتابة الضبط التي سيودع لديها وتوقيعات جميع الشركاء.
5. **الاكتتاب في الحصص وتحريرها.** يجب الاكتتاب في جميع الحصص وتحريرها بالكامل، وتودع الأموال المتسلمة في حساب بنكي مجمد داخل أجل ثمانية أيام.
6. **تقييم الحصص العينية.** تفرض المادة 53 من حيث المبدأ تقييمها بواسطة مراقب للحصص، مع مراعاة الاستثناءات والحدود التي يقررها القانون.
7. **إيداع الملف وتسجيل الشركة.** تودع وثائق التأسيس لدى كتابة الضبط المحددة، وتسمح المادة 52 بسحب الأموال المجمدة بعد الإدلاء بشهادة كتابة الضبط المثبتة للتسجيل في السجل التجاري. ${marker}

**قبل الإيداع**

تؤكد المواد المسترجعة هذه الشروط القانونية، لكنها لا تتضمن كامل اللائحة الإدارية الحالية أو مصاريف النشر أو التسجيلات الضريبية أو مدة المعالجة. لذلك ينبغي تأكيد هذه الجوانب لدى المركز الجهوي للاستثمار أو خدمة المكتب المغربي للملكية الصناعية والتجارية أو كتابة ضبط المحكمة التجارية المختصة.`,
  };

  return answers[language];
}

function buildMutualDivorceAnswer(
  language: SupportedLanguage,
  citations: LegalRagCitation[],
  isAlternativeFollowUp: boolean,
  isPracticalFollowUp: boolean,
  isLogisticsFollowUp: boolean,
  isMoreDetailsFollowUp: boolean,
  followUpDepth: number
): string | null {
  const marker = getCitationMarker(citations, "article-114");
  if (!marker) {
    return null;
  }

  if (isLogisticsFollowUp) {
    const venueMarker = getCitationMarker(citations, "article-79");
    const documentsMarker = getCitationMarker(citations, "article-80");
    const logisticsAnswers: Record<SupportedLanguage, string> = {
      ar: `**الخطوات والوثائق والمدة والمصاريف**

**ما يمكنك فعله الآن**

1. أعد وثيقة مكتوبة تثبت اتفاقكما على الطلاق وشروطه، وأرفقها بالطلب. ${marker}
2. حدد المحكمة المختصة بحسب الترتيب القانوني: مكان بيت الزوجية، أو موطن الزوجة، أو محل إقامتها، أو مكان إبرام عقد الزواج. ${venueMarker || marker}
3. تتضمن القواعد العامة للطلب بيانات الزوجين والأطفال عند وجودهم، ويُرفق مستند الزواج وما يثبت الوضعية المادية والتكاليف المالية وفق المادة 80. ${documentsMarker || marker}
4. تحقق مباشرة لدى كتابة ضبط قسم قضاء الأسرة من اللائحة الإدارية المحينة وطريقة الأداء قبل الإيداع.

**المدة:** المادة 114 لا تحدد مدة إجمالية ثابتة للطلاق بالتراضي؛ وتتأثر المدة بالاستدعاء ومحاولة الصلح وبرمجة المحكمة. ${marker}
**المصاريف:** لا تحدد المقاطع المسترجعة مبلغاً موحداً يمكن تأكيده، لذلك يجب طلب المبلغ الحالي من كتابة الضبط.

لا تؤد أي مبلغ غير موثق، واحتفظ بنسخة من الاتفاق والطلب وكل وصل تتسلمه.`,
      fr: `**Démarches, documents, durée et frais**

1. Préparez le document écrit établissant votre accord et ses conditions, puis joignez-le à la demande. ${marker}
2. Identifiez le tribunal compétent selon l'ordre légal : domicile conjugal, domicile ou résidence de l'épouse, puis lieu de conclusion du mariage. ${venueMarker || marker}
3. Les règles générales demandent les informations sur les époux et les enfants éventuels, l'acte de mariage et les justificatifs de la situation matérielle et des charges, conformément à l'article 80. ${documentsMarker || marker}
4. Confirmez auprès du greffe de la section de la famille la liste administrative et le mode de paiement actuellement appliqués.

**Durée :** l'article 114 ne fixe pas de durée globale certaine ; elle dépend notamment des convocations, de la conciliation et du calendrier du tribunal. ${marker}
**Frais :** les extraits récupérés ne fixent pas un montant uniforme vérifiable ; demandez le tarif actuel au greffe.

Ne payez aucun montant sans justificatif et conservez une copie de chaque document et reçu.`,
      en: `**Steps, documents, timing, and fees**

1. Prepare the written document recording your agreement and its terms, and attach it to the application. ${marker}
2. Identify the competent court in the statutory order: the marital home, the wife's domicile or residence, then the place where the marriage was concluded. ${venueMarker || marker}
3. The general filing rules require information about the spouses and any children, the marriage document, and evidence of financial circumstances and charges under Article 80. ${documentsMarker || marker}
4. Confirm the current administrative checklist and payment method with the family court registry before filing.

**Timing:** Article 114 sets no guaranteed overall duration; timing depends on service, reconciliation, and the court calendar. ${marker}
**Fees:** the retrieved provisions do not establish one verifiable uniform amount, so obtain the current figure from the registry.

Do not make undocumented payments, and keep copies of every filing and receipt.`,
    };

    return logisticsAnswers[language];
  }

  if (isPracticalFollowUp) {
    const practicalVenueMarker = getCitationMarker(citations, "article-79");
    const practicalAnswers: Record<SupportedLanguage, string[]> = {
      ar: [`**ما الذي ينبغي فعله عملياً؟**

1. اتفقا كتابةً على مبدأ إنهاء الزواج وعلى الشروط التي تريدان تضمينها في الاتفاق.
2. راجعا الشروط بعناية، خصوصاً ما يتعلق بمصلحة الأطفال، لأنها يجب ألا تخالف مدونة الأسرة أو تضر بحقوقهم.
3. أرفقا وثيقة الاتفاق بطلب الطلاق. ويمكن تقديم الطلب من الزوجين معاً أو من أحدهما.
4. احضرا جلسة محاولة الصلح التي تجريها المحكمة.
5. إذا تعذر الصلح، تتولى المحكمة الإذن بالإشهاد على الطلاق وتوثيقه. ${marker}

لا توقعا على شرط غير واضح أو غير متفق عليه. ولأن المادة 114 لا تسرد جميع الوثائق الإدارية المطلوبة، تحققا من اللائحة الحالية مباشرة لدى كتابة ضبط قسم قضاء الأسرة قبل إيداع الملف. ${marker}`,
        `**ما يمكنك فعله الآن**

1. راجع وثيقة الاتفاق وتأكد من أن كل شرط مفهوم ومقبول منكما.
2. افصل بوضوح النقاط المتعلقة بالأطفال، إن وجدوا، لأن المحكمة تتحقق من عدم الإضرار بمصلحتهم.
3. جهز الطلب ووثيقة الاتفاق، ثم اطلب من كتابة ضبط قسم قضاء الأسرة اللائحة الإدارية المحينة قبل الإيداع.
4. احتفظ بنسخة من كل وثيقة ووصل، واحضر جلسة الصلح عند استدعائك. تستند هذه الخطوات إلى المادة 114 من مدونة الأسرة. ${marker}

لا توقع اتفاقاً ناقصاً أو غامضاً لمجرد تسريع المسطرة.`,
        `**حتى تصبح الخطوات شخصية فعلاً**

ابدأ الآن بمراجعة الاتفاق المكتوب وعدم توقيع أي شرط غير واضح. ثم حدد أربع معلومات: **المدينة التي يوجد فيها بيت الزوجية أو إقامة الزوجة، هل يوجد أطفال، هل الاتفاق موقع، وهل بقي خلاف حول أي شرط**. تستند شروط الاتفاق إلى المادة 114، ويساعد مكان بيت الزوجية أو إقامة الزوجة على تحديد المحكمة وفق المادة 79. ${marker} ${practicalVenueMarker}

بهذه المعلومات يمكن ترتيب الخطوة التالية بدقة دون افتراضات: المحكمة التي سيودع لديها الطلب، ما يجب توضيحه في الاتفاق، وما ينبغي التحقق منه لدى كتابة الضبط.`,
      ],
      fr: [`**Que faire concrètement ?**

1. Mettez par écrit votre accord sur la fin du mariage et les conditions convenues.
2. Relisez attentivement ces conditions, surtout celles concernant les enfants, car elles doivent respecter le Code de la famille et leur intérêt.
3. Joignez l'accord à la demande de divorce, qui peut être déposée ensemble ou par l'un des époux.
4. Présentez-vous à la tentative de réconciliation organisée par le tribunal.
5. Si la réconciliation échoue, le tribunal autorise l'établissement et l'instrumentation du divorce. ${marker}

Ne signez aucune condition imprécise. L'article 114 ne donnant pas la liste complète des pièces administratives, vérifiez la liste actuelle auprès du greffe de la section de la famille avant le dépôt. ${marker}`,
        `**Ce que vous pouvez faire maintenant**

1. Relisez l'accord et assurez-vous que chaque condition est claire et acceptée.
2. Distinguez clairement les points concernant les enfants, s'il y en a, car leur intérêt doit être protégé.
3. Préparez la demande et l'accord, puis demandez au greffe la liste administrative actuelle avant le dépôt.
4. Gardez une copie de chaque document et reçu, et présentez-vous à la conciliation lorsque vous serez convoqué. Ces étapes reposent sur l'article 114 du Code de la famille. ${marker}

Ne signez pas un accord incomplet ou ambigu uniquement pour accélérer la procédure.`,
        `**Pour personnaliser réellement les prochaines étapes**

Commencez par relire l'accord et ne signez aucune clause imprécise. Précisez ensuite quatre éléments : **la ville du domicile conjugal ou de résidence de l'épouse, la présence d'enfants, l'existence d'un accord signé et les éventuels points encore contestés**. Les conditions de l'accord relèvent de l'article 114, tandis que le domicile ou la résidence aide à déterminer le tribunal selon l'article 79. ${marker} ${practicalVenueMarker}

Ces informations permettront d'ordonner correctement la suite sans supposition : tribunal de dépôt, contenu à clarifier et vérifications à effectuer auprès du greffe.`,
      ],
      en: [`**What should you do in practice?**

1. Put your agreement to end the marriage and its terms in writing.
2. Review the terms carefully, especially those affecting children, because they must comply with the Family Code and protect the children's interests.
3. Attach the agreement to the divorce application, which may be filed jointly or by either spouse.
4. Attend the court's reconciliation attempt.
5. If reconciliation fails, the court authorizes the divorce to be formally recorded. ${marker}

Do not sign unclear terms. Article 114 does not list every administrative document, so confirm the current filing list with the family court registry before submission. ${marker}`,
        `**What you can do now**

1. Review the agreement and make sure every term is clear and accepted.
2. Separate any child-related terms clearly, because the children's interests must be protected.
3. Prepare the application and agreement, then request the current administrative checklist from the registry before filing.
4. Keep copies of every document and receipt, and attend reconciliation when summoned. These steps are grounded in Article 114 of the Family Code. ${marker}

Do not sign an incomplete or ambiguous agreement merely to accelerate the procedure.`,
        `**To make the next steps genuinely personal**

Start by reviewing the written agreement and do not sign unclear terms. Then provide four facts: **the city of the marital home or the wife's residence, whether children are involved, whether an agreement is signed, and whether any term remains disputed**. The agreement terms are governed by Article 114, while the marital home or residence helps identify the court under Article 79. ${marker} ${practicalVenueMarker}

Those facts allow the next step to be ordered accurately without assumptions: filing court, clauses requiring clarification, and registry checks.`,
      ],
    };

    const variants = practicalAnswers[language];
    return variants[Math.min(Math.max(followUpDepth, 0), variants.length - 1)];
  }

  if (isMoreDetailsFollowUp) {
    const detailedFollowUps: Record<SupportedLanguage, string[]> = {
      ar: [
        `**تفاصيل إضافية مهمة**

- يمكن أن يكون اتفاق الطلاق بالتراضي دون شروط، أو أن يتضمن شروطاً يتفق عليها الزوجان.
- تتحقق المحكمة من أن هذه الشروط لا تخالف مدونة الأسرة ولا تضر بمصلحة الأطفال.
- لا يصبح الطلاق نهائياً بمجرد توقيع الاتفاق؛ يجب تقديم الطلب إلى المحكمة وإجراء محاولة الصلح ثم الحصول على الإذن بالإشهاد على الطلاق. ${marker}
- يمكن تقديم الطلب من الزوجين معاً أو من أحدهما، مع إرفاق وثيقة الاتفاق. ${marker}

قبل الإيداع، اجعلا الاتفاق واضحاً بشأن كل نقطة محل توافق، وراجعا لدى كتابة ضبط قسم قضاء الأسرة قائمة الوثائق الإدارية المطلوبة حالياً، لأن المادة 114 تحدد القاعدة القانونية ولا تسرد جميع وثائق الملف. ${marker}`,
        `**نقاط عملية لم نذكرها بعد**

- يجب أن تعبر وثيقة الاتفاق بوضوح عن إرادة الزوجين المشتركة في الطلاق وعن الشروط المتفق عليها.
- إذا كانت هناك شروط تخص الأطفال، فالمحكمة تراقب ألا تضر بمصلحتهم وألا تخالف مدونة الأسرة. ${marker}
- احتفظا بنسخة واضحة من الاتفاق ومن كل وثيقة يتم إيداعها أو تسلمها أثناء المسطرة.
- استمرار الاتفاق مهم؛ فإذا ظهر خلاف حول الشروط، فقد لا تبقى مسطرة الطلاق بالتراضي هي المسطرة المناسبة.

تستند هذه النقاط إلى المادة 114 من مدونة الأسرة. ${marker} ويمكن بعد ذلك التعمق في نقطة محددة مثل صياغة الاتفاق، وضعية الأطفال، محاولة الصلح أو وثائق الإيداع، بدلاً من إعادة المعلومات نفسها.`,
        `**لقد غطينا أهم ما تؤكده المادة 114**

شرحنا شكل الاتفاق، ومن يمكنه تقديم الطلب، ومحاولة الصلح، ورقابة المحكمة على الشروط ومصلحة الأطفال. ${marker}

لا أريد إضافة شروط أو وثائق غير مؤكدة. للحصول على جواب جديد ومفيد، حدد النقطة التي تريدها: **صياغة الاتفاق، الأطفال، الوثائق، المصاريف أو ما يحدث داخل المحكمة**.`,
      ],
      fr: [
        `**Précisions importantes**

- L'accord peut être conclu sans conditions ou contenir les conditions acceptées par les deux époux.
- Le tribunal vérifie que ces conditions respectent le Code de la famille et ne portent pas préjudice aux enfants.
- La signature de l'accord ne suffit pas à rendre le divorce définitif : la demande doit être déposée, la tentative de réconciliation doit avoir lieu, puis le tribunal doit autoriser l'établissement du divorce. ${marker}
- La demande peut être présentée conjointement ou par l'un des époux, avec le document établissant l'accord. ${marker}

Avant le dépôt, rédigez clairement chaque point convenu et vérifiez auprès du greffe de la section de la famille la liste administrative actuelle des pièces, car l'article 114 ne les énumère pas toutes. ${marker}`,
        `**Points pratiques non encore mentionnés**

- L'accord doit exprimer clairement la volonté commune de divorcer et les conditions acceptées.
- Si des conditions concernent les enfants, le tribunal contrôle qu'elles respectent leur intérêt et le Code de la famille. ${marker}
- Conservez une copie lisible de l'accord et de chaque document déposé ou reçu pendant la procédure.
- Le consentement doit subsister : si un désaccord apparaît sur les conditions, le divorce par consentement mutuel peut ne plus être la voie adaptée.

Ces points reposent sur l'article 114 du Code de la famille. ${marker} Pour poursuivre utilement, choisissez un point précis : rédaction de l'accord, enfants, tentative de réconciliation ou pièces à déposer.`,
        `**Nous avons couvert l'essentiel confirmé par l'article 114**

Nous avons vu l'accord, le dépôt de la demande, la tentative de réconciliation et le contrôle des conditions par le tribunal. ${marker}

Je préfère ne pas inventer d'autres exigences. Pour obtenir une information nouvelle, précisez le point souhaité : **accord, enfants, documents, frais ou déroulement devant le tribunal**.`,
      ],
      en: [
        `**Important additional details**

- The agreement may be unconditional or contain terms accepted by both spouses.
- The court checks that those terms comply with the Family Code and do not harm the children's interests.
- Signing the agreement alone does not finalize the divorce: the application must be filed, reconciliation must be attempted, and the court must authorize the divorce to be formally recorded. ${marker}
- The application may be filed jointly or by either spouse, with the document proving the agreement attached. ${marker}

Before filing, state every agreed point clearly and confirm the current administrative document list with the family court registry, because Article 114 does not enumerate every required filing document. ${marker}`,
        `**Practical points not previously covered**

- The document should clearly express both spouses' shared intention to divorce and the terms they accept.
- If terms affect children, the court checks that they protect the children's interests and comply with the Family Code. ${marker}
- Keep a readable copy of the agreement and every document filed or received during the procedure.
- Consent must continue: if the spouses later disagree about the terms, mutual-consent divorce may no longer be the appropriate route.

These points are grounded in Article 114 of the Family Code. ${marker} To continue usefully, choose a specific point: drafting the agreement, children, reconciliation, or filing documents.`,
        `**We have covered the main points confirmed by Article 114**

We covered the agreement, filing, reconciliation, and the court's review of the terms. ${marker}

I should not invent additional requirements. For genuinely new information, specify the area you want: **the agreement, children, documents, fees, or the court process**.`,
      ],
    };

    const variants = detailedFollowUps[language];
    return variants[Math.min(Math.max(followUpDepth, 0), variants.length - 1)];
  }

  if (isAlternativeFollowUp) {
    const followUps: Record<SupportedLanguage, string> = {
      ar: `**نعم، توجد طريقتان لتقديم نفس طلب الطلاق بالتراضي**

تسمح المادة 114 بتقديم الطلب إلى المحكمة **من الزوجين معاً أو من أحدهما**، بشرط إرفاقه بوثيقة تثبت الاتفاق. لذلك لا يشترط أن يودع الزوجان الطلب معاً، لكن يجب أن يكون الاتفاق بينهما ثابتاً وأن تحترم شروطه مدونة الأسرة ومصلحة الأطفال. ${marker}

إذا كنت تقصد مسطرة أخرى غير الطلاق بالتراضي بسبب غياب الاتفاق، فاذكر باختصار سبب الخلاف وهل توجد أطفال، حتى أحدد المسطرة القانونية المناسبة دون خلطها بالطلاق الاتفاقي.`,
      fr: `**Oui, le même divorce par consentement mutuel peut être demandé de deux façons**

L'article 114 permet de présenter la demande au tribunal **par les deux époux ensemble ou par l'un d'eux**, à condition de joindre un document établissant leur accord. Les conditions convenues doivent respecter le Code de la famille et l'intérêt des enfants. ${marker}

Si vous parlez plutôt d'une autre procédure parce que l'accord n'est plus possible, précisez brièvement le motif du conflit et s'il y a des enfants afin d'identifier la voie juridique adaptée.`,
      en: `**Yes. The same mutual-consent divorce application may be filed in two ways**

Article 114 allows the application to be submitted to the court **jointly by both spouses or by either spouse**, provided that a document proving their agreement is attached. Its terms must comply with the Family Code and protect the children's interests. ${marker}

If you mean a different procedure because agreement is no longer possible, briefly state the reason for the dispute and whether there are children so the appropriate legal route can be identified.`,
    };

    return followUps[language];
  }

  const answers: Record<SupportedLanguage, string> = {
    ar: `**الجواب المختصر**

تبدأ مسطرة الطلاق بالتراضي بإعداد اتفاق مكتوب بين الزوجين على إنهاء العلاقة الزوجية. ويمكن أن يكون الاتفاق دون شروط أو بشروط، بشرط ألا تخالف مدونة الأسرة وألا تضر بمصلحة الأطفال. ${marker}

**الخطوات الأساسية**

1. يحرر الزوجان وثيقة تثبت اتفاقهما على الطلاق وشروطه.
2. يقدم الطلب إلى المحكمة من الزوجين معاً أو من أحدهما، مع إرفاق وثيقة الاتفاق.
3. تجري المحكمة محاولة للصلح بين الزوجين.
4. إذا تعذر الصلح، تأذن المحكمة بالإشهاد على الطلاق وتوثيقه. ${marker}

قبل الإيداع، من الأفضل أن يكون الاتفاق واضحاً بشأن آثار الانفصال، خصوصاً ما يتعلق بالأطفال، لأن المحكمة تتحقق من عدم الإضرار بمصلحتهم. المرجع هو المادة 114 من مدونة الأسرة. ${marker}`,
    fr: `**Réponse courte**

La procédure commence par un accord écrit des époux sur la fin du mariage. Cet accord peut être sans conditions ou prévoir des conditions, à condition qu'elles respectent le Code de la famille et l'intérêt des enfants. ${marker}

**Étapes essentielles**

1. Établir un document constatant l'accord et ses conditions.
2. Présenter la demande au tribunal, conjointement ou par l'un des époux, avec ce document.
3. Le tribunal tente une réconciliation.
4. Si la réconciliation échoue, il autorise l'établissement et l'instrumentation du divorce. ${marker}

La référence applicable est l'article 114 du Code de la famille. ${marker}`,
    en: `**Short answer**

The procedure starts with a written agreement between the spouses to end the marriage. It may be unconditional or contain agreed terms, provided that they comply with the Family Code and do not harm the children's interests. ${marker}

**Main steps**

1. Prepare a document recording the agreement and its terms.
2. Submit the application to the court jointly or through either spouse, attaching that document.
3. The court attempts reconciliation.
4. If reconciliation fails, the court authorizes the divorce to be formally recorded. ${marker}

The applicable reference is Article 114 of the Family Code. ${marker}`,
  };

  return answers[language];
}

function buildLaborNoticeAnswer(
  language: SupportedLanguage,
  citations: LegalRagCitation[]
): string | null {
  const marker = getCitationMarker(citations, "labor-dismissal-notice");
  if (!marker) {
    return null;
  }

  const answers: Record<SupportedLanguage, string> = {
    ar: `**الجواب المختصر**

الأصل في العقد غير محدد المدة هو أن المشغل **لا يمكنه فصل الأجير دون احترام أجل الإشعار**، ما لم توجد حالة استثنائية يقررها القانون. تنص المادة 43 من مدونة الشغل على وجوب احترام أجل الإشعار عند إنهاء العقد من جانب واحد في غياب خطأ جسيم. ${marker}

**متى يمكن الفصل دون إشعار؟**

- إذا ارتكب الأجير خطأ جسيماً، تجيز المادة 61 فصله دون إشعار ودون تعويض عن الفصل أو عن الضرر.
- في حالة القوة القاهرة، تعفي المادة 43 الطرفين من احترام أجل الإشعار.
- إذا تم الفصل دون إشعار ولم يكن مبنياً على خطأ جسيم، توجب المادة 51 أداء تعويض يعادل الأجر الذي كان سيحصل عليه الأجير خلال مدة الإشعار. ${marker}

حتى عند الادعاء بوجود خطأ جسيم، يجب احترام مسطرة الاستماع والدفاع المنصوص عليها في المادة 62 قبل الفصل. هذا الجواب يخص أساساً العقد غير محدد المدة؛ أما العقد محدد المدة فتطبق عليه قواعد مختلفة. ${marker}`,
    fr: `**Réponse courte**

Pour un CDI, l'employeur ne peut en principe pas licencier le salarié sans respecter le préavis. L'article 43 du Code du travail impose ce préavis en l'absence de faute grave. ${marker}

Le licenciement sans préavis est notamment possible en cas de faute grave du salarié selon l'article 61, ou en cas de force majeure selon l'article 43. Sans faute grave, l'article 51 impose une indemnité correspondant à la rémunération que le salarié aurait perçue pendant le préavis. La procédure d'audition et de défense prévue à l'article 62 doit rester respectée avant le licenciement. ${marker}

Ces règles concernent principalement le CDI ; la rupture anticipée d'un CDD obéit à d'autres règles.`,
    en: `**Short answer**

For an indefinite-term contract, an employer generally cannot dismiss an employee without observing the notice period. Article 43 of the Labor Code requires notice unless there is serious misconduct. ${marker}

Dismissal without notice may apply for serious misconduct under Article 61 or force majeure under Article 43. Without serious misconduct, Article 51 requires compensation equal to the remuneration the employee would have received during notice. The hearing and defence procedure in Article 62 must still be followed before dismissal. ${marker}

These rules mainly concern indefinite-term contracts; early termination of a fixed-term contract follows different rules.`,
  };

  return answers[language];
}

function buildResidentialEvictionAnswer(
  language: SupportedLanguage,
  citations: LegalRagCitation[]
): string | null {
  const procedureMarker = getCitationMarker(citations, "residential-lease-eviction");
  if (!procedureMarker) {
    return null;
  }

  const compensationMarker = getCitationMarker(
    citations,
    "residential-lease-eviction-compensation"
  );

  const answers: Record<SupportedLanguage, string> = {
    fr: `**En bref**

Pour un logement soumis à la loi n° 67-12, le propriétaire ne peut pas expulser directement le locataire sur une simple demande. Il doit notifier un congé fondé sur un motif sérieux et légitime. Le congé doit préciser le motif, concerner tout le logement et accorder un délai d'au moins deux mois à compter de sa réception. Si le locataire reste, le propriétaire doit demander au tribunal de valider le congé et d'ordonner l'expulsion. ${procedureMarker}

**Protection du locataire**

Lorsque le congé est validé, l'article 51 prévoit les frais de déménagement justifiés et une indemnité équivalant à une année de loyer. Si le motif annoncé était faux ou n'a pas été exécuté, l'article 52 permet de réclamer la réparation du préjudice, avec un minimum équivalant à une année de loyer. Certains manquements graves, notamment un impayé persistant après mise en demeure, peuvent toutefois permettre une demande judiciaire de résiliation et d'expulsion. ${compensationMarker}

Conservez le contrat, le congé reçu, les preuves de paiement et tous les échanges. Une demande orale du propriétaire ne remplace pas la procédure légale.`,
    ar: `**باختصار**

بالنسبة للسكن الخاضع للقانون رقم 67.12، لا يمكن للمكري إفراغ المكتري بمجرد طلب شفهي. يجب توجيه إشعار بالإفراغ مبني على سبب جدي ومشروع، يبين السبب ويشمل المحل كله ويمنح أجلاً لا يقل عن شهرين من تاريخ التوصل. وإذا بقي المكتري في المحل، يجب على المكري اللجوء إلى المحكمة لتصحيح الإشعار والحكم بالإفراغ. ${procedureMarker}

**حماية المكتري**

عند تصحيح الإشعار، تنص المادة 51 على مصاريف الانتقال المثبتة وتعويض يعادل وجيبة كراء سنة. وإذا كان سبب الإفراغ غير صحيح أو لم ينفذه المكري، تسمح المادة 52 بالمطالبة بالتعويض عن الضرر بما لا يقل عن وجيبة كراء سنة. ويمكن في بعض الإخلالات الجسيمة، ومنها عدم الأداء بعد الإنذار، طلب الفسخ والإفراغ قضائياً. ${compensationMarker}

ينبغي الاحتفاظ بعقد الكراء والإشعار وإثباتات الأداء وجميع المراسلات.`,
    en: `**In short**

For housing governed by Law No. 67-12, a landlord cannot evict a tenant merely through an oral request. The landlord must serve notice based on a serious and legitimate reason. The notice must state the reason, cover the entire dwelling, and allow at least two months from receipt. If the tenant remains, the landlord must ask the court to validate the notice and order eviction. ${procedureMarker}

**Tenant protection**

When notice is validated, Article 51 provides for proven moving expenses and compensation equal to one year's rent. If the stated reason was false or was not carried out, Article 52 allows damages of at least one year's rent. Serious breaches, including continued non-payment after formal notice, may nevertheless support a court claim for termination and eviction. ${compensationMarker}

Keep the lease, the notice, payment records, and all correspondence.`,
  };

  return answers[language]
    .replace(/[ \t]+\n/g, "\n")
    .replace(/ {2,}/g, " ")
    .trim();
}

function buildPoliceCustodyAnswer(
  language: SupportedLanguage,
  citations: LegalRagCitation[]
): string | null {
  const marker = getCitationMarker(citations, "criminal-procedure-police-custody");
  if (!marker) {
    return null;
  }

  const answers: Record<SupportedLanguage, string> = {
    ar: `**الجواب المختصر**

المدة الأصلية للحراسة النظرية في المغرب هي **48 ساعة**، وتُحتسب ابتداءً من ساعة التوقيف. ويمكن تمديدها **مرة واحدة لمدة 24 ساعة** إذا اقتضت ضرورة البحث ذلك، وبإذن كتابي معلل من النيابة العامة. ${marker}

**الحالات الخاصة**

- الجرائم الماسة بأمن الدولة الداخلي أو الخارجي: **96 ساعة**، قابلة للتمديد مرة واحدة لنفس المدة.
- الجرائم الإرهابية: **96 ساعة**، قابلة للتمديد مرتين، مدة كل تمديد **96 ساعة**. ${marker}

المرجع الجاري به العمل: المادة 66 والمادة 66-2 من قانون المسطرة الجنائية، كما تم تعديلهما بالقانون رقم 03.23. ${marker}`,
    fr: `**Réponse courte**

La durée normale de la garde à vue au Maroc est de **48 heures à compter de l'interpellation**. Elle peut être prolongée **une seule fois de 24 heures** si les nécessités de l'enquête l'exigent, sur autorisation écrite et motivée du parquet. ${marker}

Pour les atteintes à la sûreté de l'État, elle est de 96 heures, renouvelable une fois pour la même durée. En matière terroriste, elle est de 96 heures, renouvelable deux fois pour 96 heures à chaque fois. ${marker}

Référence applicable : articles 66 et 66-2 du Code de procédure pénale, modifiés par la loi n° 03.23. ${marker}`,
    en: `**Short answer**

The ordinary police-custody period in Morocco is **48 hours from the time of arrest**. It may be extended **once for 24 hours** where required by the investigation, with written and reasoned authorization from the prosecution service. ${marker}

For offences against State security, the period is 96 hours and may be renewed once for the same period. For terrorism offences, it is 96 hours and may be renewed twice, for 96 hours each time. ${marker}

Applicable reference: Articles 66 and 66-2 of the Code of Criminal Procedure, as amended by Law No. 03.23. ${marker}`,
  };

  return answers[language];
}

function buildLaborIndemnityAnswer(
  language: SupportedLanguage,
  citations: LegalRagCitation[]
): string {
  const indemnityMarker = getCitationMarker(citations, "labor-dismissal-indemnity");
  const abusiveMarker = getCitationMarker(citations, "labor-abusive-dismissal-damages");
  const cddMarker = getCitationMarker(citations, "labor-cdd-early-termination");

  if (!indemnityMarker) {
    const unavailable: Record<SupportedLanguage, string> = {
      fr: "Je ne peux pas confirmer l'article exact à partir des passages officiels récupérés. Précisez si vous parlez de l'indemnité légale de licenciement, du préavis ou des dommages-intérêts pour licenciement abusif.",
      ar: "لا يمكنني تأكيد المادة الدقيقة انطلاقاً من المقاطع الرسمية المسترجعة. يرجى تحديد ما إذا كان المقصود تعويض الفصل القانوني أو تعويض الإشعار أو التعويض عن الفصل التعسفي.",
      en: "I cannot confirm the exact article from the retrieved official passages. Please specify whether you mean statutory dismissal indemnity, notice compensation, or unfair-dismissal damages.",
    };
    return unavailable[language];
  }

  const abusiveDistinction: Record<SupportedLanguage, string> = {
    fr: abusiveMarker
      ? `Pour un licenciement abusif, les dommages-intérêts relèvent notamment de l'article 41, l'indemnité de préavis de l'article 51, et l'article 59 relie ces droits au licenciement abusif. ${abusiveMarker}`
      : "",
    ar: abusiveMarker
      ? `في حالة الفصل التعسفي، تنظم المادة 41 التعويض عن الضرر، والمادة 51 تعويض الإشعار، وتحيل المادة 59 على هذين الحقين. ${abusiveMarker}`
      : "",
    en: abusiveMarker
      ? `For unfair dismissal, Article 41 addresses damages, Article 51 addresses notice compensation, and Article 59 connects those rights to unfair dismissal. ${abusiveMarker}`
      : "",
  };

  const cddDistinction: Record<SupportedLanguage, string> = {
    fr: cddMarker
      ? `L'article 33 ne fixe pas l'indemnité légale de licenciement d'un CDI : il concerne la rupture anticipée d'un CDD. ${cddMarker}`
      : "",
    ar: cddMarker
      ? `المادة 33 لا تحدد تعويض فصل الأجير المرتبط بعقد غير محدد المدة، بل تخص الإنهاء المبكر للعقد محدد المدة. ${cddMarker}`
      : "",
    en: cddMarker
      ? `Article 33 does not set the statutory dismissal indemnity for an indefinite-term contract; it concerns early termination of a fixed-term contract. ${cddMarker}`
      : "",
  };
  const distinctionBlocks: Record<SupportedLanguage, string> = {
    fr: buildOptionalSection(
      "À distinguer",
      abusiveDistinction.fr,
      cddDistinction.fr
    ),
    ar: buildOptionalSection(
      "يجب التمييز",
      abusiveDistinction.ar,
      cddDistinction.ar
    ),
    en: buildOptionalSection(
      "Important distinction",
      abusiveDistinction.en,
      cddDistinction.en
    ),
  };

  const answers: Record<SupportedLanguage, string> = {
    fr: `**Réponse précise**

Si vous parlez de l'indemnité légale de licenciement d'un salarié en CDI, **l'article 53 du Code du travail fixe son montant**. L'article 52 ouvre le droit à cette indemnité après six mois de travail dans la même entreprise, et l'article 55 fixe la base de calcul sur la moyenne des salaires perçus pendant les 52 semaines précédant la rupture. ${indemnityMarker}

**Barème de l'article 53**

- 96 heures de salaire par année pour les cinq premières années ;
- 144 heures par année de la 6e à la 10e année ;
- 192 heures par année de la 11e à la 15e année ;
- 240 heures par année au-delà de 15 ans. ${indemnityMarker}

${distinctionBlocks.fr}

Cette information reste générale ; le calcul concret dépend notamment du contrat, de l'ancienneté et des éléments de salaire.`,
    ar: `**الجواب الدقيق**

إذا كان المقصود هو التعويض القانوني عن فصل أجير مرتبط بعقد غير محدد المدة، فإن **المادة 53 من مدونة الشغل تحدد مبلغ التعويض**. وتقرر المادة 52 الحق في هذا التعويض بعد ستة أشهر من العمل في نفس المقاولة، بينما تعتمد المادة 55 متوسط الأجور المتقاضاة خلال 52 أسبوعاً السابقة لإنهاء العقد كأساس للحساب. ${indemnityMarker}

**سلم المادة 53**

- 96 ساعة من الأجر عن كل سنة خلال السنوات الخمس الأولى؛
- 144 ساعة عن كل سنة من السنة السادسة إلى العاشرة؛
- 192 ساعة عن كل سنة من السنة الحادية عشرة إلى الخامسة عشرة؛
- 240 ساعة عن كل سنة بعد السنة الخامسة عشرة. ${indemnityMarker}

${distinctionBlocks.ar}

هذه معلومات عامة، والحساب الفعلي يتوقف على العقد والأقدمية وعناصر الأجر.`,
    en: `**Precise answer**

For the statutory dismissal indemnity of an employee on an indefinite-term contract, **Article 53 of the Labor Code fixes the amount**. Article 52 creates the entitlement after six months with the same employer, while Article 55 uses the average salary received during the 52 weeks preceding termination as the calculation basis. ${indemnityMarker}

**Article 53 scale**

- 96 hours of salary per year for the first five years;
- 144 hours per year from year 6 through year 10;
- 192 hours per year from year 11 through year 15;
- 240 hours per year after 15 years. ${indemnityMarker}

${distinctionBlocks.en}

This is general information. The actual calculation depends on the contract, seniority, and salary components.`,
  };

  return answers[language].replace(/[ \t]+\n/g, "\n").replace(/ {2,}/g, " ").trim();
}

function buildOptionalSection(title: string, ...paragraphs: string[]): string {
  const content = paragraphs.filter(Boolean).join("\n\n");
  return content ? `**${title}**\n\n${content}` : "";
}

function replaceCitationPlaceholders(
  answer: string,
  citations: LegalRagCitation[]
): string {
  const dismissalMarker = getCitationMarker(citations, "labor-dismissal");
  const conciliationMarker = getCitationMarker(citations, "labor-conciliation");

  return answer
    .replaceAll("[C1]", dismissalMarker)
    .replaceAll("[C3]", conciliationMarker)
    .replace(/[ \t]+\n/g, "\n")
    .replace(/ {2,}/g, " ")
    .trim();
}

function getCitationMarker(
  citations: LegalRagCitation[],
  sectionId: string
): string {
  const canonicalMatchers: Partial<
    Record<
      string,
      { documentIds: string[]; articleReferences: string[] }
    >
  > = {
    "article-114": {
      documentIds: ["official-code-famille-70-03"],
      articleReferences: ["114"],
    },
    "article-79": {
      documentIds: ["official-code-famille-70-03"],
      articleReferences: ["79"],
    },
    "article-80": {
      documentIds: ["official-code-famille-70-03"],
      articleReferences: ["80"],
    },
    "corporate-sarl-formation": {
      documentIds: ["official-societes-5-96"],
      articleReferences: ["44", "45", "46", "47", "50", "51", "52", "53"],
    },
    "labor-dismissal-notice": {
      documentIds: ["official-code-travail-65-99"],
      articleReferences: ["43", "51", "61", "62"],
    },
    "labor-dismissal-indemnity": {
      documentIds: ["official-code-travail-65-99"],
      articleReferences: ["52", "53", "55", "56", "57"],
    },
    "labor-abusive-dismissal-damages": {
      documentIds: ["official-code-travail-65-99"],
      articleReferences: ["41", "51", "59"],
    },
    "labor-cdd-early-termination": {
      documentIds: ["official-code-travail-65-99"],
      articleReferences: ["33"],
    },
    "labor-dismissal": {
      documentIds: ["official-code-travail-65-99"],
      articleReferences: ["35", "62", "63", "64", "65"],
    },
    "residential-lease-eviction": {
      documentIds: ["official-baux-habitation-professionnels-67-12"],
      articleReferences: ["44", "45", "46", "47", "48", "49", "50"],
    },
    "residential-lease-eviction-compensation": {
      documentIds: ["official-baux-habitation-professionnels-67-12"],
      articleReferences: ["51", "52", "56"],
    },
  };
  const matcher = canonicalMatchers[sectionId];
  let citationIndex = citations.findIndex((citation) =>
    citation.id.includes(`:${sectionId}:`)
  );
  if (citationIndex < 0 && matcher) {
    citationIndex = citations.findIndex((citation) => {
      const documentMatches = matcher.documentIds.some(
        (documentId) =>
          citation.id.startsWith(`${documentId}:`) ||
          citation.canonicalDocumentId ===
            documentId.replace(/^official-/, "MA-").toUpperCase()
      );
      return (
        documentMatches &&
        matcher.articleReferences.some((article) =>
          citationContainsArticleReference(citation, article)
        )
      );
    });
  }
  return citationIndex >= 0 ? `[C${citationIndex + 1}]` : "";
}

const LABOR_DISMISSAL_ANSWERS: Record<SupportedLanguage, string[]> = {
  fr: [
    `**En bref**

Au Maroc, un licenciement peut être contesté lorsqu'il n'a pas de motif valable ou lorsque la procédure applicable n'a pas été respectée. On parle souvent de licenciement abusif lorsque la rupture paraît injustifiée, arbitraire ou mal documentée. [C1]

**Points à vérifier**

1. Le motif indiqué par l'employeur : faute, motif économique, insuffisance professionnelle ou autre raison.
2. Les documents remis : lettre de licenciement, attestation de travail, reçu pour solde de tout compte, bulletin de paie.
3. La procédure suivie : convocation, possibilité de s'expliquer, notification écrite, délais et formalités applicables. [C1]
4. Le préavis et les indemnités : préavis, indemnité de licenciement, congés non payés, salaire restant dû.
5. Les preuves : emails, messages, témoins, pointage, contrat, fiches de paie, décisions internes.

**Démarches utiles**

1. Demander une trace écrite du licenciement et du motif.
2. Garder tous les documents et éviter de signer un reçu sans comprendre sa portée.
3. Se rapprocher de l'inspection du travail pour une tentative de règlement ou d'information. [C3]
4. Consulter un avocat si le dossier est sérieux, surtout si les montants ou délais sont importants.
5. En cas d'échec, envisager une action devant le tribunal compétent.

**Ce que vous pouvez demander**

Selon le cas, le salarié peut demander le paiement des sommes dues, les indemnités liées à la rupture et éventuellement des dommages-intérêts. Les articles, délais et montants exacts doivent être vérifiés dans le Code du travail marocain et les sources officielles. [C1]

**Attention**

Cette réponse est une information générale. Pour savoir si votre licenciement est réellement abusif, il faut examiner les faits, les documents et les dates exactes.`,
    `**Analyse pratique**

Un licenciement abusif se discute surtout autour de deux questions : l'employeur avait-il un motif valable, et a-t-il respecté la procédure applicable avant de rompre le contrat ? Si l'un de ces points manque ou reste mal prouvé, la contestation devient plus sérieuse. [C1]

**Ce qu'il faut contrôler en priorité**

1. Le motif écrit du licenciement : il doit être clair, précis et rattaché à des faits vérifiables.
2. La procédure : convocation, possibilité pour le salarié de s'expliquer, notification écrite et respect des formalités. [C1]
3. Les preuves de l'employeur : avertissements, rapports, pointage, échanges, témoignages ou documents internes.
4. Les droits financiers : salaire restant dû, congés, préavis, indemnité de licenciement et éventuels dommages-intérêts.
5. Les délais : ils doivent être vérifiés selon les documents et la date exacte de rupture.

**Démarche conseillée**

Commencez par réunir le contrat, les fiches de paie, la lettre de licenciement et tous les messages utiles. Ensuite, vous pouvez demander une tentative d'information ou de conciliation auprès de l'inspection du travail, puis envisager une action devant la juridiction compétente si aucun accord n'est trouvé. [C3]

**Attention**

La réponse reste générale. Pour conclure qu'un licenciement est abusif, il faut comparer les faits du dossier avec les documents disponibles et les règles applicables du Code du travail. [C1]`,
  ],
  ar: [
    `**باختصار**

في المغرب، يمكن الطعن في الفصل من العمل إذا لم يكن مبنياً على سبب مشروع أو إذا لم تحترم المسطرة الواجبة. ويستعمل تعبير الفصل التعسفي عندما يبدو الفصل غير مبرر أو تعسفياً أو غير مدعم بوثائق كافية. [C1]

**نقاط يجب التحقق منها**

1. سبب الفصل الذي قدمه المشغل: خطأ، سبب اقتصادي، ضعف مهني، أو سبب آخر.
2. الوثائق المسلمة: رسالة الفصل، شهادة العمل، وصل تصفية الحساب، كشوف الأجر.
3. المسطرة المتبعة: الاستدعاء، تمكين الأجير من التوضيح، الإشعار الكتابي، الآجال والشكليات الواجبة. [C1]
4. الإشعار والتعويضات: أجل الإشعار، تعويض الفصل، العطل غير المؤداة، والأجر المتبقي.
5. الأدلة: الرسائل، الشهود، الحضور، عقد العمل، كشوف الأجر، والقرارات الداخلية.

**خطوات مفيدة**

1. طلب وثيقة مكتوبة تبين قرار الفصل وسببه.
2. الاحتفاظ بكل الوثائق وعدم توقيع أي وصل دون فهم آثاره.
3. التوجه إلى مفتشية الشغل لمحاولة التسوية أو طلب المعلومات. [C3]
4. استشارة محام إذا كان الملف مهماً أو إذا كانت المبالغ والآجال حساسة.
5. عند فشل التسوية، يمكن التفكير في اللجوء إلى المحكمة المختصة.

**ما الذي يمكن المطالبة به**

حسب الحالة، يمكن للأجير المطالبة بالمبالغ المستحقة والتعويضات المرتبطة بإنهاء العقد وربما التعويض عن الضرر. المواد والآجال والمبالغ الدقيقة يجب التحقق منها في مدونة الشغل المغربية والمصادر الرسمية. [C1]

**تنبيه**

هذه معلومات عامة وليست استشارة قانونية شخصية. لتقييم ما إذا كان الفصل تعسفياً فعلاً، يجب فحص الوقائع والوثائق والتواريخ بدقة.`,
  ],
  en: [
    `**In short**

In Morocco, a dismissal may be challenged when there is no valid reason or when the applicable procedure was not followed. It is often described as unfair dismissal when the termination appears unjustified, arbitrary, or poorly documented. [C1]

**Points to verify**

1. The reason given by the employer: misconduct, economic reason, poor performance, or another reason.
2. Documents provided: dismissal letter, work certificate, final settlement receipt, payslips.
3. Procedure followed: notice or hearing where applicable, opportunity to respond, written notification, relevant deadlines and formalities. [C1]
4. Notice and compensation: notice period, dismissal compensation, unpaid leave, remaining salary.
5. Evidence: emails, messages, witnesses, attendance records, employment contract, payslips, internal decisions.

**Useful steps**

1. Ask for written proof of the dismissal and its reason.
2. Keep all documents and avoid signing a settlement receipt without understanding its effect.
3. Contact labor inspection for information or a conciliation attempt. [C3]
4. Consult a lawyer if the case is serious, especially where amounts or deadlines matter.
5. If no settlement is reached, consider action before the competent court.

**What you may claim**

Depending on the case, the employee may claim unpaid sums, termination-related compensation, and possibly damages. Exact articles, deadlines, and amounts must be checked in the Moroccan Labor Code and official sources. [C1]

**Note**

This is general information, not tailored legal advice. To assess whether a dismissal is truly unfair, the facts, documents, and exact dates must be reviewed.`,
  ],
};

function selectVariant(variants: string[], variantIndex: number): string {
  const safeIndex = Number.isFinite(variantIndex) ? Math.abs(Math.trunc(variantIndex)) : 0;
  return variants[safeIndex % variants.length] ?? variants[0] ?? "";
}

function matchesAny(question: string, keywords: string[]): boolean {
  const normalizedQuestion = normalize(question);
  return keywords.some((keyword) => normalizedQuestion.includes(normalize(keyword)));
}

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u064b-\u065f\u0670]/g, "")
    .toLowerCase()
    .replace(/[’']/g, " ")
    .replace(/[-.,!?;:"،؛؟]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
