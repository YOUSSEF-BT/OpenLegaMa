import CryptoJS from 'crypto-js';

/**
 * Service de chiffrement pour sécuriser les données stockées localement
 * Utilise AES-256 pour le chiffrement des données sensibles
 */

const ENCRYPTION_KEY = process.env.NEXT_PUBLIC_ENCRYPTION_KEY || 'legal-bot-encryption-key-2024';

/**
 * Chiffre une donnée avec AES-256
 */
export function encryptData(data: any): string {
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
export function decryptData<T = any>(encryptedData: string): T {
  try {
    const bytes = CryptoJS.AES.decrypt(encryptedData, ENCRYPTION_KEY);
    const decryptedString = bytes.toString(CryptoJS.enc.Utf8);
    return JSON.parse(decryptedString) as T;
  } catch (error) {
    console.error('Error decrypting data:', error);
    throw new Error('Failed to decrypt data');
  }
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
