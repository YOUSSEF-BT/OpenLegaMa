/**
 * Service de sécurité pour valider et protéger les données sensibles
 */

/**
 * Valide la force d'un mot de passe
 */
export function validatePasswordStrength(password: string): {
  isValid: boolean;
  errors: string[];
  score: number;
} {
  const errors: string[] = [];
  let score = 0;

  // Longueur minimale
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters');
  } else {
    score += 1;
  }

  // Complexité
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumbers = /\d/.test(password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

  if (!hasUpperCase) {
    errors.push('Password must contain at least one uppercase letter');
  } else {
    score += 1;
  }

  if (!hasLowerCase) {
    errors.push('Password must contain at least one lowercase letter');
  } else {
    score += 1;
  }

  if (!hasNumbers) {
    errors.push('Password must contain at least one number');
  } else {
    score += 1;
  }

  if (!hasSpecialChar) {
    errors.push('Password must contain at least one special character');
  } else {
    score += 1;
  }

  // Pas de caractères communs
  const commonPasswords = ['password', '12345678', 'qwerty', 'admin', 'welcome'];
  if (commonPasswords.includes(password.toLowerCase())) {
    errors.push('Password is too common');
    score = 0;
  }

  return {
    isValid: errors.length === 0,
    errors,
    score: Math.min(score, 5), // Score de 0 à 5
  };
}

/**
 * Valide le format d'un email
 */
export function validateEmail(email: string): {
  isValid: boolean;
  error?: string;
} {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { isValid: false, error: 'Invalid email format' };
  }

  // Vérifications supplémentaires
  const localPart = email.split('@')[0];
  const domain = email.split('@')[1];

  if (localPart.length < 1 || localPart.length > 64) {
    return { isValid: false, error: 'Email local part is invalid' };
  }

  if (domain.length < 1 || domain.length > 255) {
    return { isValid: false, error: 'Email domain is invalid' };
  }

  return { isValid: true };
}

/**
 * Valide une clé API
 */
export function validateApiKey(apiKey: string): {
  isValid: boolean;
  error?: string;
} {
  if (!apiKey || apiKey.trim().length === 0) {
    return { isValid: false, error: 'API key cannot be empty' };
  }

  if (apiKey.length < 10) {
    return { isValid: false, error: 'API key is too short' };
  }

  // Vérifier que la clé ne contient que des caractères valides
  const validChars = /^[a-zA-Z0-9_-]+$/;
  if (!validChars.test(apiKey)) {
    return { isValid: false, error: 'API key contains invalid characters' };
  }

  return { isValid: true };
}

/**
 * Génère un token sécurisé
 */
export function generateSecureToken(): string {
  const array = new Uint8Array(32);
  const cryptoSource = globalThis.crypto;

  if (!cryptoSource?.getRandomValues) {
    throw new Error('Secure random generator is not available');
  }

  cryptoSource.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Valide un token
 */
export function validateToken(token: string): boolean {
  if (!token || token.length !== 64) {
    return false;
  }

  const validChars = /^[a-f0-9]+$/;
  return validChars.test(token);
}

/**
 * Nettoie les données sensibles pour le logging
 */
export function sanitizeForLogging(data: unknown): unknown {
  if (typeof data !== 'object' || data === null) {
    return data;
  }

  if (Array.isArray(data)) {
    return data.map((item) => sanitizeForLogging(item));
  }

  const sanitized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(data)) {
    // Masquer les champs sensibles
    if (key.toLowerCase().includes('password') ||
        key.toLowerCase().includes('secret') ||
        key.toLowerCase().includes('token') ||
        key.toLowerCase().includes('key')) {
      sanitized[key] = '[REDACTED]';
    } else if (key.toLowerCase().includes('email')) {
      // Masquer partiellement l'email
      if (typeof value === 'string' && value.includes('@')) {
        sanitized[key] = redactEmail(value);
      } else {
        sanitized[key] = '[REDACTED]';
      }
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeForLogging(value);
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

export function redactEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) {
    return '[REDACTED]';
  }

  return `${local.slice(0, 2)}***@${domain}`;
}

/**
 * Rate limiter simple (en mémoire)
 */
export class SimpleRateLimiter {
  private requests: Map<string, number[]> = new Map();
  private maxRequests: number;
  private windowMs: number;

  constructor(maxRequests: number = 10, windowMs: number = 60000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  isAllowed(identifier: string): boolean {
    const now = Date.now();
    const windowStart = now - this.windowMs;

    // Nettoyer les anciennes requêtes
    let requests = this.requests.get(identifier) || [];
    requests = requests.filter(timestamp => timestamp > windowStart);

    // Vérifier la limite
    if (requests.length >= this.maxRequests) {
      return false;
    }

    // Ajouter la requête actuelle
    requests.push(now);
    this.requests.set(identifier, requests);

    return true;
  }

  getRemainingRequests(identifier: string): number {
    const now = Date.now();
    const windowStart = now - this.windowMs;
    const requests = this.requests.get(identifier) || [];
    const validRequests = requests.filter(timestamp => timestamp > windowStart);
    return Math.max(0, this.maxRequests - validRequests.length);
  }

  getResetTime(identifier: string): number {
    const requests = this.requests.get(identifier) || [];
    if (requests.length === 0) {
      return 0;
    }

    const oldestRequest = Math.min(...requests);
    return oldestRequest + this.windowMs;
  }
}

// Rate limiters globaux en memoire. En production multi-instance, remplacer par Redis/KV partage.
export const apiRateLimiter = new SimpleRateLimiter(60, 60000); // 60 requetes par minute
export const authRateLimiter = new SimpleRateLimiter(10, 15 * 60000); // 10 tentatives par 15 minutes

/**
 * Réinitialise le rate limiter (pour les tests)
 */
export function resetRateLimiters(): void {
  // Créer de nouvelles instances pour réinitialiser les compteurs
  const newApiLimiter = new SimpleRateLimiter(60, 60000);
  const newAuthLimiter = new SimpleRateLimiter(10, 15 * 60000);

  // Copier les propriétés
  Object.assign(apiRateLimiter, newApiLimiter);
  Object.assign(authRateLimiter, newAuthLimiter);

  console.log('[Security] Rate limiters reset');
}

/**
 * Réinitialise le rate limiter depuis le navigateur (pour les tests)
 */
export function resetRateLimitersFromBrowser(): void {
  if (typeof window === 'undefined') return;

  // Nettoyer les données de rate limiting dans localStorage
  const keys = Object.keys(localStorage).filter(key =>
    key.includes('rate_limit') || key.includes('ratelimit')
  );

  keys.forEach(key => {
    localStorage.removeItem(key);
  });

  console.log('[Security] Rate limiters reset from browser');
}
