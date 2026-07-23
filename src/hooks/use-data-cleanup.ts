/**
 * Hook pour nettoyer automatiquement les données corrompues au démarrage
 */
import { useEffect } from 'react';
import { clearAllCorruptedData } from '@/lib/encryption';

export function useDataCleanup() {
  useEffect(() => {
    // Nettoyer les données corrompues au montage du composant
    if (typeof window !== 'undefined') {
      console.log('[DataCleanup] Checking for corrupted data...');
      clearAllCorruptedData();
      console.log('[DataCleanup] Data cleanup completed');
    }
  }, []);
}
