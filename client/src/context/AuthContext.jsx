import { createContext, useContext, useState, useCallback } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('finlance_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem('finlance_token') || null;
  });

  const login = useCallback((userData, authToken) => {
    localStorage.setItem('finlance_user', JSON.stringify(userData));
    if (authToken) {
      localStorage.setItem('finlance_token', authToken);
      setToken(authToken);
    }
    setUser(userData);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('finlance_user');
    localStorage.removeItem('finlance_token');
    sessionStorage.removeItem('finlance_cred');
    setUser(null);
    setToken(null);
  }, []);

  const getAuthHeaders = useCallback((customHeaders = {}) => {
    const headers = { ...customHeaders };
    const currentToken = token || localStorage.getItem('finlance_token');
    if (currentToken) {
      headers['Authorization'] = `Bearer ${currentToken}`;
    }
    return headers;
  }, [token]);

  return (
    <AuthContext.Provider value={{ user, token, login, logout, getAuthHeaders }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
