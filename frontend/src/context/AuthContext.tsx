import React, { useState, useEffect } from "react";
import { AuthContext } from "../hooks/useAuth";

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const checkAuth = () =>
    fetch("/api/auth/me")
      .then((response) => response.ok)
      .catch(() => false)
      .then((ok) => {
        setIsAuthenticated(ok);
        setIsLoading(false);
      });

  const logout = async () => {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setIsAuthenticated(false);
    } catch (error) {
      console.error("Logout failed", error);
    } finally {
      setIsLoggingOut(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  return (
    <AuthContext.Provider value={{ isAuthenticated, isLoading, isLoggingOut, checkAuth, setAuthenticated: setIsAuthenticated, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
