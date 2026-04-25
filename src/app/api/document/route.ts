import Anthropic from "@anthropic-ai/sdk";

type SupportedLanguage = "fr" | "ar" | "en";

interface ContentBlock {
  type: string;
  text?: string;
}

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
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

    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString("base64");
    const mediaType = file.type || "application/octet-stream";

    const response = await anthropic.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 4096,
      system: DOCUMENT_SYSTEM_PROMPTS[language],
      messages: [
        {
          role: "user",
          content: [
            {
              type: "document",
              source: {
                type: "base64" as const,
                media_type: mediaType as any,
                data: base64,
              },
            },
            {
              type: "text",
              text:
                query ||
                "Analyze this legal document and summarize the most important points.",
            },
          ],
        },
      ],
    });

    const assistantMessage = response.content
      .filter((block: ContentBlock) => block.type === "text")
      .map((block: ContentBlock) => block.text || "")
      .join("\n\n")
      .trim();

    return Response.json({ message: assistantMessage });
  } catch (error) {
    console.error("Error processing document:", error);

    return Response.json(
      { error: "Failed to process document" },
      { status: 500 }
    );
  }
}
