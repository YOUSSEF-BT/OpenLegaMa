/**
 * Service de communication avec l'API d'envoi d'emails
 * Fonctionne côté client (navigateur)
 */

import {
  isPasswordResetEmailEnabled,
  PASSWORD_RESET_EMAIL_UNAVAILABLE,
} from './password-reset-availability';

export interface EmailData {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

/**
 * Envoie un email via l'API Next.js (côté serveur)
 */
export async function sendEmail(data: EmailData): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await fetch('/api/send-reset-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: data.to,
        subject: data.subject,
        html: data.html,
      }),
    });

    const result = await response.json();

    return result.success
      ? { success: true }
      : { success: false, error: result.error };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send email'
    };
  }
}

/**
 * Envoie un email de réinitialisation de mot de passe
 */
export async function sendPasswordResetEmail(
  email: string,
  code: string,
  language: 'fr' | 'ar' | 'en' = 'fr'
): Promise<{ success: boolean; error?: string }> {
  if (!isPasswordResetEmailEnabled()) {
    return {
      success: false,
      error: PASSWORD_RESET_EMAIL_UNAVAILABLE,
    };
  }

  try {
    const response = await fetch('/api/send-reset-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        code,
        language,
      }),
    });

    const result = await response.json();

    return result.success
      ? { success: true }
      : { success: false, error: result.error };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send email'
    };
  }
}
