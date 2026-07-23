"use client";

/**
 * Service de réinitialisation de mot de passe
 * Envoie des emails via API Next.js (côté serveur)
 */

import { sendPasswordResetEmail } from './email-service';

export interface PasswordResetRequest {
  id: string;
  email: string;
  code: string;
  expiresAt: Date;
  used: boolean;
}

const RESET_REQUESTS_KEY = 'legal_bot_password_resets';

export function normalizeResetCode(code: string): string {
  return code
    .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/\D/g, "")
    .slice(0, 6);
}

/**
 * Génère un code de réinitialisation
 */
function generateResetCode(): string {
  const values = new Uint32Array(1);
  globalThis.crypto.getRandomValues(values);
  return String(100000 + (values[0] % 900000));
}

/**
 * Crée une demande de réinitialisation de mot de passe
 * ET ENVOIE UN VRAI EMAIL VIA SENDGRID
 */
export async function createPasswordResetRequest(
  email: string,
  language: 'fr' | 'ar' | 'en' = 'fr'
): Promise<PasswordResetRequest> {
  const code = generateResetCode();
  const request: PasswordResetRequest = {
    id: crypto.randomUUID(),
    email: email.toLowerCase(),
    code: code,
    expiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
    used: false,
  };

  try {
    const existingRequests = getPasswordResetRequests();
    existingRequests.push(request);
    localStorage.setItem(RESET_REQUESTS_KEY, JSON.stringify(existingRequests));

    // Envoyer l'email via l'API Next.js
    const emailResult = await sendPasswordResetEmail(email, code, language);

    if (emailResult.success) {
      console.log('[PasswordReset] Reset email accepted by provider');
    } else {
      console.error('Erreur lors de l\'envoi de l\'email:', emailResult.error);
      localStorage.setItem(
        RESET_REQUESTS_KEY,
        JSON.stringify(existingRequests.filter((item) => item.id !== request.id))
      );
      throw new Error(emailResult.error || 'Failed to send reset email');
    }

    return request;
  } catch (error) {
    console.error('Error creating password reset request:', error);
    throw new Error('Failed to create reset request');
  }
}

/**
 * Récupère toutes les demandes de réinitialisation
 */
export function getPasswordResetRequests(): PasswordResetRequest[] {
  try {
    const data = localStorage.getItem(RESET_REQUESTS_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error loading reset requests:', error);
    return [];
  }
}

/**
 * Nettoie les demandes expirées
 */
export function cleanupExpiredRequests(): void {
  try {
    const requests = getPasswordResetRequests();
    const now = new Date();
    const validRequests = requests.filter(req => new Date(req.expiresAt) > now);

    localStorage.setItem(RESET_REQUESTS_KEY, JSON.stringify(validRequests));
  } catch (error) {
    console.error('Error cleaning up expired requests:', error);
  }
}

/**
 * Trouve une demande de réinitialisation par email et code
 */
export function findPasswordResetRequest(email: string, code: string): PasswordResetRequest | null {
  cleanupExpiredRequests();

  const requests = getPasswordResetRequests();
  const normalizedCode = normalizeResetCode(code);
  const request = requests.find(
    req =>
      req.email.toLowerCase() === email.toLowerCase() &&
      req.code === normalizedCode &&
      !req.used &&
      new Date(req.expiresAt) > new Date()
  );

  return request || null;
}

/**
 * Marque une demande comme utilisée
 */
export function markResetRequestAsUsed(requestId: string): void {
  try {
    const requests = getPasswordResetRequests();
    const updatedRequests = requests.map(req =>
      req.id === requestId ? { ...req, used: true } : req
    );
    localStorage.setItem(RESET_REQUESTS_KEY, JSON.stringify(updatedRequests));
  } catch (error) {
    console.error('Error marking reset request as used:', error);
  }
}
