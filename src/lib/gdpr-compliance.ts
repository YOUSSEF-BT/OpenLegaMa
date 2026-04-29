/**
 * Service de conformité RGPD (Règlement Général sur la Protection des Données)
 * Conforme à la loi 09-08 marocaine sur la protection des données personnelles
 */

export interface GDPRConsent {
  id: string;
  userId: string;
  timestamp: Date;
  consentGiven: boolean;
  consentPurposes: string[];
  ipAddress: string;
  userAgent: string;
}

export interface DataRightsRequest {
  id: string;
  userId: string;
  requestType: 'access' | 'rectification' | 'erasure' | 'portability' | 'restriction';
  timestamp: Date;
  status: 'pending' | 'processing' | 'completed' | 'rejected';
}

export interface DataProcessingRecord {
  id: string;
  userId: string;
  dataType: string;
  purpose: string;
  legalBasis: 'consent' | 'contract' | 'legal_obligation' | 'vital_interests' | 'public_interest';
  retentionPeriod: string;
  dataSharedWith: string[];
  timestamp: Date;
}

const CONSENT_KEY = 'legal_bot_gdpr_consent';
const RIGHTS_REQUESTS_KEY = 'legal_bot_gdpr_rights_requests';
const PROCESSING_RECORDS_KEY = 'legal_bot_gdpr_processing_records';

/**
 * Base légales pour le traitement des données
 */
export const LEGAL_BASES = {
  consent: 'consentement',
  contract: 'contrat',
  legal_obligation: 'obligation_légale',
  vital_interests: 'intérêt_vital',
  public_interest: 'intérêt_public',
} as const;

/**
 * Purposes de traitement des données
 */
export const DATA_PURPOSES = {
  authentication: 'authentification',
  chat_history: 'historique_des_conversations',
  document_analysis: 'analyse_de_documents',
  personalization: 'personnalisation',
  security: 'sécurité',
  analytics: 'analyse',
} as const;

/**
 * Enregistre le consentement de l'utilisateur
 */
export function recordConsent(userId: string, consentPurposes: string[], ipAddress: string, userAgent: string): GDPRConsent {
  const consent: GDPRConsent = {
    id: crypto.randomUUID(),
    userId,
    timestamp: new Date(),
    consentGiven: true,
    consentPurposes,
    ipAddress,
    userAgent,
  };

  try {
    const existingConsents = getConsents();
    existingConsents.push(consent);
    localStorage.setItem(CONSENT_KEY, JSON.stringify(existingConsents));
    return consent;
  } catch (error) {
    console.error('Error recording consent:', error);
    throw new Error('Failed to record consent');
  }
}

/**
 * Récupère tous les consentements
 */
