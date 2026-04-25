"use client";

import { useEffect } from "react";

export default function HomePage() {
  useEffect(() => {
    // Rediriger vers la landing page
    window.location.href = "/landing";
  }, []);

  return (
    <div className="min-h-screen bg-background/70 flex items-center justify-center">
      <div className="text-center space-y-4">
        <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-muted-foreground">Chargement...</p>
      </div>
    </div>
  );
}
