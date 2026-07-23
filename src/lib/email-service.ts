/**
 * Service de communication avec l'API d'envoi d'emails
 * Fonctionne côté client (navigateur)
 */

import { redactEmail } from './security';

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

    if (result.success) {
      console.log('[EmailService] Email envoyé avec succès à:', redactEmail(data.to));
      return { success: true };
    } else {
      console.error('[EmailService] Erreur lors de l\'envoi de l\'email:', result.error);
      return { success: false, error: result.error };
    }
  } catch (error) {
    console.error('[EmailService] Erreur lors de l\'envoi de l\'email:', error);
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

    if (result.success) {
      console.log('[EmailService] Email de réinitialisation envoyé à:', redactEmail(email));
      return { success: true };
    } else {
      console.error('[EmailService] Erreur lors de l\'envoi de l\'email:', result.error);
      return { success: false, error: result.error };
    }
  } catch (error) {
    console.error('[EmailService] Erreur lors de l\'envoi de l\'email:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send email'
    };
  }
}
