import assert from "node:assert/strict";
import test from "node:test";

import { NextRequest } from "next/server";
import { POST as sendResetEmail } from "../src/app/api/send-reset-email/route";
import { AuthService } from "../src/lib/auth-service";
import { sendPasswordResetEmail } from "../src/lib/email-service";
import {
  getPasswordResetUnavailableMessage,
  isPasswordResetEmailEnabled,
  PASSWORD_RESET_EMAIL_UNAVAILABLE,
} from "../src/lib/password-reset-availability";

const EXPECTED_MESSAGES = {
  fr: "L’envoi des codes de réinitialisation est temporairement indisponible dans cette version de démonstration. Le service d’e-mail transactionnel n’est actuellement pas actif.",
  ar: "إرسال رموز إعادة تعيين كلمة المرور غير متاح مؤقتاً في هذه النسخة التجريبية، لأن خدمة البريد الإلكتروني غير مفعلة حالياً.",
  en: "Password reset email delivery is temporarily unavailable in this demonstration release because the transactional email service is currently inactive.",
} as const;

async function withDisabledPasswordReset<T>(
  run: () => T | Promise<T>
): Promise<T> {
  const previous = process.env.NEXT_PUBLIC_PASSWORD_RESET_EMAIL_ENABLED;
  process.env.NEXT_PUBLIC_PASSWORD_RESET_EMAIL_ENABLED = "false";

  try {
    return await run();
  } finally {
    if (previous === undefined) {
      delete process.env.NEXT_PUBLIC_PASSWORD_RESET_EMAIL_ENABLED;
    } else {
      process.env.NEXT_PUBLIC_PASSWORD_RESET_EMAIL_ENABLED = previous;
    }
  }
}

test("password-reset email is disabled unless the public feature flag is explicitly true", async () => {
  await withDisabledPasswordReset(() => {
    assert.equal(isPasswordResetEmailEnabled(), false);
  });
});

test("the unavailable notice is exact in French, Arabic and English", () => {
  for (const language of ["fr", "ar", "en"] as const) {
    const message = getPasswordResetUnavailableMessage(language);
    assert.equal(message, EXPECTED_MESSAGES[language]);
  }

  assert.doesNotMatch(EXPECTED_MESSAGES.fr, /code envoyé/i);
  assert.doesNotMatch(EXPECTED_MESSAGES.en, /code sent/i);
  assert.doesNotMatch(EXPECTED_MESSAGES.ar, /تم إرسال الرمز/);
});

test("disabled password reset never calls the email API or logs a client error", async () => {
  const previousFetch = globalThis.fetch;
  const previousConsoleError = console.error;
  let fetchCalls = 0;
  let consoleErrors = 0;

  globalThis.fetch = async () => {
    fetchCalls += 1;
    throw new Error("fetch must not be called");
  };
  console.error = () => {
    consoleErrors += 1;
  };

  try {
    await withDisabledPasswordReset(async () => {
      const result = await sendPasswordResetEmail(
        "user@example.com",
        "123456",
        "fr"
      );
      assert.deepEqual(result, {
        success: false,
        error: PASSWORD_RESET_EMAIL_UNAVAILABLE,
      });

      const authResult = await AuthService.requestPasswordReset(
        "user@example.com",
        "fr"
      );
      assert.deepEqual(authResult, {
        success: false,
        error: PASSWORD_RESET_EMAIL_UNAVAILABLE,
      });
    });

    assert.equal(fetchCalls, 0);
    assert.equal(consoleErrors, 0);
  } finally {
    globalThis.fetch = previousFetch;
    console.error = previousConsoleError;
  }
});

test("the server route fails closed before parsing or contacting SendGrid", async () => {
  await withDisabledPasswordReset(async () => {
    const response = await sendResetEmail(
      new NextRequest("http://localhost/api/send-reset-email", {
        method: "POST",
        body: "not-json",
      })
    );
    const body = await response.json();

    assert.equal(response.status, 503);
    assert.deepEqual(body, {
      success: false,
      error: PASSWORD_RESET_EMAIL_UNAVAILABLE,
    });
  });
});

test("an enabled but unconfigured provider produces one sanitized server error", async () => {
  const previousEnabled = process.env.NEXT_PUBLIC_PASSWORD_RESET_EMAIL_ENABLED;
  const previousApiKey = process.env.SENDGRID_API_KEY;
  const previousFrom = process.env.SENDGRID_FROM_EMAIL;
  const previousConsoleError = console.error;
  let consoleErrors = 0;

  process.env.NEXT_PUBLIC_PASSWORD_RESET_EMAIL_ENABLED = "true";
  delete process.env.SENDGRID_API_KEY;
  delete process.env.SENDGRID_FROM_EMAIL;
  console.error = () => {
    consoleErrors += 1;
  };

  try {
    const response = await sendResetEmail(
      new NextRequest("http://localhost/api/send-reset-email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Forwarded-For": "127.0.0.244",
        },
        body: JSON.stringify({
          email: "user@example.com",
          code: "123456",
          language: "fr",
        }),
      })
    );

    assert.equal(response.status, 503);
    assert.equal(consoleErrors, 1);
  } finally {
    if (previousEnabled === undefined) {
      delete process.env.NEXT_PUBLIC_PASSWORD_RESET_EMAIL_ENABLED;
    } else {
      process.env.NEXT_PUBLIC_PASSWORD_RESET_EMAIL_ENABLED = previousEnabled;
    }

    if (previousApiKey === undefined) {
      delete process.env.SENDGRID_API_KEY;
    } else {
      process.env.SENDGRID_API_KEY = previousApiKey;
    }

    if (previousFrom === undefined) {
      delete process.env.SENDGRID_FROM_EMAIL;
    } else {
      process.env.SENDGRID_FROM_EMAIL = previousFrom;
    }

    console.error = previousConsoleError;
  }
});

test("local registration and login remain functional while reset email is disabled", async () => {
  class MemoryStorage {
    private values = new Map<string, string>();

    get length(): number {
      return this.values.size;
    }

    clear(): void {
      this.values.clear();
    }

    getItem(key: string): string | null {
      return this.values.get(key) ?? null;
    }

    key(index: number): string | null {
      return Array.from(this.values.keys())[index] ?? null;
    }

    removeItem(key: string): void {
      this.values.delete(key);
    }

    setItem(key: string, value: string): void {
      this.values.set(key, value);
    }
  }

  const windowDescriptor = Object.getOwnPropertyDescriptor(globalThis, "window");
  const storageDescriptor = Object.getOwnPropertyDescriptor(
    globalThis,
    "localStorage"
  );
  const storage = new MemoryStorage();

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { location: { hostname: "localhost" } },
  });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: storage,
  });

  try {
    await withDisabledPasswordReset(async () => {
      const email = `reset-disabled-${Date.now()}@example.com`;
      const password = "Strong!Password42";
      const registration = await AuthService.register(
        email,
        password,
        "Reset Test"
      );
      const login = await AuthService.login(email, password);

      assert.deepEqual(registration, { success: true });
      assert.equal(login.success, true);
      assert.equal(login.user?.email, email);
    });
  } finally {
    if (windowDescriptor) {
      Object.defineProperty(globalThis, "window", windowDescriptor);
    } else {
      Reflect.deleteProperty(globalThis, "window");
    }

    if (storageDescriptor) {
      Object.defineProperty(globalThis, "localStorage", storageDescriptor);
    } else {
      Reflect.deleteProperty(globalThis, "localStorage");
    }
  }
});
