import { createContext } from 'react';
import type { User, AuthState, Credentials } from '../types/auth.types';

export interface AuthContextValue extends AuthState {
  login: (credentials: Credentials) => Promise<void>;
  logout: () => Promise<void>;
  register: (name: string, username: string, email: string, password: string) => Promise<void>;
  updateProfile: (data: { email?: string; full_name?: string; password?: string }) => Promise<User>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
