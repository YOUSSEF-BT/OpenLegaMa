const PROFILE_RETURN_PATH_KEY = "legal-bot-profile-return-path";

function isSafeInternalPath(path: string | null): path is string {
  return Boolean(
    path &&
    path.startsWith("/") &&
    !path.startsWith("//") &&
    !path.startsWith("/profile")
  );
}

export function rememberProfileReturnPath(path: string) {
  if (!isSafeInternalPath(path)) return;
  window.sessionStorage.setItem(PROFILE_RETURN_PATH_KEY, path);
}

export function getProfileReturnPath(): string {
  const savedPath = window.sessionStorage.getItem(PROFILE_RETURN_PATH_KEY);
  return isSafeInternalPath(savedPath) ? savedPath : "/";
}
