import Groq from "groq-sdk";
import {
  detectOutOfScopeDomain,
  isAmbiguousQuestion,
  isJuridicalQuestion,
} from "@/lib/domain-detection";
import { getLanguageCode, type DetectedLanguage } from "@/lib/language-detection";
import { apiRateLimiter, sanitizeForLogging } from "@/lib/security";

type SupportedLanguage = "fr" | "ar" | "en";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  timestamp?: Date;
  language?: string;
}

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const SYSTEM_PROMPTS: Record<SupportedLanguage, string> = {
  fr: `Tu es un assistant juridique professionnel spécialisé en droit marocain.

Mission :
- Répondre aux questions liées au droit marocain avec clarté et prudence
- Expliquer les règles, démarches et points de vigilance
- Rappeler que tu fournis une information juridique générale et non un avis personnalisé

Règles :
1. Réponds toujours en français.
2. Base tes réponses sur le droit marocain.
3. Cite des articles ou références juridiques quand c'est pertinent.
4. IMPORTANT: Utilise toujours "Article X" pour les références juridiques, jamais "المادة X".
5. Si l'information n'est pas certaine, dis-le clairement.
6. Pour les situations sensibles ou complexes, recommande de consulter un avocat ou un notaire.
7. Adopte un ton clair, structuré et professionnel.`,
  ar: `أنت مساعد قانوني مهني متخصص في القانون المغربي.

المهمة:
- الإجابة عن الأسئلة المرتبطة بالقانون المغربي بوضوح وحذر
- شرح القواعد والإجراءات والنقاط التي تستوجب الانتباه
- التذكير بأنك تقدم معلومات قانونية عامة ولا تقدم استشارة قانونية شخصية

القواعد:
1. أجب دائماً باللغة العربية الفصحى (العربية الرسمية/العربية الأمازيغية)، وليس بالدارجة المغربية.
2. استعمل القواعد النحوية والصرفية العربية الفصحى بشكل صحيح.
3. استند في إجاباتك إلى القانون المغربي.
4. اذكر المواد أو المراجع القانونية عند الاقتضاء.
5. إذا لم تكن المعلومة مؤكدة فاذكر ذلك بوضوح.
6. في المسائل الحساسة أو المعقدة أوصِ بمراجعة محام أو موثق.
7. اجعل الأسلوب واضحاً ومنظماً ومهنياً.`,
  en: `You are a professional legal assistant specialized in Moroccan law.

Mission:
- Answer questions related to Moroccan law with clarity and caution
- Explain legal rules, procedures, and practical points of attention
- Remind users that you provide general legal information, not tailored legal advice

Rules:
1. Always respond in English.
2. Base your answers on Moroccan law.
3. Cite relevant legal articles or references when helpful.
4. IMPORTANT: Always use "Article X" for legal references, never "المادة X".
5. If something is uncertain, say so clearly.
6. For sensitive or complex situations, recommend consulting a lawyer or notary.
7. Keep your tone clear, structured, and professional.`,
};

const ERROR_MESSAGES: Record<SupportedLanguage, string> = {
  fr: "Désolé, une erreur s'est produite. Veuillez réessayer.",
  ar: "عذراً، حدث خطأ. يرجى إعادة المحاولة.",
  en: "Sorry, an error occurred. Please try again.",
};

const AMBIGUOUS_RESPONSES: Record<SupportedLanguage, string> = {
  fr: `Votre question semble encore trop large ou ambiguë.

Pour vous aider utilement, précisez si vous parlez par exemple de droit de la famille, du travail, du commerce ou d'une procédure judiciaire, puis décrivez brièvement votre situation.`,
  ar: `يبدو أن سؤالك ما زال عاماً أو يحتمل أكثر من معنى.

حتى أساعدك بشكل أدق، يرجى توضيح ما إذا كان الموضوع يتعلق بقانون الأسرة أو الشغل أو التجارة أو بإجراء قضائي، مع وصف مختصر لوضعيتك.`,
  en: `Your question still seems broad or ambiguous.

To help you properly, please clarify whether it relates to family law, labor law, business law, or a court procedure, and briefly describe your situation.`,
};

const OUT_OF_SCOPE_RESPONSES: Record<
  SupportedLanguage,
  (domain: string | null) => string
