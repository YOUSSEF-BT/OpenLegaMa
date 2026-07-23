export interface ParsedLegalReferences {
  lawReferences: string[];
  articleReferences: string[];
  documentIds: string[];
  domains: string[];
}

const ARABIC_DIGITS: Record<string, string> = {
  "٠": "0",
  "١": "1",
  "٢": "2",
  "٣": "3",
  "٤": "4",
  "٥": "5",
  "٦": "6",
  "٧": "7",
  "٨": "8",
  "٩": "9",
};

const DOCUMENT_ALIASES: Array<{
  id: string;
  domain: string;
  pattern: RegExp;
}> = [
  {
    id: "official-code-travail-65-99",
    domain: "labor",
    pattern: /\b(?:moroccan )?(?:labou?r|employment) code\b|\bcode du travail\b|(?:مدونة الشغل|قانون الشغل)/,
  },
  {
    id: "official-code-famille-70-03",
    domain: "family",
    pattern: /\b(?:moroccan )?family code\b|\bcode de la famille\b|(?:مدونة الاسرة|قانون الاسرة)/,
  },
  {
    id: "official-procedure-penale-22-01",
    domain: "criminal-procedure",
    pattern: /\b(?:criminal procedure code|code de procedure penale)\b|(?:قانون المسطرة الجنائية|المسطرة الجنائية)/,
  },
  {
    id: "official-procedure-civile-58-25",
    domain: "procedure",
    pattern: /\b(?:civil procedure code|code de procedure civile|procedure civile)\b|(?:قانون المسطرة المدنية|المسطرة المدنية)/,
  },
  {
    id: "official-code-penal",
    domain: "criminal",
    pattern: /\b(?:criminal code|penal code|code penal)\b|(?:القانون الجنائي|مجموعة القانون الجنائي)/,
  },
  {
    id: "official-code-commerce-15-95",
    domain: "business",
    pattern: /\b(?:commercial code|code de commerce)\b|(?:مدونة التجارة|القانون التجاري)/,
  },
  {
    id: "official-obligations-contrats",
    domain: "contracts",
    pattern: /\b(?:dahir|code) des obligations et des contrats\b|\bcode of obligations and contracts\b|(?:قانون الالتزامات والعقود)/,
  },
  {
    id: "official-protection-consommateur-31-08",
    domain: "consumer",
    pattern: /\b(?:consumer protection law|protection du consommateur)\b|(?:قانون حماية المستهلك)/,
  },
  {
    id: "official-donnees-personnelles-09-08",
    domain: "data-protection",
    pattern: /\b(?:personal data protection law|protection des donnees personnelles|loi 09[.-]08)\b|(?:قانون حماية المعطيات الشخصية|القانون 09[.-]08)/,
  },
  {
    id: "official-baux-commerciaux-49-16",
    domain: "commercial-leases",
    pattern: /\b(?:commercial leases? law|baux? commercia(?:l|ux)|loi 49[.-]16)\b|(?:قانون الكراء التجاري|القانون 49[.-]16)/,
  },
  {
    id: "official-baux-habitation-professionnels-67-12",
    domain: "residential-leases",
    pattern: /\b(?:residential leases? law|baux? d habitation|loi 67[.-]12)\b|(?:قانون كراء السكن|القانون 67[.-]12)/,
  },
  {
    id: "official-societes-5-96",
    domain: "corporate",
    pattern: /\b(?:law|loi) (?:n(?:o|°)? )?5[.-]96\b|(?:القانون رقم )?5[.-]96/,
  },
  {
    id: "official-etablissements-credit-103-12",
    domain: "banking",
    pattern: /\b(?:banking law|etablissements de credit|loi 103[.-]12)\b|(?:قانون مؤسسات الائتمان|القانون 103[.-]12)/,
  },
];

