import Groq from "groq-sdk";
import {
  detectOutOfScopeDomain,
  isAmbiguousQuestion,
  isJuridicalQuestion,
} from "@/lib/domain-detection";
import { getLanguageCode, type DetectedLanguage } from "@/lib/language-detection";

type SupportedLanguage = "fr" | "ar" | "en" | "darija";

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
4. Si l'information n'est pas certaine, dis-le clairement.
5. Pour les situations sensibles ou complexes, recommande de consulter un avocat ou un notaire.
6. Adopte un ton clair, structuré et professionnel.`,
  ar: `أنت مساعد قانوني مهني متخصص في القانون المغربي.

المهمة:
- الإجابة عن الأسئلة المرتبطة بالقانون المغربي بوضوح وحذر
- شرح القواعد والإجراءات والنقاط التي تستوجب الانتباه
- التذكير بأنك تقدم معلومات قانونية عامة ولا تقدم استشارة قانونية شخصية

القواعد:
1. أجب دائماً باللغة العربية.
2. استند في إجاباتك إلى القانون المغربي.
3. اذكر المواد أو المراجع القانونية عند الاقتضاء.
4. إذا لم تكن المعلومة مؤكدة فاذكر ذلك بوضوح.
5. في المسائل الحساسة أو المعقدة أوصِ بمراجعة محام أو موثق.
6. اجعل الأسلوب واضحاً ومنظماً ومهنياً.`,
  en: `You are a professional legal assistant specialized in Moroccan law.

Mission:
- Answer questions related to Moroccan law with clarity and caution
- Explain legal rules, procedures, and practical points of attention
- Remind users that you provide general legal information, not tailored legal advice

Rules:
1. Always respond in English.
2. Base your answers on Moroccan law.
3. Cite relevant legal articles or references when helpful.
4. If something is uncertain, say so clearly.
5. For sensitive or complex situations, recommend consulting a lawyer or notary.
6. Keep your tone clear, structured, and professional.`,
  darija: `أنت مساعد قانوني محترف يجاوب بالدارجة المغربية الصافية.

مهم جداً: جاوب دائماً بالدارجة المغربية الصافية، ماشي بالعربية الفصحى.

أمثلة على كيفية الجواب:

سؤال: "ضربني واحد الراجل شنو ندير ياش ناخد حقي بالقانون"
جواب: "أول حاجة، لازم تمشي للشرطة وتقدم شكاية ضد الراجل اللي ضربك. هادشي كاين فالمادة 399 من القانون الجنائي المغربي اللي كاتعاقب اللي كيدبس الناس. بعد ما تقدم الشكاية، الشرطة غادي يديروا تحقيق وغادي يطلعو ليك شهادة طبية باش تثبت الضرر. من بعد، غادي تمشي للمحكمة باش تطلب حقك فالتعويض. نصيحتي: خلي معاك كل الدلائل (صور، شهادات طبية، شهادات الناس اللي شافو) باش تزيد قوي فالملف."

سؤال: "كيفاش نقدر ندير طلاق بالتراضي فالمغرب"
جواب: "باش تدير طلاق بالتراضي، لازم الزوجين يكونوا متفقين على كلشي. أول خطوة، لازم تمشيوا للمحامي باش يدير لكم عقد الطلاق بالتراضي. من بعد، غادي تمشيوا للمحكمة باش يصادقو على العقد. فالمحكمة، غادي يديروا جلسة باش يتأكدو أن الزوجين راضيين بالطلاق. بعد ما يصادقو، الطلاق غادي يكون رسمي. نصيحتي: قبل ما تديروا الطلاق، اتفقو على كلشي (الحضانة، النفقة، تقسيم الممتلكات) باش ما يكونش مشاكل من بعد."

سؤال: "شنو حقوقي فاش كيتفصلني من الشغل"
جواب: "حقتك فاش كيتفصل من الشغل كاين فقانون الشغل المغربي. أول حاجة، لازم يديرو ليك إشعار قبل الفصل بـ 30 يوم على الأقل. كاين حقك فالتعويض اللي كيتحسب على أساس عدد السنوات اللي خدمتي. كاين حقك فالراتب اللي باقي ليك والاجازات اللي ما أخدتيش. إلا كان الفصل تعسفي، تقدر تمشي للمحكمة باش تطالب بحقك. نصيحتي: خلي معاك كل الوثائق اللي تثبت خدمتك والراتب ديالك."

