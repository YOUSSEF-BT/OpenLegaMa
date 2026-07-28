"use client";

import bcrypt from 'bcryptjs';
import { encryptData, decryptData, clearCorruptedData } from './encryption';
import { authRateLimiter, redactEmail, validateEmail, validatePasswordStrength } from './security';
import {
  createPasswordResetRequest,
  findPasswordResetRequest,
  markResetRequestAsUsed
} from './password-reset';
import {
  isPasswordResetEmailEnabled,
  PASSWORD_RESET_EMAIL_UNAVAILABLE,
} from './password-reset-availability';

export interface User {
  id: string;
  email: string;
  password: string;
  name: string;
  createdAt: string;
}

export interface AuthSession {
  user: Omit<User, 'password'>;
  token: string;
  expiresAt: string;
}

const USERS_KEY = 'legal_bot_users';
const SESSION_KEY = 'legal_bot_session';
const SALT_ROUNDS = 10;

function getLocalMissingAccountMessage(language: 'fr' | 'ar' | 'en'): string {
  const messages = {
    fr: "Aucun compte trouvé sur cette adresse locale. Pour ce prototype, le compte est stocké dans le navigateur et le port actuel. Utilisez le même lien que l'inscription, par exemple localhost:3000 au lieu de localhost:3001, ou recréez le compte ici.",
    ar: "لم يتم العثور على حساب في هذا العنوان المحلي. في هذا النموذج الأولي، يتم تخزين الحساب داخل المتصفح ومع نفس المنفذ. استعمل نفس الرابط الذي أنشأت به الحساب، مثلاً localhost:3000 بدل localhost:3001، أو أنشئ الحساب من جديد هنا.",
    en: "No account was found on this local address. In this prototype, the account is stored in the browser and current port. Use the same link used for registration, for example localhost:3000 instead of localhost:3001, or create the account again here.",
  };

  return messages[language];
}

function isLocalPrototypeOrigin(): boolean {
  return typeof window !== 'undefined' && ["localhost", "127.0.0.1"].includes(window.location.hostname);
}

export class AuthService {
  // Get all users from localStorage (encrypted)
  private static getUsers(): User[] {
    if (typeof window === 'undefined') return [];
    try {
      const encryptedUsers = localStorage.getItem(USERS_KEY);
      if (!encryptedUsers) return [];

      // Nettoyer les données corrompues si nécessaire
      clearCorruptedData(USERS_KEY);

      const decryptedUsers = decryptData<User[]>(encryptedUsers);
      // Retourner un tableau vide si le déchiffrement échoue
      return decryptedUsers || [];
    } catch (error) {
      console.error('Error loading users:', error);
      // En cas d'erreur, nettoyer les données corrompues
      clearCorruptedData(USERS_KEY);
      return [];
    }
  }

  // Save users to localStorage (encrypted)
  private static saveUsers(users: User[]): void {
    if (typeof window === 'undefined') return;
    try {
      const encryptedUsers = encryptData(users);
      localStorage.setItem(USERS_KEY, encryptedUsers);
    } catch (error) {
      console.error('Error saving users:', error);
      throw new Error('Failed to save users');
    }
  }

