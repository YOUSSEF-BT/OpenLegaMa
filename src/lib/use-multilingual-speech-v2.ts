/**
 * Hook simplifié pour la reconnaissance vocale multilingue
 * Version robuste qui évite les erreurs d'état
 */

import { useState, useCallback, useRef, useEffect } from "react";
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
 * Hook simplifié pour la reconnaissance vocale multilingue
 */
export function useMultilingualSpeechRecognition({
  onTranscript,
  onError,
}: UseMultilingualSpeechRecognitionOptions) {
  const [isRecording, setIsRecording] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState<DetectedLanguage>("fr");
  const [transcript, setTranscript] = useState("");

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const isRecordingRef = useRef(false);
  const isStartingRef = useRef(false);

  /**
   * Nettoie la reconnaissance vocale
   */
  const cleanup = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (error) {
        // Ignorer les erreurs lors du nettoyage
      }
      recognitionRef.current = null;
    }
    isRecordingRef.current = false;
    isStartingRef.current = false;
    setIsRecording(false);
  }, []);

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

    if (!SpeechRecognitionClass) {
      console.warn("[Speech Recognition] Not supported by this browser");
      return;
    }

    const recognitionInstance = new SpeechRecognitionClass();
    recognitionInstance.lang = "ar-MA"; // Démarrer en darija par défaut pour le Maroc
    recognitionInstance.continuous = false; // Mode simple pour éviter les erreurs
    recognitionInstance.interimResults = true;

    recognitionInstance.onresult = (event: SpeechRecognitionEvent) => {
      try {
        const result = event.results[0];
        const transcript = result[0].transcript;
        const isFinal = result.isFinal;

        console.log(`[Speech Recognition] Result: "${transcript}" (final: ${isFinal})`);

        if (isFinal) {
          // Détecter la langue du texte final
          const detectedLanguage = getLanguageCode(transcript);
          console.log(`[Speech Recognition] Detected language: ${detectedLanguage}`);

          // Envoyer le transcript avec la langue détectée
          onTranscript(transcript, detectedLanguage);

          // Arrêter l'enregistrement après un résultat final
          cleanup();
        } else {
          // Résultat intermédiaire
          setTranscript(transcript);
        }
      } catch (error) {
        console.error("[Speech Recognition] Error processing result:", error);
      }
    };

    recognitionInstance.onerror = (event: SpeechRecognitionEvent) => {
      console.log(`[Speech Recognition] Error: ${event.error}`);

      switch (event.error) {
        case "no-speech":
          console.log("[Speech Recognition] No speech detected");
          break;
        case "aborted":
          console.log("[Speech Recognition] Recognition aborted");
          break;
        case "not-allowed":
          console.error("[Speech Recognition] Permission denied");
          onError?.("Microphone permission denied");
          cleanup();
          break;
        case "audio-capture":
          console.error("[Speech Recognition] No microphone");
          onError?.("Microphone not available");
          cleanup();
          break;
        default:
          console.error(`[Speech Recognition] Unknown error: ${event.error}`);
          cleanup();
      }
    };

    recognitionInstance.onend = () => {
      console.log("[Speech Recognition] Recognition ended");
      // Nettoyer l'état
      isRecordingRef.current = false;
      isStartingRef.current = false;
      setIsRecording(false);
    };

    recognitionRef.current = recognitionInstance;

    return () => {
      cleanup();
    };
  }, [onTranscript, onError, cleanup]);

  /**
   * Démarre l'enregistrement vocal
   */
  const startRecording = useCallback(() => {
    if (!recognitionRef.current) {
      console.error("[Speech Recognition] Not supported");
      onError?.("Speech recognition not supported");
      return;
    }

    // Protection contre les démarrages multiples
    if (isRecordingRef.current || isStartingRef.current) {
      console.log("[Speech Recognition] Already recording or starting");
      return;
    }

    isStartingRef.current = true;

    try {
      console.log("[Speech Recognition] Starting...");
      recognitionRef.current.start();
      setIsRecording(true);
      isRecordingRef.current = true;
      setTranscript("");
    } catch (error) {
      console.error("[Speech Recognition] Error starting:", error);
      isStartingRef.current = false;
      setIsRecording(false);
      isRecordingRef.current = false;

      if (error instanceof Error && error.message.includes("already started")) {
        console.log("[Speech Recognition] Already started, setting state");
        setIsRecording(true);
        isRecordingRef.current = true;
      } else {
        onError?.("Failed to start speech recognition");
      }
    }
  }, [onError]);

  /**
   * Arrête l'enregistrement vocal
   */
  const stopRecording = useCallback(() => {
    console.log("[Speech Recognition] Stopping...");
    cleanup();
  }, [cleanup]);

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
    if (recognitionRef.current) {
      const speechLang = LANGUAGE_TO_SPEECH_CODE[language];
      recognitionRef.current.lang = speechLang;
      setCurrentLanguage(language);
      console.log(`[Speech Recognition] Language changed to: ${speechLang} (${language})`);
    }
  }, []);

  return {
    isRecording,
    currentLanguage,
    transcript,
    startRecording,
    stopRecording,
    toggleRecording,
    setLanguage,
    isSupported: recognitionRef.current !== null,
  };
}