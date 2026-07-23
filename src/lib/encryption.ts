import CryptoJS from 'crypto-js';

/**
 * Service de chiffrement pour sécuriser les données stockées localement
 * Utilise AES-256 pour le chiffrement des données sensibles
 */

const ENCRYPTION_KEY = process.env.NEXT_PUBLIC_ENCRYPTION_KEY || 'legal-bot-encryption-key-2024';

/**
 * Chiffre une donnée avec AES-256
 */
export function encryptData(data: unknown): string {
  try {
    const jsonString = typeof data === 'string' ? data : JSON.stringify(data);
    const encrypted = CryptoJS.AES.encrypt(jsonString, ENCRYPTION_KEY).toString();
    return encrypted;
  } catch (error) {
    console.error('Error encrypting data:', error);
    throw new Error('Failed to encrypt data');
  }
}

/**
 * Déchiffre une donnée chiffrée avec AES-256
 */
export function decryptData<T = unknown>(encryptedData: string): T | null {
  try {
    // Vérifier si les données sont vides ou null
    if (!encryptedData || encryptedData.trim() === '') {
      console.warn('[Encryption] Empty encrypted data provided');
      return null;
    }

    const bytes = CryptoJS.AES.decrypt(encryptedData, ENCRYPTION_KEY);

    // Vérifier si le déchiffrement a réussi
    if (!bytes || bytes.toString().length === 0) {
      console.warn('[Encryption] Decryption failed - empty result');
      return null;
    }

    // Essayer de convertir en UTF-8, peut échouer avec des données malformées
    let decryptedString: string;
    try {
      decryptedString = bytes.toString(CryptoJS.enc.Utf8);
    } catch (utf8Error) {
      console.warn('[Encryption] Failed to convert to UTF-8:', utf8Error);
      return null;
    }

    // Vérifier si le résultat est vide
    if (!decryptedString || decryptedString.trim() === '') {
      console.warn('[Encryption] Decryption resulted in empty string');
      return null;
    }

    // Essayer de parser le JSON, peut échouer avec des données malformées
    try {
      return JSON.parse(decryptedString) as T;
    } catch (jsonError) {
      console.warn('[Encryption] Failed to parse JSON:', jsonError);
      return null;
    }
  } catch (error) {
    console.error('[Encryption] Error decrypting data:', error);
    // Retourner null au lieu de lancer une erreur pour permettre une gestion plus souple
    return null;
  }
}

/**
 * Nettoie les données corrompues du localStorage
 */
export function clearCorruptedData(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    const data = localStorage.getItem(key);
    if (data) {
      // Essayer de déchiffrer les données
      const decrypted = decryptData(data);
      if (decrypted === null) {
        // Si le déchiffrement échoue, supprimer les données corrompues
        console.warn(`[Encryption] Clearing corrupted data for key: ${key}`);
        localStorage.removeItem(key);
      }
    }
  } catch (error) {
    console.error(`[Encryption] Error clearing corrupted data for key ${key}:`, error);
  }
}

/**
 * Nettoie toutes les données corrompues
 */
export function clearAllCorruptedData(): void {
  if (typeof window === 'undefined') return;
  const keys = ['legal_bot_users', 'legal_bot_session', 'legal_bot_conversations'];
  keys.forEach(key => clearCorruptedData(key));
}

/**
 * Chiffre une chaîne de caractères
 */
export function encryptString(text: string): string {
  try {
    return CryptoJS.AES.encrypt(text, ENCRYPTION_KEY).toString();
  } catch (error) {
    console.error('Error encrypting string:', error);
    throw new Error('Failed to encrypt string');
  }
}

/**
 * Déchiffre une chaîne de caractères
 */
export function decryptString(encryptedText: string): string {
  try {
    const bytes = CryptoJS.AES.decrypt(encryptedText, ENCRYPTION_KEY);
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch (error) {
    console.error('Error decrypting string:', error);
    throw new Error('Failed to decrypt string');
  }
}

/**
 * Génère un hash sécurisé pour les données sensibles
 */
export function hashData(data: string): string {
  try {
    return CryptoJS.SHA256(data).toString();
  } catch (error) {
    console.error('Error hashing data:', error);
    throw new Error('Failed to hash data');
  }
}

/**
 * Vérifie l'intégrité des données
 */
export function verifyDataIntegrity(originalData: string, hash: string): boolean {
  try {
    const computedHash = hashData(originalData);
    return computedHash === hash;
  } catch (error) {
    console.error('Error verifying data integrity:', error);
    return false;
  }
}
