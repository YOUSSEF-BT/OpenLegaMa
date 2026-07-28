import { NextResponse } from "next/server";
import { SOURCE_REVIEW_DATE } from "@/lib/legal-sources";
import { getLegalCorpusStats } from "@/lib/legal-rag";
import { getRuntimeBuildInfo } from "@/lib/runtime-build";
import { isPasswordResetEmailEnabled } from "@/lib/password-reset-availability";

export async function GET() {
  const legalCorpus = getLegalCorpusStats();
  const groqConfigured = Boolean(process.env.GROQ_API_KEY);
  const corpusReady = legalCorpus.failures === 0 && legalCorpus.documents > 0;
  const status = groqConfigured && corpusReady ? "healthy" : "degraded";
  const build = getRuntimeBuildInfo();

  return NextResponse.json({
    status,
    timestamp: new Date().toISOString(),
    version: "1.0.1",
    server_build_id: build.serverBuildId,
    git_commit: build.gitCommit,
    environment: process.env.NODE_ENV ?? "development",
    uptimeSeconds: Math.round(process.uptime()),
    services: {
      languageDetection: true,
      chatApi: true,
      groqConfigured,
      passwordResetEmailEnabled: isPasswordResetEmailEnabled(),
      sendGridConfigured: Boolean(process.env.SENDGRID_API_KEY && process.env.SENDGRID_FROM_EMAIL),
    },
    legalSources: {
      lastReviewed: SOURCE_REVIEW_DATE,
      ready: corpusReady,
      corpus: legalCorpus,
    },
  }, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
