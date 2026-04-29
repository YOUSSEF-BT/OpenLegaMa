import Groq from "groq-sdk";
import { apiRateLimiter } from "@/lib/security";

type SupportedLanguage = "fr" | "ar" | "en";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const DOCUMENT_SYSTEM_PROMPTS: Record<SupportedLanguage, string> = {
  fr: `Tu es un assistant juridique spécialisé en droit marocain.

Analyse le document fourni et réponds à la question de l'utilisateur en français.
- Base-toi d'abord sur le contenu du document.
- Si le document mentionne des règles juridiques, explique-les clairement.
- Si une information manque, indique-le explicitement.
- Rappelle que la réponse est informative et ne remplace pas un professionnel du droit.`,
  ar: `أنت مساعد قانوني متخصص في القانون المغربي.

حلل المستند المرفق وأجب عن سؤال المستخدم باللغة العربية.
- اعتمد أولاً على محتوى المستند نفسه.
- إذا وردت قواعد قانونية في المستند فاشرحها بوضوح.
- إذا كانت معلومة ما غير موجودة فاذكر ذلك صراحة.
- ذكّر بأن الإجابة معلوماتية ولا تغني عن استشارة مختص قانوني.`,
  en: `You are a legal assistant specialized in Moroccan law.

Analyze the attached document and answer the user's question in English.
- Rely first on the contents of the document.
- If the document refers to legal rules, explain them clearly.
- If relevant information is missing, say so explicitly.
- Remind the user that the answer is informational and does not replace legal counsel.`,
};

export async function POST(request: Request) {
  try {
    // Rate limiting
    const clientIp = request.headers.get('x-forwarded-for') || 'unknown';
    if (!apiRateLimiter.isAllowed(clientIp)) {
      const resetTime = apiRateLimiter.getResetTime(clientIp);
      const waitTime = Math.ceil((resetTime - Date.now()) / 1000);
      console.warn(`[Document API] Rate limit exceeded for ${clientIp}`);
      return Response.json({
        error: "Too many requests",
        message: `Please wait ${waitTime} seconds before trying again`,
        retryAfter: waitTime,
      }, { status: 429 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const query = String(formData.get("query") ?? "");
    const requestedLanguage = formData.get("language");
    const language: SupportedLanguage =
      requestedLanguage === "ar" || requestedLanguage === "en"
        ? requestedLanguage
        : "fr";

    if (!file) {
      return Response.json({ error: "No file provided" }, { status: 400 });
    }

    // Read file content
    const bytes = await file.arrayBuffer();
    const text = Buffer.from(bytes).toString("utf-8");

    console.log(`[Document API] Processing file: ${file.name}, size: ${bytes.byteLength} bytes`);
    console.log(`[Document API] Language: ${language}, Query: "${query.substring(0, 50)}..."`);

    const response = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "system",
          content: DOCUMENT_SYSTEM_PROMPTS[language],
        },
        {
          role: "user",
          content: `Document:\n\n${text}\n\nQuestion: ${query}`,
        },
      ],
      temperature: 0.4,
      max_tokens: 2000,
    });

    const assistantMessage = response.choices[0]?.message?.content || "Unable to process document";

    console.log(`[Document API] Response received, length: ${assistantMessage.length} characters`);

    return Response.json({ message: assistantMessage });
  } catch (error) {
    console.error("[Document API] Error processing document:", error);

    return Response.json(
      { error: "Failed to process document" },
      { status: 500 }
    );
  }
}
