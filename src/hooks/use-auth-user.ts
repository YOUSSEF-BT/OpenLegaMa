"use client";

import { useEffect, useState } from "react";
import { AuthService, type User } from "@/lib/auth-service";

type PublicUser = Omit<User, "password">;

export function useAuthUser(): {
  checked: boolean;
  user: PublicUser | null;
} {
  const [state, setState] = useState<{
    checked: boolean;
    user: PublicUser | null;
  }>({ checked: false, user: null });

  useEffect(() => {
    const synchronize = () => {
      setState({
        checked: true,
        user: AuthService.isAuthenticated() ? AuthService.getCurrentUser() : null,
      });
    };

    synchronize();
    window.addEventListener("focus", synchronize);
    window.addEventListener("storage", synchronize);
    document.addEventListener("visibilitychange", synchronize);

    return () => {
      window.removeEventListener("focus", synchronize);
      window.removeEventListener("storage", synchronize);
      document.removeEventListener("visibilitychange", synchronize);
    };
  }, []);

  return state;
}