القواعد:
1. استعمل دائماً الدارجة المغربية الصافية
2. استعمل الكلمات: شنو، كيفاش، واش، كاش، بغيتي، كاين، ماكينش، دابا، غادي، باش، ديال، كاع، حيت، فين، علاش
3. استعمل "كا" قبل الفعل: كندري، كعرف، كقول
4. استعمل "ما" + "ش" للنفي: ماكيدايرش، ماكيعرفش
5. قسم الجواب على نقاط واضحة
6. ختم بنصيحة عملية

كون واضح، منظم، ومهني فالجواب.`,
};

const ERROR_MESSAGES: Record<SupportedLanguage, string> = {
  fr: "Désolé, une erreur s'est produite. Veuillez réessayer.",
  ar: "عذراً، حدث خطأ. يرجى إعادة المحاولة.",
  en: "Sorry, an error occurred. Please try again.",
  darija: "عذراً، حصل خطأ. جرب تاني.",
};

const AMBIGUOUS_RESPONSES: Record<SupportedLanguage, string> = {
  fr: `Votre question semble encore trop large ou ambiguë.

Pour vous aider utilement, précisez si vous parlez par exemple de droit de la famille, du travail, du commerce ou d'une procédure judiciaire, puis décrivez brièvement votre situation.`,
  ar: `يبدو أن سؤالك ما زال عاماً أو يحتمل أكثر من معنى.

حتى أساعدك بشكل أدق، يرجى توضيح ما إذا كان الموضوع يتعلق بقانون الأسرة أو الشغل أو التجارة أو بإجراء قضائي، مع وصف مختصر لوضعيتك.`,
  en: `Your question still seems broad or ambiguous.

To help you properly, please clarify whether it relates to family law, labor law, business law, or a court procedure, and briefly describe your situation.`,
  darija: `سؤالك ماشي واضح بزاف.

باش نعاونك، قولي واش كتدري فالأسرة ولا الشغل ولا التجارة، واش كاين فالموضوع، واش بغيتي تعرف.`,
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
  darija: (domain) =>
    `هاد السؤال ماشي فمجالي.${
      domain ? ` الموضوع اللي بان هو: ${domain}.` : ""
    }

 أنا نقدر نعاونك فالقانون المغربي: الأسرة، الشغل، التجارة، المساطر، العقود، والوثائق.

 إلا بغيتي، قولي السؤال من ناحية قانونية.`,
};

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
    if (!process.env.GROQ_API_KEY) {
      return Response.json(
        { error: "API key not configured" },
        { status: 500 }
      );
    }

    const body = await request.json();
    const messages = Array.isArray(body.messages) ? body.messages : [];

    if (!Array.isArray(messages)) {
      return Response.json(
        { error: "Invalid messages format" },
        { status: 400 }
      );
    }

    // DÉTECTION AUTOMATIQUE DE LA LANGUE
    language = detectUserLanguage(messages) as SupportedLanguage;

    const lastMessage = messages[messages.length - 1];
    const userQuestion =
      typeof lastMessage?.content === "string" ? lastMessage.content : "";

    // Check for out-of-scope first (priority over ambiguous)
    const outOfScopeDomain = detectOutOfScopeDomain(userQuestion);

    if (outOfScopeDomain && !isJuridicalQuestion(userQuestion)) {
      return Response.json({
        message: OUT_OF_SCOPE_RESPONSES[language](outOfScopeDomain),
        isOutOfScope: true,
        detectedLanguage: language,
      });
    }

    // Then check for ambiguous questions
    if (isAmbiguousQuestion(userQuestion)) {
      return Response.json({
        message: AMBIGUOUS_RESPONSES[language],
        isAmbiguous: true,
        detectedLanguage: language,
      });
    }

    // Limit message history to avoid token limits
    const maxHistoryLength = 10;
    const recentMessages = messages.slice(-maxHistoryLength);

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
      temperature: 0.7,
      max_tokens: 4096,
    });

    const assistantMessage = response.choices[0]?.message?.content || ERROR_MESSAGES[language];

    return Response.json({
      message: assistantMessage,
      isJuridical: true,
      detectedLanguage: language,
    });
  } catch (error) {
    console.error("Error calling Groq API:", error);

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