function normalizeText(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[٠-٩]/g, (digit) => ARABIC_DIGITS[digit] ?? digit)
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .toLowerCase()
    .replace(/[’']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeLegalReference(value: string): string {
  const normalized = normalizeText(value).replace(/\s+/g, "");
  const match = normalized.match(/(\d{1,4}(?:[.-]\d{1,4}){1,2})/);
  return match
    ? match[1]
        .split(/[.-]/)
        .map((part) => String(Number(part)))
        .join("-")
    : normalized;
}

function collectArticleExpression(value: string): Set<string> {
  const references = new Set<string>();
  let remaining = normalizeText(value);

  remaining = remaining.replace(
    /(\d+(?:(?:\s*[.-]\s*)\d+)*)[\s.-]*(bis|ter|quater|مكررة?|مكرر)(?=\s|$|[؟?.,،;:])/gi,
    (match, base: string, suffix: string) => {
      const normalizedBase = base.replace(/\s+/g, "").replace(/\./g, "-");
      const normalizedSuffix = /^مكرر/.test(suffix) ? "bis" : suffix.toLowerCase();
      references.add(`${normalizedBase}-${normalizedSuffix}`);
      return " ".repeat(match.length);
    }
  );
  remaining = remaining.replace(
    /(\d+)\s*[.-]\s*(\d+)/g,
    (match, first: string, second: string) => {
      references.add(`${Number(first)}-${Number(second)}`);
      return " ".repeat(match.length);
    }
  );
  remaining = remaining.replace(
    /(\d+)\s*(?:a|à|to|الى|إلى)\s*(\d+)/gi,
    (match, first: string, second: string) => {
      const start = Number(first);
      const end = Number(second);
      if (end >= start && end - start <= 100) {
        for (let article = start; article <= end; article += 1) {
          references.add(String(article));
        }
      }
      return " ".repeat(match.length);
    }
  );
  for (const match of remaining.matchAll(/\d+/g)) {
    references.add(String(Number(match[0])));
  }
  return references;
}

export function parseLegalReferences(question: string): ParsedLegalReferences {
  const normalized = normalizeText(question);
  const lawReferences = new Set<string>();
  const articleReferences = new Set<string>();

  const lawPatterns = [
    /\b(?:moroccan\s+)?(?:law|loi|dahir|decret(?:-loi)?|arrete|circulaire)(?:\s+marocain(?:e)?)?\s*(?:(?:n(?:o|°)|number)\.?\s*)?(\d{1,3}(?:[.-]\d{1,3}){1,2})\b/gi,
    /(?:القانون|قانون|الظهير|ظهير|المرسوم|مرسوم|القرار|قرار)(?:\s+المغربي)?\s*(?:رقم\s*)?(\d{1,3}(?:[.-]\d{1,3}){1,2})/g,
  ];
  for (const pattern of lawPatterns) {
    for (const match of normalized.matchAll(pattern)) {
      lawReferences.add(normalizeLegalReference(match[1] ?? ""));
    }
  }

  const articlePatterns = [
    /\b(?:article|articles|art\.?)[\s:]*(\d[\d\s,.\-aàetobisterqu]*)/gi,
    /(?:ل?لمادة|المادتان|المادتين|المواد|الفصل|الفصول)[\s:]*(\d[\d\sa-z،,.\-وإلىمكرة]*)/g,
  ];
  for (const pattern of articlePatterns) {
    for (const match of normalized.matchAll(pattern)) {
      for (const reference of collectArticleExpression(match[1] ?? "")) {
        articleReferences.add(reference);
      }
    }
  }

  const matchedDocuments = DOCUMENT_ALIASES.filter(({ pattern }) => {
    pattern.lastIndex = 0;
    return pattern.test(normalized);
  });

  return {
    lawReferences: Array.from(lawReferences),
    articleReferences: Array.from(articleReferences),
    documentIds: Array.from(new Set(matchedDocuments.map(({ id }) => id))),
    domains: Array.from(new Set(matchedDocuments.map(({ domain }) => domain))),
  };
}

export function articleLabelContainsReference(
  articleLabel: string,
  expectedReference: string
): boolean {
  const labelledExpression = normalizeText(articleLabel).match(
    /(?:articles?|المادة|المواد|المادتان|المادتين|الفصل|الفصول)\s+(.+)$/i
  )?.[1];
  return collectArticleExpression(labelledExpression ?? articleLabel).has(
    expectedReference
  );
}
