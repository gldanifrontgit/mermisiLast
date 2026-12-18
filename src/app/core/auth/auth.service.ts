import { Injectable, computed, signal } from '@angular/core';
import { SEED_USERS } from './seed-users';

export interface PublicUser {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
}

interface StoredUser extends PublicUser {
  salt: string;
  hash: string;
}

interface Session {
  userId: string;
  token: string;
  expiresAt: number;
}

export type AuthErrorCode = 'invalid-credentials' | 'email-taken' | 'wrong-password' | 'unknown';

export class AuthError extends Error {
  constructor(
    readonly code: AuthErrorCode,
    message: string,
  ) {
    super(message);
  }
}

const USERS_KEY = 'sanguis.users';
const SESSION_KEY = 'sanguis.session';
const SESSION_TTL = 1000 * 60 * 60 * 24 * 7;

function randomId(bytes = 16): string {
  const data = crypto.getRandomValues(new Uint8Array(bytes));
  return Array.from(data, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function digest(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const buffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function toPublic(user: StoredUser): PublicUser {
  return { id: user.id, email: user.email, displayName: user.displayName, createdAt: user.createdAt };
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly current = signal<PublicUser | null>(this.restore());
  private seeding: Promise<void> | null = null;

  readonly user = this.current.asReadonly();
  readonly isAuthenticated = computed(() => this.current() !== null);

  async login(email: string, password: string, remember: boolean): Promise<PublicUser> {
    await this.ensureSeeded();
    await delay(700 + Math.random() * 500);
    const users = this.readUsers();
    const record = users.find((u) => u.email === email.trim().toLowerCase());
    if (!record || (await digest(password, record.salt)) !== record.hash) {
      throw new AuthError('invalid-credentials', 'ელფოსტა ან პაროლი არასწორია. ბჭე დახურული რჩება.');
    }
    this.openSession(record, remember);
    return toPublic(record);
  }

  async register(displayName: string, email: string, password: string): Promise<PublicUser> {
    await this.ensureSeeded();
    await delay(600 + Math.random() * 400);
    const users = this.readUsers();
    const normalized = email.trim().toLowerCase();
    if (users.some((u) => u.email === normalized)) {
      throw new AuthError('email-taken', 'ეს ელფოსტა უკვე ჩაწერილია ციტადელის მატიანეში.');
    }
    const salt = randomId(8);
    const record: StoredUser = {
      id: randomId(8),
      email: normalized,
      displayName: displayName.trim(),
      createdAt: new Date().toISOString(),
      salt,
      hash: await digest(password, salt),
    };
    this.writeUsers([...users, record]);
    this.openSession(record, true);
    return toPublic(record);
  }

  async changePassword(currentPassword: string, nextPassword: string): Promise<void> {
    const me = this.current();
    if (!me) {
      throw new AuthError('unknown', 'სესია არ არსებობს.');
    }
    await delay(400);
    const users = this.readUsers();
    const record = users.find((u) => u.id === me.id);
    if (!record || (await digest(currentPassword, record.salt)) !== record.hash) {
      throw new AuthError('wrong-password', 'მიმდინარე პაროლი არასწორია.');
    }
    record.salt = randomId(8);
    record.hash = await digest(nextPassword, record.salt);
    this.writeUsers(users);
  }

  updateDisplayName(displayName: string): void {
    const me = this.current();
    if (!me) {
      return;
    }
    const users = this.readUsers();
    const record = users.find((u) => u.id === me.id);
    if (record) {
      record.displayName = displayName.trim();
      this.writeUsers(users);
      this.current.set(toPublic(record));
    }
  }

  logout(): void {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    this.current.set(null);
  }

  private openSession(user: StoredUser, remember: boolean): void {
    const session: Session = { userId: user.id, token: randomId(), expiresAt: Date.now() + SESSION_TTL };
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(session));
    this.current.set(toPublic(user));
  }

  private restore(): PublicUser | null {
    try {
      const raw = localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY);
      if (!raw) {
        return null;
      }
      const session = JSON.parse(raw) as Session;
      if (session.expiresAt < Date.now()) {
        return null;
      }
      const user = this.readUsers().find((u) => u.id === session.userId);
      return user ? toPublic(user) : null;
    } catch {
      return null;
    }
  }

  private ensureSeeded(): Promise<void> {
    this.seeding ??= (async () => {
      const users = this.readUsers();
      const missing = SEED_USERS.filter((s) => !users.some((u) => u.email === s.email));
      for (const seed of missing) {
        const salt = randomId(8);
        users.push({
          id: randomId(8),
          email: seed.email,
          displayName: seed.displayName,
          createdAt: new Date().toISOString(),
          salt,
          hash: await digest(seed.password, salt),
        });
      }
      if (missing.length) {
        this.writeUsers(users);
      }
    })();
    return this.seeding;
  }

  private readUsers(): StoredUser[] {
    try {
      return JSON.parse(localStorage.getItem(USERS_KEY) ?? '[]') as StoredUser[];
    } catch {
      return [];
    }
  }

  private writeUsers(users: StoredUser[]): void {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }
}