export function getConsents(): GDPRConsent[] {
  try {
    const data = localStorage.getItem(CONSENT_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error loading consents:', error);
    return [];
  }
}

/**
 * Vérifie si l'utilisateur a donné son consentement
 */
export function hasUserConsent(userId: string): boolean {
  const consents = getConsents();
  const userConsent = consents.find(c => c.userId === userId);
  return userConsent?.consentGiven || false;
}

/**
 * Révoque le consentement de l'utilisateur
 */
export function revokeConsent(userId: string): void {
  try {
    const consents = getConsents();
    const updatedConsents = consents.map(c =>
      c.userId === userId ? { ...c, consentGiven: false } : c
    );
    localStorage.setItem(CONSENT_KEY, JSON.stringify(updatedConsents));
  } catch (error) {
    console.error('Error revoking consent:', error);
    throw new Error('Failed to revoke consent');
  }
}

/**
 * Crée une demande de droits des données
 */
export function createDataRightsRequest(
  userId: string,
  requestType: DataRightsRequest['requestType']
): DataRightsRequest {
  const request: DataRightsRequest = {
    id: crypto.randomUUID(),
    userId,
    requestType,
    timestamp: new Date(),
    status: 'pending',
  };

  try {
    const existingRequests = getRightsRequests();
    existingRequests.push(request);
    localStorage.setItem(RIGHTS_REQUESTS_KEY, JSON.stringify(existingRequests));
    return request;
  } catch (error) {
    console.error('Error creating rights request:', error);
    throw new Error('Failed to create rights request');
  }
}

/**
 * Récupère toutes les demandes de droits
 */
export function getRightsRequests(): DataRightsRequest[] {
  try {
    const data = localStorage.getItem(RIGHTS_REQUESTS_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error loading rights requests:', error);
    return [];
  }
}

/**
 * Met à jour le statut d'une demande de droits
 */
export function updateRightsRequestStatus(requestId: string, status: DataRightsRequest['status']): void {
  try {
    const requests = getRightsRequests();
    const updatedRequests = requests.map(r =>
      r.id === requestId ? { ...r, status } : r
    );
    localStorage.setItem(RIGHTS_REQUESTS_KEY, JSON.stringify(updatedRequests));
  } catch (error) {
    console.error('Error updating rights request:', error);
    throw new Error('Failed to update rights request');
  }
}

/**
 * Enregistre un traitement de données
 */
export function recordDataProcessing(record: Omit<DataProcessingRecord, 'id'>): DataProcessingRecord {
  const processingRecord: DataProcessingRecord = {
    ...record,
    id: crypto.randomUUID(),
    timestamp: new Date(),
  };

  try {
    const existingRecords = getProcessingRecords();
    existingRecords.push(processingRecord);
    localStorage.setItem(PROCESSING_RECORDS_KEY, JSON.stringify(existingRecords));
    return processingRecord;
  } catch (error) {
    console.error('Error recording data processing:', error);
    throw new Error('Failed to record data processing');
  }
}

/**
 * Récupère tous les traitements de données
 */
export function getProcessingRecords(): DataProcessingRecord[] {
  try {
    const data = localStorage.getItem(PROCESSING_RECORDS_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error loading processing records:', error);
    return [];
  }
}

/**
 * Supprime les données d'un utilisateur (droit à l'oubli)
 */
export function deleteUserData(userId: string): void {
  try {
    // Supprimer les consentements
    const consents = getConsents();
    const updatedConsents = consents.filter(c => c.userId !== userId);
    localStorage.setItem(CONSENT_KEY, JSON.stringify(updatedConsents));

    // Supprimer les demandes de droits
    const requests = getRightsRequests();
    const updatedRequests = requests.filter(r => r.userId !== userId);
    localStorage.setItem(RIGHTS_REQUESTS_KEY, JSON.stringify(updatedRequests));

    // Supprimer les enregistrements de traitement
    const records = getProcessingRecords();
    const updatedRecords = records.filter(r => r.userId !== userId);
    localStorage.setItem(PROCESSING_RECORDS_KEY, JSON.stringify(updatedRecords));

    console.log(`[GDPR] User data deleted for user: ${userId}`);
  } catch (error) {
    console.error('Error deleting user data:', error);
    throw new Error('Failed to delete user data');
  }
}

/**
 * Génère un rapport de conformité pour un utilisateur
 */
export function generateComplianceReport(userId: string): {
  userId: string;
  hasConsent: boolean;
  consentPurposes: string[];
  dataProcessingRecords: DataProcessingRecord[];
  rightsRequests: DataRightsRequest[];
  lastActivity: Date;
} {
  const consents = getConsents();
  const userConsent = consents.find(c => c.userId === userId);
  const records = getProcessingRecords().filter(r => r.userId === userId);
  const requests = getRightsRequests().filter(r => r.userId === userId);

  return {
    userId,
    hasConsent: userConsent?.consentGiven || false,
    consentPurposes: userConsent?.consentPurposes || [],
    dataProcessingRecords: records,
    rightsRequests: requests,
    lastActivity: userConsent?.timestamp || new Date(),
  };
}

/**
 * Vérifie la conformité RGPD
 */
export function checkGDPRCompliance(): {
  compliant: boolean;
  issues: string[];
  recommendations: string[];
} {
  const issues: string[] = [];
  const recommendations: string[] = [];

  // Vérifier si les consentements sont enregistrés
  const consents = getConsents();
  if (consents.length === 0) {
    issues.push('No user consents recorded');
    recommendations.push('Implement user consent mechanism');
  }

  // Vérifier si les enregistrements de traitement existent
  const records = getProcessingRecords();
  if (records.length === 0) {
    issues.push('No data processing records');
    recommendations.push('Implement data processing records');
  }

  // Vérifier si les demandes de droits sont gérées
  const requests = getRightsRequests();
  if (requests.length === 0) {
    issues.push('No data rights requests mechanism');
    recommendations.push('Implement data rights requests');
  }

  return {
    compliant: issues.length === 0,
    issues,
    recommendations,
  };
}
