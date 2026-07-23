import { readFileSync } from "node:fs";
import path from "node:path";

const processInstanceId = `${process.pid}-${Date.now().toString(36)}`;

function readText(filePath: string): string | null {
  try {
    return readFileSync(filePath, "utf8").trim() || null;
  } catch {
    return null;
  }
}

function readGitCommit(): string {
  const configured = process.env.GIT_COMMIT?.trim();
  if (configured) return configured;

  const gitDirectory = path.join(process.cwd(), ".git");
  const head = readText(path.join(gitDirectory, "HEAD"));
  if (!head) return "unknown";
  if (!head.startsWith("ref:")) return head;

  const reference = head.slice(4).trim();
  return readText(path.join(gitDirectory, reference)) ?? "unknown";
}

export function getRuntimeBuildInfo(): {
  serverBuildId: string;
  gitCommit: string;
} {
  return {
    serverBuildId:
      process.env.OPENLEGAMA_BUILD_ID?.trim() ||
      readText(path.join(process.cwd(), ".next", "BUILD_ID")) ||
      `development-${processInstanceId}`,
    gitCommit: readGitCommit(),
  };
}