  // Register a new user
  static async register(email: string, password: string, name: string): Promise<{ success: boolean; error?: string }> {
    try {
      const normalizedEmail = email.trim().toLowerCase();

      // Rate limiting
      const clientIp = typeof window !== 'undefined' ? 'client-' + normalizedEmail : 'server';
      if (!authRateLimiter.isAllowed(clientIp)) {
        const resetTime = authRateLimiter.getResetTime(clientIp);
        const waitTime = Math.ceil((resetTime - Date.now()) / 1000);
        return { success: false, error: `Too many registration attempts. Please wait ${waitTime} seconds.` };
      }

      // Validate email format
      const emailValidation = validateEmail(normalizedEmail);
      if (!emailValidation.isValid) {
        return { success: false, error: emailValidation.error || 'Invalid email format' };
      }

      const users = this.getUsers();

      // Check if user already exists
      const existingUser = users.find(u => u.email.toLowerCase() === normalizedEmail);
      if (existingUser) {
        return { success: false, error: 'Email already registered' };
      }

      // Validate password strength
      const passwordValidation = validatePasswordStrength(password);
      if (!passwordValidation.isValid) {
        return { success: false, error: passwordValidation.errors[0] || 'Password is too weak' };
      }

      // Create new user
      const newUser: User = {
        id: crypto.randomUUID(),
        email: normalizedEmail,
        password: await this.hashPassword(password),
        name: name || normalizedEmail.split('@')[0],
        createdAt: new Date().toISOString(),
      };

      users.push(newUser);
      this.saveUsers(users);

      return { success: true };
    } catch (error) {
      console.error('Registration error:', error);
      return { success: false, error: 'Registration failed' };
    }
  }

