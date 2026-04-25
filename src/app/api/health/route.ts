import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    version: "1.0.0",
    services: {
      languageDetection: true,
      chatApi: true,
      groq: process.env.GROQ_API_KEY ? true : false
    }
  });
}