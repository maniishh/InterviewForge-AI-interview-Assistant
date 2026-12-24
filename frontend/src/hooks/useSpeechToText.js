import { useState, useRef, useCallback, useEffect } from 'react';
import { LONG_PAUSE_THRESHOLD_MS } from '../utils/voiceMetrics';

const getSpeechRecognition = () =>
  typeof window !== 'undefined'
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null;

const useSpeechToText = ({ language = 'en-US', continuous = true } = {}) => {
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [speakingSeconds, setSpeakingSeconds] = useState(0);
  const [speechLongPauses, setSpeechLongPauses] = useState(0);
  const [isSupported] = useState(() => Boolean(getSpeechRecognition()));
  const [error, setError] = useState(() =>
    getSpeechRecognition()
      ? ''
      : 'Speech recognition is not supported in this browser. Please use Chrome or Edge.'
  );

  const recognitionRef = useRef(null);
  const finalRef = useRef('');
  const isStoppingRef = useRef(false);
  const activeSegmentStartRef = useRef(null);
  const accumulatedMsRef = useRef(0);
  const lastSpeechEventRef = useRef(null);
  const speechPausesRef = useRef(0);

  const startListening = useCallback(() => {
    const SR = getSpeechRecognition();
    if (!SR) return;

    setError('');
    isStoppingRef.current = false;
    if (!activeSegmentStartRef.current) {
      activeSegmentStartRef.current = Date.now();
    }

    const recognition = new SR();
    recognitionRef.current = recognition;

    recognition.continuous = continuous;
    recognition.interimResults = true;
    recognition.lang = language;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      let interimTranscript = '';
      let sawSpeech = false;

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0]?.transcript || '';
        if (text.trim()) {
          sawSpeech = true;
        }

        if (result.isFinal) {
          finalRef.current += text + ' ';
          setTranscript(finalRef.current.trim());
        } else {
          interimTranscript += text;
        }
      }

      if (sawSpeech) {
        const now = Date.now();
        if (
          lastSpeechEventRef.current &&
          now - lastSpeechEventRef.current >= LONG_PAUSE_THRESHOLD_MS
        ) {
          speechPausesRef.current += 1;
          setSpeechLongPauses(speechPausesRef.current);
        }
        lastSpeechEventRef.current = now;
      }

      setInterimText(interimTranscript);
    };

    recognition.onstart = () => {
      setIsListening(true);
      setError('');
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'permission-denied') {
        setError('Microphone access denied. Please allow microphone access in your browser settings.');
        setIsListening(false);
        return;
      }

      if (event.error === 'no-speech') return;
      if (event.error === 'aborted') return;

      setError(`Speech recognition error: ${event.error}`);
    };

    recognition.onend = () => {
      if (!isStoppingRef.current) {
        try {
          recognition.start();
        } catch {
          setIsListening(false);
        }
      } else {
        setIsListening(false);
        setInterimText('');
      }
    };

    recognition.start();
  }, [language, continuous]);

  const stopListening = useCallback(() => {
    isStoppingRef.current = true;

    if (activeSegmentStartRef.current) {
      accumulatedMsRef.current += Math.max(0, Date.now() - activeSegmentStartRef.current);
      activeSegmentStartRef.current = null;
      setSpeakingSeconds(Math.max(1, Math.round(accumulatedMsRef.current / 1000)));
    }

    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }

    setIsListening(false);
    setInterimText('');
  }, []);

  const resetTranscript = useCallback(() => {
    finalRef.current = '';
    activeSegmentStartRef.current = null;
    accumulatedMsRef.current = 0;
    lastSpeechEventRef.current = null;
    speechPausesRef.current = 0;
    setTranscript('');
    setInterimText('');
    setSpeakingSeconds(0);
    setSpeechLongPauses(0);
  }, []);

  useEffect(() => {
    return () => {
      isStoppingRef.current = true;

      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  return {
    transcript,
    interimText,
    isListening,
    speakingSeconds,
    speechLongPauses,
    isSupported,
    error,
    startListening,
    stopListening,
    resetTranscript,
    displayText: transcript + (interimText ? ' ' + interimText : ''),
  };
};

export default useSpeechToText;
