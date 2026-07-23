"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getLanguageCode, type DetectedLanguage } from "@/lib/language-detection";

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: (event: SpeechRecognitionEvent) => void;
  onerror: (event: SpeechRecognitionErrorEvent) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionInstance;
}

interface UseMultilingualSpeechRecognitionOptions {
  initialLanguage?: DetectedLanguage;
  onTranscript: (transcript: string, detectedLanguage: DetectedLanguage) => void;
  onError?: (error: string) => void;
}

const LANGUAGE_TO_SPEECH_CODE: Record<DetectedLanguage, string> = {
  fr: "fr-FR",
  ar: "ar-SA",
  en: "en-US",
};

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") {
    return null;
  }

  const speechWindow = window as typeof window & {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };

  return speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition || null;
}

export function useMultilingualSpeechRecognition({
  initialLanguage = "fr",
  onTranscript,
  onError,
}: UseMultilingualSpeechRecognitionOptions) {
  const [isRecording, setIsRecording] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState<DetectedLanguage>(initialLanguage);
  const [transcript, setTranscript] = useState("");

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const isRecordingRef = useRef(false);
  const isStartingRef = useRef(false);
  const languageRef = useRef<DetectedLanguage>(initialLanguage);
  const onTranscriptRef = useRef(onTranscript);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  const finishRecordingState = useCallback(() => {
    isRecordingRef.current = false;
    isStartingRef.current = false;
    setIsRecording(false);
  }, []);

  const stopRecognition = useCallback((dispose = false) => {
    const recognition = recognitionRef.current;

    if (recognition) {
      try {
        if (dispose) {
          recognition.abort();
        } else {
          recognition.stop();
        }
      } catch {
        // Chrome throws if stop/abort is called while recognition is already idle.
      }
    }

    finishRecordingState();

    if (dispose) {
      recognitionRef.current = null;
      setIsSupported(false);
    }
  }, [finishRecordingState]);

  useEffect(() => {
    const SpeechRecognitionClass = getSpeechRecognitionConstructor();

    if (!SpeechRecognitionClass) {
      setIsSupported(false);
      return;
    }

    const recognition = new SpeechRecognitionClass();
    recognition.lang = LANGUAGE_TO_SPEECH_CODE[languageRef.current];
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interimTranscript = "";
      let finalTranscript = "";

      for (let index = 0; index < event.results.length; index += 1) {
        const result = event.results[index];
        const text = result[0]?.transcript?.trim() || "";

        if (!text) {
          continue;
        }

        if (result.isFinal) {
          finalTranscript += `${text} `;
        } else {
          interimTranscript += `${text} `;
        }
      }

      const visibleTranscript = (finalTranscript || interimTranscript).trim();
      setTranscript(visibleTranscript);

      if (finalTranscript.trim()) {
        const finalText = finalTranscript.trim();
        const detectedLanguage = getLanguageCode(finalText);

        onTranscriptRef.current(finalText, detectedLanguage);
        finishRecordingState();
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      const messages: Record<string, string> = {
        "not-allowed": "Autorisez le micro dans Chrome pour utiliser la dictée vocale.",
        "service-not-allowed": "Le service de reconnaissance vocale est bloqué par le navigateur.",
        "audio-capture": "Aucun micro détecté. Vérifiez le micro dans les réglages système.",
        "no-speech": "Aucune voix détectée. Réessayez en parlant après le clic sur le micro.",
        network: "La reconnaissance vocale Chrome nécessite parfois une connexion internet.",
        aborted: "",
      };

      finishRecordingState();

      const message = messages[event.error] ?? "La dictée vocale n'a pas pu démarrer.";
      if (message) {
        onErrorRef.current?.(message);
      }
    };

    recognition.onend = () => {
      finishRecordingState();
    };

    recognitionRef.current = recognition;
    setIsSupported(true);

    return () => {
      stopRecognition(true);
    };
  }, [finishRecordingState, stopRecognition]);

  const startRecording = useCallback(() => {
    const recognition = recognitionRef.current;

    if (!recognition) {
      onErrorRef.current?.("La reconnaissance vocale n'est pas supportée par ce navigateur.");
      return;
    }

    if (isRecordingRef.current || isStartingRef.current) {
      return;
    }

    isStartingRef.current = true;
    recognition.lang = LANGUAGE_TO_SPEECH_CODE[languageRef.current];
    setTranscript("");

    try {
      recognition.start();
      isRecordingRef.current = true;
      setIsRecording(true);
    } catch (error) {
      finishRecordingState();

      if (error instanceof Error && error.message.toLowerCase().includes("already started")) {
        isRecordingRef.current = true;
        setIsRecording(true);
        return;
      }

      onErrorRef.current?.("Impossible de démarrer la dictée vocale. Réessayez.");
    }
  }, [finishRecordingState]);

  const stopRecording = useCallback(() => {
    stopRecognition(false);
  }, [stopRecognition]);

  const toggleRecording = useCallback(() => {
    if (isRecordingRef.current) {
      stopRecording();
      return;
    }

    startRecording();
  }, [startRecording, stopRecording]);

  const setLanguage = useCallback((language: DetectedLanguage) => {
    languageRef.current = language;
    setCurrentLanguage(language);

    if (recognitionRef.current) {
      recognitionRef.current.lang = LANGUAGE_TO_SPEECH_CODE[language];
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
    isSupported,
  };
}
