import bcrypt from 'bcryptjs';
import { encryptData, decryptData } from './encryption';
import { authRateLimiter } from './security';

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

export class AuthService {
  // Get all users from localStorage (encrypted)
  private static getUsers(): User[] {
    if (typeof window === 'undefined') return [];
    try {
      const encryptedUsers = localStorage.getItem(USERS_KEY);
      if (!encryptedUsers) return [];
      return decryptData<User[]>(encryptedUsers);
    } catch (error) {
      console.error('Error loading users:', error);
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
      // Rate limiting
      const clientIp = typeof window !== 'undefined' ? 'client-' + email : 'server';
      if (!authRateLimiter.isAllowed(clientIp)) {
        const resetTime = authRateLimiter.getResetTime(clientIp);
        const waitTime = Math.ceil((resetTime - Date.now()) / 1000);
        return { success: false, error: `Too many registration attempts. Please wait ${waitTime} seconds.` };
      }

      const users = this.getUsers();

      // Check if user already exists
      const existingUser = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (existingUser) {
        return { success: false, error: 'Email already registered' };
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return { success: false, error: 'Invalid email format' };
      }

      // Validate password strength
      if (password.length < 8) {
        return { success: false, error: 'Password must be at least 8 characters' };
      }

      // Validate password complexity
      const hasUpperCase = /[A-Z]/.test(password);
      const hasLowerCase = /[a-z]/.test(password);
      const hasNumbers = /\d/.test(password);
      const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

      if (!hasUpperCase || !hasLowerCase || !hasNumbers || !hasSpecialChar) {
        return { success: false, error: 'Password must contain uppercase, lowercase, numbers, and special characters' };
      }

      // Create new user
      const newUser: User = {
        id: crypto.randomUUID(),
        email: email.toLowerCase(),
        password: await this.hashPassword(password),
        name: name || email.split('@')[0],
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
      // Rate limiting
      const clientIp = typeof window !== 'undefined' ? 'client-' + email : 'server';
      if (!authRateLimiter.isAllowed(clientIp)) {
        const resetTime = authRateLimiter.getResetTime(clientIp);
        const waitTime = Math.ceil((resetTime - Date.now()) / 1000);
        return { success: false, error: `Too many login attempts. Please wait ${waitTime} seconds.` };
      }

      const users = this.getUsers();
      const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());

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

      const sessionData: AuthSession = decryptData<AuthSession>(encryptedSession);

      // Check if session is expired
      if (new Date(sessionData.expiresAt) < new Date()) {
        this.logout();
        return null;
      }

      return sessionData;
    } catch (error) {
      console.error('Error loading session:', error);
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
}
