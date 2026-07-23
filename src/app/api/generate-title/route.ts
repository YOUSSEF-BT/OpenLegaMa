import { NextRequest, NextResponse } from 'next/server';
import Groq from "groq-sdk";
import { getLanguageCode } from "@/lib/language-detection";
import {
  buildFallbackTitle,
  readJsonObject,
  sanitizeGeneratedTitle,
  sanitizeTextInput,
  TITLE_LIMITS,
} from "@/lib/api-guardrails";
import { sanitizeForLogging } from "@/lib/security";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const SYSTEM_PROMPTS: Record<string, string> = {
  fr: "Tu es un assistant qui génère des titres courts pour des conversations juridiques. Ton but est de produire un titre de 2 à 5 mots maximum qui résume le sujet principal. Sois concis et informatif. Ne mets pas de ponctuation, ni de guillemets. Retourne uniquement le titre.",
  ar: "أنت مساعد يولد عناوين قصيرة للمحادثات القانونية. هدفك هو إنتاج عنوان من 2 إلى 5 كلمات كحد أقصى يلخص الموضوع الرئيسي. كن موجزاً ومعلوماتياً. لا تضع علامات ترقيم أو اقتباسات. أعد العنوان فقط.",
  en: "You are an assistant that generates short titles for legal conversations. Your goal is to produce a title of maximum 2-5 words that summarizes the main topic. Be concise and informative. Do not include punctuation or quotes. Output only the title."
};

export async function POST(request: NextRequest) {
  try {
    const parsedBody = await readJsonObject(request, 48 * 1024);
    if (!parsedBody.ok) {
      return NextResponse.json(
        { error: parsedBody.problem.message },
        { status: parsedBody.problem.status }
      );
    }

    const { messages } = parsedBody.data;

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: 'Messages requis' }, { status: 400 });
    }

    // Find the first user message
    const firstUserMessage = messages.find((m: { role: string }) => m.role === 'user');

    if (!firstUserMessage || !firstUserMessage.content) {
      return NextResponse.json({ title: 'Conversation sans message' });
    }

    const content = sanitizeTextInput(firstUserMessage.content, TITLE_LIMITS.maxSourceChars);
    if (!content) {
      return NextResponse.json({ title: 'Conversation' });
    }

    // Detect language
    let language = getLanguageCode(content);
    if (!['fr', 'ar', 'en'].includes(language)) {
      language = 'fr';
    }

    // If GROQ_API_KEY not set, use simple fallback
    if (!process.env.GROQ_API_KEY) {
      console.warn('[GenerateTitle] GROQ_API_KEY not set, using fallback title');
      return NextResponse.json({ title: buildFallbackTitle(content) });
    }

    try {
      const response = await groq.chat.completions.create({
        model: "llama-3.1-8b-instant",
        messages: [
          {
            role: "system",
            content: SYSTEM_PROMPTS[language]
          },
          {
            role: "user",
            content: `Generate a title for this conversation:\n\n${content}`
          }
        ],
        temperature: 0.4,
        max_tokens: 20,
      });

      const title = sanitizeGeneratedTitle(response.choices[0]?.message?.content);

      return NextResponse.json({ title });
    } catch (groqError) {
      console.error('[GenerateTitle] Groq API error:', sanitizeForLogging(groqError));
      return NextResponse.json({ title: buildFallbackTitle(content) });
    }

  } catch (error) {
    console.error('[GenerateTitle] Error:', sanitizeForLogging(error));
    return NextResponse.json({ error: 'Erreur lors de la génération du titre' }, { status: 500 });
  }
}