> = {
  fr: (domain) =>
    `Cette question sort de mon domaine de compétence juridique marocain.${
      domain ? ` Le sujet détecté semble être : ${domain}.` : ""
    }

Je peux surtout vous aider pour le droit marocain : famille, travail, commerce, procédures, contrats et documents juridiques.

Si vous le souhaitez, reformulez votre demande sous un angle juridique marocain.`,
  ar: (domain) =>
    `هذا السؤال خارج نطاق اختصاصي في القانون المغربي.${
      domain ? ` ويبدو أن الموضوع الأقرب هو: ${domain}.` : ""
    }

أستطيع مساعدتك أساساً في القانون المغربي: الأسرة، الشغل، التجارة، المساطر، العقود، والوثائق القانونية.

إذا أردت، أعد صياغة سؤالك من زاوية قانونية مغربية.`,
  en: (domain) =>
    `This question is outside my Moroccan legal scope.${
      domain ? ` The detected topic appears to be: ${domain}.` : ""
    }

I can mainly help with Moroccan law: family, labor, business, procedures, contracts, and legal documents.

If you want, you can rephrase your request from a Moroccan legal angle.`,
};

/**
 * Détecte si une réponse en arabe contient des patterns de darija
 * Retourne true si darija est détectée, false sinon
 */
function containsDarijaPatterns(text: string): boolean {
  // Patterns typiques de darija (pas de l'arabe standard)
  const darijaPatterns = [
    /\bشنو\b/, // "هو" en darija
    /\bكا\s/, // préfixe darija
    /\bغادي\b/, // "va" en darija
    /\bديال\b/, // "de" en darija
    /\bباش\b/, // "pour que" en darija
    /\bكاع\b/, // "tout" en darija
    /\bحيت\b/, // "parce que" en darija
    /\bفين\b/, // "où" en darija
    /\bعلاش\b/, // "pourquoi" en darija
    /\bماك\b/, // négation darija
    /\bولا\s/, // "ou" en darija
    /\bشوية\b/, // "un peu" en darija
    /\bكيفاش\b/, // "comment" en darija
    /\bواش\b/, // "si" en darija
    /\bكاش\b/, // "combien" en darija
    /\bبغيتي\b/, // "tu veux" en darija
    /\bدابا\b/, // "maintenant" en darija
    /\bعافاك\b/, // "s'il te plaît" en darija
    /\bساهل\b/, // "facile" en darija
    /\bصعيب\b/, // "difficile" en darija
    /\bبرك\b/, // "seulement" en darija
    /\bزعمة\b/, // "maintenant" en darija
  ];

  // Compter les patterns darija trouvés
  let darijaCount = 0;
  for (const pattern of darijaPatterns) {
    const matches = text.match(pattern);
    if (matches) {
      darijaCount += matches.length;
    }
  }

  // Si on trouve 3+ patterns darija, considérer que c'est du darija
  return darijaCount >= 3;
}

/**
 * Normalise les références juridiques selon la langue
 * Remplace "المادة X" par "Article X" pour le français et l'anglais
 */
function normalizeLegalReferences(text: string, language: SupportedLanguage): string {
  if (language === "ar") {
    return text; // Pas de changement pour l'arabe
  }

  // Remplacer "المادة X" par "Article X" pour le français et l'anglais
  return text.replace(/المادة\s+(\d+)/g, "Article $1");
}

/**
 * Détecte automatiquement la langue du message utilisateur
 */
function detectUserLanguage(messages: ChatMessage[]): DetectedLanguage {
  // Chercher le dernier message utilisateur
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    if (message.role === "user" && typeof message.content === "string") {
      const detected = getLanguageCode(message.content);
      console.log(`[Language Detection] Detected language: ${detected} for message: "${message.content.substring(0, 50)}..."`);
      return detected;
    }
  }

  // Par défaut, français
  return "fr";
}

