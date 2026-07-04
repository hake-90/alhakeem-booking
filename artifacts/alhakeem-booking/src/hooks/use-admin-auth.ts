import { useState, useEffect } from "react";
import { setExtraHeaders, clearExtraHeader } from "@workspace/api-client-react";

const STORAGE_KEY = "hakeem_admin_key";

export function useAdminAuth() {
  const [isAuthed, setIsAuthed] = useState<boolean>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) setExtraHeaders({ "x-admin-key": stored });
    return !!stored;
  });

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      setExtraHeaders({ "x-admin-key": stored });
      setIsAuthed(true);
    }
  }, []);

  function login(key: string) {
    localStorage.setItem(STORAGE_KEY, key);
    setExtraHeaders({ "x-admin-key": key });
    setIsAuthed(true);
  }

  function logout() {
    localStorage.removeItem(STORAGE_KEY);
    clearExtraHeader("x-admin-key");
    setIsAuthed(false);
  }

  return { isAuthed, login, logout };
}
