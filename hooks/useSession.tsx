import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setAccessToken, setSessionLostHandler } from '../services/api';
import { Permission, Role, User } from '../types';

// Session de l'utilisateur connecté, partagée par toute l'application.

interface SessionValue {
  user: User | null;
  restoring: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: { businessName: string; name: string; email: string; password: string }) => Promise<User>;
  logout: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

const MERCHANT_PERMISSIONS = [Permission.VIEW_DASHBOARD, Permission.MANAGE_CUSTOMERS, Permission.MANAGE_SCHEDULES, Permission.VIEW_REPORTS];

// Les permissions sont déduites du rôle ; le serveur revérifie le rôle à chaque requête
function toUser(u: any): User {
  const role = u.role as Role;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role,
    businessName: u.businessName,
    permissions: role === Role.ADMIN ? Object.values(Permission) : MERCHANT_PERMISSIONS,
    roleName: role === Role.ADMIN ? 'Administrateur plateforme' : 'Gérant',
  };
}

export const SessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [restoring, setRestoring] = useState(true);

  const accept = (data: { accessToken: string; user: any }) => {
    setAccessToken(data.accessToken);
    const u = toUser(data.user);
    setUser(u);
    return u;
  };

  // Au chargement : reprend la session si le cookie de renouvellement est encore valide
  useEffect(() => {
    setSessionLostHandler(() => {
      setAccessToken(null);
      setUser(null);
    });
    api('/auth/refresh', { method: 'POST', auth: false })
      .then(accept)
      .catch(() => undefined)
      .finally(() => setRestoring(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => accept(await api('/auth/login', { method: 'POST', body: { email, password }, auth: false })), []);
  const register = useCallback(async (data: { businessName: string; name: string; email: string; password: string }) => accept(await api('/auth/register', { method: 'POST', body: data, auth: false })), []);
  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST', auth: false }).catch(() => undefined);
    setAccessToken(null);
    setUser(null);
  }, []);

  return <SessionContext.Provider value={{ user, restoring, login, register, logout }}>{children}</SessionContext.Provider>;
};

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession doit être utilisé dans SessionProvider');
  return ctx;
}
