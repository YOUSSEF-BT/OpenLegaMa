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
  fr: "fr-FR",
  ar: "ar-SA",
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
  const isRecordingRef = useRef(false);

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
      recognitionInstance.continuous = true; // Permettre une reconnaissance continue
      recognitionInstance.interimResults = true; // Activer les résultats intermédiaires

      recognitionInstance.onresult = (event: SpeechRecognitionEvent) => {
        console.log("[Speech Recognition] Result received:", event.results.length);

        // Parcourir tous les résultats (pour le mode continu)
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const transcript = result[0].transcript;
          const isFinal = result.isFinal;

          console.log(`[Speech Recognition] Result ${i}: "${transcript}" (final: ${isFinal})`);

          if (isFinal) {
            // Détecter la langue du texte final
            const detectedLanguage = getLanguageCode(transcript);
            console.log(`[Speech Recognition] Detected language: ${detectedLanguage}`);

            // Mettre à jour la langue pour la prochaine reconnaissance
            updateRecognitionLanguage(detectedLanguage);

            // Envoyer le transcript avec la langue détectée
            onTranscript(transcript, detectedLanguage);

            // Ne pas arrêter l'enregistrement en mode continu
            transcriptBufferRef.current = "";
          } else {
            // Résultat intermédiaire (pendant que l'utilisateur parle)
            transcriptBufferRef.current = transcript;
          }
        }
      };

      recognitionInstance.onerror = (event: SpeechRecognitionEvent) => {
        // Gérer les erreurs spécifiques
        switch (event.error) {
          case "no-speech":
            // Ne pas traiter "no-speech" comme une erreur fatale
            console.log("[Speech Recognition] No speech detected, waiting for input...");
            // Ne pas arrêter l'enregistrement, juste réinitialiser
            transcriptBufferRef.current = "";
            break;
          case "aborted":
            // Ne pas traiter "aborted" comme une erreur fatale
            console.log("[Speech Recognition] Recognition aborted (normal when stopping)");
            // Ne pas arrêter l'enregistrement, c'est normal
            break;
          case "audio-capture":
            console.error("[Speech Recognition] Microphone not available");
            setIsRecording(false);
            isRecordingRef.current = false;
            onError?.("Microphone not available");
            break;
          case "not-allowed":
            console.error("[Speech Recognition] Microphone permission denied");
            setIsRecording(false);
            isRecordingRef.current = false;
            onError?.("Microphone permission denied");
            break;
          case "network":
            console.error("[Speech Recognition] Network error");
            setIsRecording(false);
            isRecordingRef.current = false;
            onError?.("Network error");
            break;
          default:
            console.error(`[Speech Recognition] Error: ${event.error}`);
            setIsRecording(false);
            isRecordingRef.current = false;
            onError?.(event.error);
        }
      };

      recognitionInstance.onend = () => {
        console.log("[Speech Recognition] Recognition ended");
        // Ne pas arrêter l'enregistrement automatiquement si l'utilisateur veut continuer
        // L'utilisateur doit arrêter manuellement avec stopRecording()
        if (isRecordingRef.current) {
          console.log("[Speech Recognition] Restarting recognition (continuous mode)");
          try {
            setTimeout(() => {
              if (recognitionRef.current && isRecordingRef.current) {
                try {
                  recognitionRef.current.start();
                } catch (error) {
                  if (error instanceof Error && error.message.includes("already started")) {
                    console.log("[Speech Recognition] Already recording, skipping restart");
                  } else {
                    console.error("[Speech Recognition] Error restarting:", error);
                    setIsRecording(false);
                    isRecordingRef.current = false;
                  }
                }
              }
            }, 100);
          } catch (error) {
            console.error("[Speech Recognition] Error in restart logic:", error);
            setIsRecording(false);
            isRecordingRef.current = false;
          }
        } else {
          setIsRecording(false);
          isRecordingRef.current = false;
          transcriptBufferRef.current = "";
        }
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
      console.error("[Speech Recognition] Not supported");
      onError?.("Speech recognition not supported");
      return;
    }

    // Vérifier si déjà en cours d'enregistrement
    if (isRecordingRef.current) {
      console.log("[Speech Recognition] Already recording, skipping start");
      return;
    }

    try {
      console.log("[Speech Recognition] Starting recording...");
      // Réinitialiser le transcript buffer
      transcriptBufferRef.current = "";
      // Démarrer avec un petit délai pour éviter les erreurs immédiates
      setTimeout(() => {
        try {
          if (recognitionRef.current && !isRecordingRef.current) {
            recognitionRef.current.start();
            setIsRecording(true);
            isRecordingRef.current = true;
          }
        } catch (error) {
          console.error("[Speech Recognition] Error starting (delayed):", error);
          if (error instanceof Error && error.message.includes("already started")) {
            console.log("[Speech Recognition] Already recording, setting state");
            setIsRecording(true);
            isRecordingRef.current = true;
          } else {
            setIsRecording(false);
            isRecordingRef.current = false;
            onError?.("Failed to start speech recognition");
          }
        }
      }, 100);
    } catch (error) {
      console.error("[Speech Recognition] Error starting:", error);
      setIsRecording(false);
      isRecordingRef.current = false;
      onError?.("Failed to start speech recognition");
    }
  }, [onError]);

  /**
   * Arrête l'enregistrement vocal
   */
  const stopRecording = useCallback(() => {
    if (recognitionRef.current) {
      try {
        console.log("[Speech Recognition] Stopping recording...");
        recognitionRef.current.stop();
      } catch (error) {
        console.error("[Speech Recognition] Error stopping:", error);
        // Ignorer les erreurs lors de l'arrêt
      }
    }
    setIsRecording(false);
    isRecordingRef.current = false;
    transcriptBufferRef.current = "";
  }, []);

  /**
   * Bascule l'état d'enregistrement
   */
  const toggleRecording = useCallback(() => {
    if (isRecordingRef.current) {
      stopRecording();
    } else {
      startRecording();
    }
  }, [startRecording, stopRecording]);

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
