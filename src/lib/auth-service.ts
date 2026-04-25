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

export class AuthService {
  // Get all users from localStorage
  private static getUsers(): User[] {
    if (typeof window === 'undefined') return [];
    const users = localStorage.getItem(USERS_KEY);
    return users ? JSON.parse(users) : [];
  }

  // Save users to localStorage
  private static saveUsers(users: User[]): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  // Register a new user
  static register(email: string, password: string, name: string): { success: boolean; error?: string } {
    try {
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
      if (password.length < 6) {
        return { success: false, error: 'Password must be at least 6 characters' };
      }

      // Create new user
      const newUser: User = {
        id: crypto.randomUUID(),
        email: email.toLowerCase(),
        password: this.hashPassword(password),
        name: name || email.split('@')[0],
        createdAt: new Date().toISOString(),
      };

      users.push(newUser);
      this.saveUsers(users);

      return { success: true };
    } catch (error) {
      return { success: false, error: 'Registration failed' };
    }
  }

  // Login user
  static login(email: string, password: string): { success: boolean; error?: string; user?: Omit<User, 'password'> } {
    try {
      const users = this.getUsers();
      const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());

      if (!user) {
        return { success: false, error: 'Invalid email or password' };
      }

      // Verify password
      if (!this.verifyPassword(password, user.password)) {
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

      localStorage.setItem(SESSION_KEY, JSON.stringify(session));

      return { success: true, user: session.user };
    } catch (error) {
      return { success: false, error: 'Login failed' };
    }
  }

  // Logout user
  static logout(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(SESSION_KEY);
  }

  // Get current session
  static getSession(): AuthSession | null {
    if (typeof window === 'undefined') return null;
    const session = localStorage.getItem(SESSION_KEY);
    if (!session) return null;

    const sessionData: AuthSession = JSON.parse(session);

    // Check if session is expired
    if (new Date(sessionData.expiresAt) < new Date()) {
      this.logout();
      return null;
    }

    return sessionData;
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

  // Simple password hashing (for demo - use bcrypt in production)
  private static hashPassword(password: string): string {
    // Simple hash for demo purposes
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
      const char = password.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return hash.toString(16);
  }

  // Verify password
  private static verifyPassword(password: string, hash: string): boolean {
    return this.hashPassword(password) === hash;
  }

  // Generate simple token
  private static generateToken(): string {
    return crypto.randomUUID();
  }
}
