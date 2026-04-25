/**
 * Hook pour la reconnaissance vocale multilingue avec détection automatique de langue
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { getLanguageCode, type DetectedLanguage } from "@/lib/language-detection";

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: (event: SpeechRecognitionEvent) => void;
  onerror: (event: SpeechRecognitionEvent) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
}

interface UseMultilingualSpeechRecognitionOptions {
  onTranscript: (transcript: string, detectedLanguage: DetectedLanguage) => void;
  onError?: (error: string) => void;
}

/**
 * Map des langues vers les codes de reconnaissance vocale
 */
const LANGUAGE_TO_SPEECH_CODE: Record<DetectedLanguage, string> = {
  fr: "fr-MA",
  ar: "ar-MA",
  darija: "ar-MA",
  en: "en-US",
};

/**
 * Hook pour la reconnaissance vocale multilingue
 */
export function useMultilingualSpeechRecognition({
  onTranscript,
  onError,
}: UseMultilingualSpeechRecognitionOptions) {
  const [isRecording, setIsRecording] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState<DetectedLanguage>("fr");
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const transcriptBufferRef = useRef<string>("");

  /**
   * Détermine la langue de reconnaissance vocale appropriée
   */
  const getSpeechLanguage = useCallback((detectedLanguage: DetectedLanguage): string => {
    return LANGUAGE_TO_SPEECH_CODE[detectedLanguage] || "fr-MA";
  }, []);

  /**
   * Met à jour la langue de reconnaissance vocale
   */
  const updateRecognitionLanguage = useCallback((language: DetectedLanguage) => {
    if (recognitionRef.current) {
      const speechLang = getSpeechLanguage(language);
      recognitionRef.current.lang = speechLang;
      setCurrentLanguage(language);
      console.log(`[Speech Recognition] Language updated to: ${speechLang} (${language})`);
    }
  }, [getSpeechLanguage]);

  /**
   * Initialise la reconnaissance vocale
   */
  useEffect(() => {
    const SpeechRecognitionClass =
      (window as typeof window & {
        SpeechRecognition?: {
          new(): SpeechRecognitionInstance;
        };
        webkitSpeechRecognition?: {
          new(): SpeechRecognitionInstance;
        };
      }).SpeechRecognition ||
      (window as typeof window & {
        SpeechRecognition?: {
          new(): SpeechRecognitionInstance;
        };
        webkitSpeechRecognition?: {
          new(): SpeechRecognitionInstance;
        };
      }).webkitSpeechRecognition;

    if (SpeechRecognitionClass) {
      const recognitionInstance = new SpeechRecognitionClass();
      recognitionInstance.lang = "fr-MA";
      recognitionInstance.continuous = false;
      recognitionInstance.interimResults = true; // Activer les résultats intermédiaires

      recognitionInstance.onresult = (event: SpeechRecognitionEvent) => {
        const result = event.results[0];
        const transcript = result[0].transcript;
        const isFinal = result.isFinal;

        if (isFinal) {
          // Détecter la langue du texte final
          const detectedLanguage = getLanguageCode(transcript);

          // Mettre à jour la langue pour la prochaine reconnaissance
          updateRecognitionLanguage(detectedLanguage);

          // Envoyer le transcript avec la langue détectée
          onTranscript(transcript, detectedLanguage);

          setIsRecording(false);
          transcriptBufferRef.current = "";
        } else {
          // Résultat intermédiaire (pendant que l'utilisateur parle)
          transcriptBufferRef.current = transcript;
        }
      };

      recognitionInstance.onerror = (event: SpeechRecognitionEvent) => {
        console.error("Speech recognition error:", event.error);
        setIsRecording(false);
        transcriptBufferRef.current = "";
        onError?.(event.error);
      };

      recognitionInstance.onend = () => {
        setIsRecording(false);
        transcriptBufferRef.current = "";
      };

      recognitionRef.current = recognitionInstance;
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (error) {
          // Ignore les erreurs lors de l'arrêt
        }
      }
    };
  }, [onTranscript, onError, updateRecognitionLanguage]);

  /**
   * Démarre l'enregistrement vocal
   */
  const startRecording = useCallback(() => {
    if (!recognitionRef.current) {
      onError?.("Speech recognition not supported");
      return;
    }

    try {
      recognitionRef.current.start();
      setIsRecording(true);
      transcriptBufferRef.current = "";
    } catch (error) {
      console.error("Error starting speech recognition:", error);
      onError?.("Failed to start speech recognition");
    }
  }, [onError]);

  /**
   * Arrête l'enregistrement vocal
   */
  const stopRecording = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (error) {
        // Ignore les erreurs lors de l'arrêt
      }
    }
    setIsRecording(false);
  }, []);

  /**
   * Bascule l'état d'enregistrement
   */
  const toggleRecording = useCallback(() => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  }, [isRecording, startRecording, stopRecording]);

  /**
   * Change manuellement la langue de reconnaissance
   */
  const setLanguage = useCallback((language: DetectedLanguage) => {
    updateRecognitionLanguage(language);
  }, [updateRecognitionLanguage]);

  return {
    isRecording,
    currentLanguage,
    transcript: transcriptBufferRef.current,
    startRecording,
    stopRecording,
    toggleRecording,
    setLanguage,
    isSupported: recognitionRef.current !== null,
  };
}