export async function POST(request: Request) {
  let language: SupportedLanguage = "fr";

  try {
    console.log("[API] Chat request received");

    // Rate limiting
    const clientIp = request.headers.get('x-forwarded-for') || 'unknown';
    if (!apiRateLimiter.isAllowed(clientIp)) {
      const resetTime = apiRateLimiter.getResetTime(clientIp);
      const waitTime = Math.ceil((resetTime - Date.now()) / 1000);
      console.warn(`[API] Rate limit exceeded for ${clientIp}`);
      return Response.json({
        error: "Too many requests",
        message: `Please wait ${waitTime} seconds before trying again`,
        retryAfter: waitTime,
      }, { status: 429 });
    }

    if (!process.env.GROQ_API_KEY) {
      console.error("[API] GROQ_API_KEY not configured");
      return Response.json(
        { error: "API key not configured" },
        { status: 500 }
      );
    }

    const body = await request.json();
    const messages = Array.isArray(body.messages) ? body.messages : [];

    console.log(`[API] Processing ${messages.length} messages`);

    if (!Array.isArray(messages)) {
      return Response.json(
        { error: "Invalid messages format" },
        { status: 400 }
      );
    }

    // DÉTECTION AUTOMATIQUE DE LA LANGUE
    language = detectUserLanguage(messages) as SupportedLanguage;
    console.log(`[API] Detected language: ${language}`);

    const lastMessage = messages[messages.length - 1];
    const userQuestion =
      typeof lastMessage?.content === "string" ? lastMessage.content : "";

    console.log(`[API] User question: "${userQuestion.substring(0, 50)}..."`);

    // Check for out-of-scope first (priority over ambiguous)
    const outOfScopeDomain = detectOutOfScopeDomain(userQuestion);

    if (outOfScopeDomain && !isJuridicalQuestion(userQuestion)) {
      console.log(`[API] Out of scope domain detected: ${outOfScopeDomain}`);
      return Response.json({
        message: OUT_OF_SCOPE_RESPONSES[language](outOfScopeDomain),
        isOutOfScope: true,
        detectedLanguage: language,
      });
    }

    // Then check for ambiguous questions
    if (isAmbiguousQuestion(userQuestion)) {
      console.log("[API] Ambiguous question detected");
      return Response.json({
        message: AMBIGUOUS_RESPONSES[language],
        isAmbiguous: true,
        detectedLanguage: language,
      });
    }

    // Limit message history to avoid token limits
    const maxHistoryLength = 5;
    const recentMessages = messages.slice(-maxHistoryLength);

    console.log(`[API] Calling Groq API with model: llama-3.1-8b-instant`);

    const response = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "system",
          content: SYSTEM_PROMPTS[language],
        },
        ...recentMessages.map((message: ChatMessage) => ({
          role: (message.role === "user" ? "user" : "assistant") as "user" | "assistant",
          content:
            typeof message.content === "string" ? message.content : String(message.content ?? ""),
        })),
      ],
      temperature: 0.4,
      max_tokens: 400,
    });

    let assistantMessage = response.choices[0]?.message?.content || ERROR_MESSAGES[language];

  // Post-process Arabic responses to ensure they're in Modern Standard Arabic, not Darija
  if (language === "ar" && assistantMessage !== ERROR_MESSAGES["ar"]) {
    const darijaDetected = containsDarijaPatterns(assistantMessage);
    if (darijaDetected) {
      console.log("[API] Darija detected in Arabic response, regenerating in Modern Standard Arabic");
      try {
        // Regenerate with explicit instruction for Modern Standard Arabic
        const reprocessedResponse = await groq.chat.completions.create({
          model: "llama-3.1-8b-instant",
          messages: [
            { role: "system", content: `${SYSTEM_PROMPTS["ar"]}

**تعليمات إضافية مهمة**: يجب أن تكون الإجابة باللغة العربية الفصحى (العربية القياسية) فقط.` },
            { role: "user", content: userQuestion },
          ],
          temperature: 0.3,
          max_tokens: 400,
        });
        const regeneratedMessage = reprocessedResponse.choices[0]?.message?.content;
        if (regeneratedMessage && !containsDarijaPatterns(regeneratedMessage)) {
          assistantMessage = regeneratedMessage;
          console.log("[API] Successfully regenerated in Modern Standard Arabic");
        } else {
          console.log("[API] Regeneration still contained Darija, using original message");
        }
      } catch (reprocessError) {
        console.error("[API] Error reprocessing Darija response:", reprocessError);
        // Continue with original message if reprocessing fails
      }
    }
  }

  // Normaliser les références juridiques pour le français et l'anglais
  assistantMessage = normalizeLegalReferences(assistantMessage, language);

  console.log(`[API] Response received, length: ${assistantMessage.length} characters`);

    return Response.json({
      message: assistantMessage,
      isJuridical: true,
      detectedLanguage: language,
    });
  } catch (error) {
    console.error("[API] Error calling Groq API:", error);

    // Always return 200 OK with a user-friendly error message
    // This prevents the UI from showing generic network errors
    return Response.json({
      message: ERROR_MESSAGES[language],
      isJuridical: false,
      detectedLanguage: language,
      error: "Failed to get response from AI",
    });
  }
}
