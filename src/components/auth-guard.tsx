"use client";

import { useEffect, useState } from "react";
import { AuthService } from "@/lib/auth-service";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    // Check if user is authenticated
    const authenticated = AuthService.isAuthenticated();
    setIsAuthenticated(authenticated);

    if (!authenticated) {
      // Redirect to login page if not authenticated
      window.location.href = "/login";
    }
  }, []);

  // Show loading state while checking authentication
  if (isAuthenticated === null || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-background/70 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-muted-foreground">Checking authentication...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
