import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { apiFetch } from "@/lib/api";

type UserRole = "teacher" | "student" | null;

interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  register_number?: string;
}

interface AuthContextType {
  user: User | null;
  role: UserRole;
  loading: boolean;
  signUp: (email: string, password: string, fullName: string, role: "teacher" | "student", registerNumber?: string) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole>(null);
  const [loading, setLoading] = useState(true);

  const checkAuth = async () => {
    const token = localStorage.getItem('auth_token');
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const userData = await apiFetch('/me');
      setUser(userData);
      setRole(userData.role);
    } catch (err) {
      localStorage.removeItem('auth_token');
      setUser(null);
      setRole(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const signUp = async (email: string, password: string, fullName: string, role: "teacher" | "student", registerNumber?: string) => {
    try {
      await apiFetch('/signup', {
        method: 'POST',
        body: JSON.stringify({ email, password, fullName, role, registerNumber })
      });
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { token, user } = await apiFetch('/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      localStorage.setItem('auth_token', token);
      setUser(user);
      setRole(user.role);
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };


  const signOut = async () => {
    localStorage.removeItem('auth_token');
    setUser(null);
    setRole(null);
  };

  return (
    <AuthContext.Provider value={{ user, role, loading, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