  // Login user
  static async login(email: string, password: string): Promise<{ success: boolean; error?: string; user?: Omit<User, 'password'> }> {
    try {
      const normalizedEmail = email.trim().toLowerCase();

      // Rate limiting
      const clientIp = typeof window !== 'undefined' ? 'client-' + normalizedEmail : 'server';
      if (!authRateLimiter.isAllowed(clientIp)) {
        const resetTime = authRateLimiter.getResetTime(clientIp);
        const waitTime = Math.ceil((resetTime - Date.now()) / 1000);
        return { success: false, error: `Too many login attempts. Please wait ${waitTime} seconds.` };
      }

      const emailValidation = validateEmail(normalizedEmail);
      if (!emailValidation.isValid) {
        return { success: false, error: 'Invalid email or password' };
      }

      const users = this.getUsers();
      const user = users.find(u => u.email.toLowerCase() === normalizedEmail);

      if (!user) {
        return { success: false, error: 'Invalid email or password' };
      }

      // Verify password
      if (!(await this.verifyPassword(password, user.password))) {
        return { success: false, error: 'Invalid email or password' };
      }

      // Create session
      const session: AuthSession = {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          createdAt: user.createdAt,
        },
        token: this.generateToken(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
      };

      localStorage.setItem(SESSION_KEY, encryptData(session));

      return { success: true, user: session.user };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: 'Login failed' };
    }
  }

  // Logout user
  static logout(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(SESSION_KEY);
  }

  // Get current session (encrypted)
  static getSession(): AuthSession | null {
    if (typeof window === 'undefined') return null;
    try {
      const encryptedSession = localStorage.getItem(SESSION_KEY);
      if (!encryptedSession) return null;

      // Nettoyer les données corrompues si nécessaire
      clearCorruptedData(SESSION_KEY);

      const sessionData: AuthSession | null = decryptData<AuthSession>(encryptedSession);

      // Vérifier si le déchiffrement a échoué
      if (!sessionData) {
        console.warn('[AuthService] Failed to decrypt session data');
        this.logout();
        return null;
      }

      // Check if session is expired
      if (new Date(sessionData.expiresAt) < new Date()) {
        this.logout();
        return null;
      }

      return sessionData;
    } catch (error) {
      console.error('Error loading session:', error);
      // En cas d'erreur, nettoyer les données corrompues
      clearCorruptedData(SESSION_KEY);
      return null;
    }
  }

  // Check if user is authenticated
  static isAuthenticated(): boolean {
    return this.getSession() !== null;
  }

  // Get current user
  static getCurrentUser(): Omit<User, 'password'> | null {
    const session = this.getSession();
    return session ? session.user : null;
  }

  static async verifyCurrentUserPassword(password: string): Promise<boolean> {
    try {
      const currentUser = this.getCurrentUser();
      if (!currentUser) {
        return false;
      }
      const users = this.getUsers();
      const userRecord = users.find(u => u.id === currentUser.id);
      if (!userRecord) {
        return false;
      }
      return await this.verifyPassword(password, userRecord.password);
    } catch (error) {
      console.error('Error verifying password:', error);
      return false;
    }
  }

  // Secure password hashing using bcrypt
  private static async hashPassword(password: string): Promise<string> {
    try {
      return await bcrypt.hash(password, SALT_ROUNDS);
    } catch (error) {
      console.error('Error hashing password:', error);
      throw new Error('Failed to hash password');
    }
  }

  // Verify password using bcrypt
  private static async verifyPassword(password: string, hash: string): Promise<boolean> {
    try {
      return await bcrypt.compare(password, hash);
    } catch (error) {
      console.error('Error verifying password:', error);
      return false;
    }
  }

  // Generate simple token
  private static generateToken(): string {
    return crypto.randomUUID();
  }

  // Request password reset
  static async requestPasswordReset(
    email: string,
    language: 'fr' | 'ar' | 'en' = 'fr'
  ): Promise<{ success: boolean; error?: string }> {
    if (!isPasswordResetEmailEnabled()) {
      return {
        success: false,
        error: PASSWORD_RESET_EMAIL_UNAVAILABLE,
      };
    }

    try {
      const normalizedEmail = email.trim().toLowerCase();

      // Rate limiting
      const clientIp = typeof window !== 'undefined' ? 'client-' + normalizedEmail : 'server';
      if (!authRateLimiter.isAllowed(clientIp)) {
        const resetTime = authRateLimiter.getResetTime(clientIp);
        const waitTime = Math.ceil((resetTime - Date.now()) / 1000);
        return { success: false, error: `Too many requests. Please wait ${waitTime} seconds.` };
      }

      // Validate email format
      const emailValidation = validateEmail(normalizedEmail);
      if (!emailValidation.isValid) {
        return { success: false, error: emailValidation.error || 'Invalid email format' };
      }

      // Check if user exists
      const users = this.getUsers();
      const user = users.find(u => u.email.toLowerCase() === normalizedEmail);

      if (!user) {
        if (isLocalPrototypeOrigin()) {
          return { success: false, error: getLocalMissingAccountMessage(language) };
        }

        // Pour des raisons de sécurité, ne pas révéler si l'email existe ou pas
        // Mais on peut dire "Si un compte existe avec cet email, vous recevrez un code"
        console.log('[AuthService] Password reset requested for non-existent email:', redactEmail(normalizedEmail));
        return { success: true };
      }

      // Create a reset request only after the email provider accepts the message.
      await createPasswordResetRequest(normalizedEmail, language);

      return { success: true };
    } catch (_error) {
      return { success: false, error: 'Failed to request password reset' };
    }
  }

  // Verify reset code without resetting password
  static verifyResetCode(email: string, code: string): { valid: boolean; error?: string } {
    try {
      // Validate email format
      const normalizedEmail = email.trim().toLowerCase();
      const emailValidation = validateEmail(normalizedEmail);
      if (!emailValidation.isValid) {
        return { valid: false, error: emailValidation.error || 'Invalid email format' };
      }

      // Find reset request
      const request = findPasswordResetRequest(normalizedEmail, code);

      if (!request) {
        return { valid: false, error: 'Invalid or expired reset code' };
      }

      // Check if already used
      if (request.used) {
        return { valid: false, error: 'Reset code has already been used' };
      }

      // Check if expired
      if (new Date(request.expiresAt) < new Date()) {
        return { valid: false, error: 'Reset code has expired' };
      }

      return { valid: true };
    } catch (error) {
      console.error('Error verifying reset code:', error);
      return { valid: false, error: 'Failed to verify reset code' };
    }
  }

  // Reset password with code
  static async resetPassword(email: string, code: string, newPassword: string): Promise<{ success: boolean; error?: string }> {
    try {
      const normalizedEmail = email.trim().toLowerCase();

      // Rate limiting
      const clientIp = typeof window !== 'undefined' ? 'client-' + normalizedEmail : 'server';
      if (!authRateLimiter.isAllowed(clientIp)) {
        const resetTime = authRateLimiter.getResetTime(clientIp);
        const waitTime = Math.ceil((resetTime - Date.now()) / 1000);
        return { success: false, error: `Too many requests. Please wait ${waitTime} seconds.` };
      }

      // Validate email format
      const emailValidation = validateEmail(normalizedEmail);
      if (!emailValidation.isValid) {
        return { success: false, error: emailValidation.error || 'Invalid email format' };
      }

      // Validate password strength
      const passwordValidation = validatePasswordStrength(newPassword);
      if (!passwordValidation.isValid) {
        return { success: false, error: passwordValidation.errors[0] || 'Password is too weak' };
      }

      // Find reset request
      const request = findPasswordResetRequest(normalizedEmail, code);

      if (!request) {
        return { success: false, error: 'Invalid or expired reset code' };
      }

      // Check if already used
      if (request.used) {
        return { success: false, error: 'Reset code has already been used' };
      }

      // Check if expired
      if (new Date(request.expiresAt) < new Date()) {
        return { success: false, error: 'Reset code has expired' };
      }

      // Get users
      const users = this.getUsers();
      const userIndex = users.findIndex(u => u.email.toLowerCase() === normalizedEmail);

      if (userIndex === -1) {
        return { success: false, error: 'User not found' };
      }

      // Hash new password
      const hashedPassword = await this.hashPassword(newPassword);

      // Update user password
      users[userIndex].password = hashedPassword;
      this.saveUsers(users);

      // Mark request as used
      markResetRequestAsUsed(request.id);

      console.log('[AuthService] Password reset successful for user:', redactEmail(normalizedEmail));

      return { success: true };
    } catch (error) {
      console.error('Password reset error:', error);
      return { success: false, error: 'Failed to reset password' };
    }
  }

  static async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Rate limiting
      const clientIp = typeof window !== 'undefined' ? 'client-' + userId : 'server';
      if (!authRateLimiter.isAllowed(clientIp)) {
        const resetTime = authRateLimiter.getResetTime(clientIp);
        const waitTime = Math.ceil((resetTime - Date.now()) / 1000);
        return { success: false, error: `Trop de tentatives. Veuillez attendre ${waitTime} secondes.` };
      }

      // Validate new password strength
      const passwordValidation = validatePasswordStrength(newPassword);
      if (!passwordValidation.isValid) {
        return { success: false, error: passwordValidation.errors[0] || 'Le mot de passe est trop faible' };
      }

      const users = this.getUsers();
      const userIndex = users.findIndex(u => u.id === userId);

      if (userIndex === -1) {
        return { success: false, error: 'Utilisateur non trouvé' };
      }

      const user = users[userIndex];

      // Verify current password
      const isCurrentPasswordValid = await this.verifyPassword(currentPassword, user.password);
      if (!isCurrentPasswordValid) {
        return { success: false, error: 'Mot de passe actuel incorrect' };
      }

      // Hash and update new password
      const hashedNewPassword = await this.hashPassword(newPassword);
      users[userIndex].password = hashedNewPassword;
      this.saveUsers(users);

      console.log('[AuthService] Password changed successfully for user:', userId);

      return { success: true };
    } catch (error) {
      console.error('Change password error:', error);
      return { success: false, error: 'Échec du changement de mot de passe' };
    }
  }

  static async deleteAccount(userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const users = this.getUsers();
      const userIndex = users.findIndex(u => u.id === userId);
      if (userIndex === -1) {
        return { success: false, error: 'Utilisateur non trouvé' };
      }

      // Remove user
      users.splice(userIndex, 1);
      this.saveUsers(users);

      // Clear session
      this.logout();

      // Clear conversation storage
      if (typeof window !== 'undefined') {
        localStorage.removeItem('legal-bot-conversations');
      }

      return { success: true };
    } catch (error) {
      console.error('Delete account error:', error);
      return { success: false, error: 'Échec de la suppression du compte' };
    }
  }
}
