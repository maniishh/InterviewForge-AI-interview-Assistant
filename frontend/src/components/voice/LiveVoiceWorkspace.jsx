import { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI, Modality } from '@google/genai';
import {
  Mic,
  MicOff,
  PhoneOff,
  Volume2,
  Clock,
  AlertCircle,
  MessageSquare,
  Radio,
  Sparkles,
  Hand,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axiosInstance';
import {
  downsampleFloat32ToInt16,
  int16ToBase64,
  base64ToFloat32Pcm,
} from '../../utils/pcmAudio';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Spinner from '../ui/Spinner';

const formatMMSS = (seconds) => {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
};

const LiveVoiceWorkspace = ({
  sessionId,
  questions = [],
  onFallBackToText,
  onCompleted,
}) => {
  const [status, setStatus] = useState('connecting'); // connecting | live | muted | ending | error
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [wasInterrupted, setWasInterrupted] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [transcript, setTranscript] = useState([]);
  const [errorMessage, setErrorMessage] = useState('');
  const [maxSeconds, setMaxSeconds] = useState(600);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isEvaluating, setIsEvaluating] = useState(false);

  const isMutedRef = useRef(false);
  const transcriptRef = useRef([]);
  const sessionRef = useRef(null);
  const peerRef = useRef(null);
  const dataChannelRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const micStreamRef = useRef(null);
  const inputAudioCtxRef = useRef(null);
  const processorRef = useRef(null);
  const outputAudioCtxRef = useRef(null);
  const nextPlayTimeRef = useRef(0);
  const activeSourcesRef = useRef(new Set());
  const startTimeRef = useRef(0);
  const cleanedUpRef = useRef(false);
  const isEndingRef = useRef(false);
  const transcriptBottomRef = useRef(null);

  const appendTranscript = useCallback((speaker, rawText) => {
    const clean = typeof rawText === 'string' ? rawText : '';
    if (!clean.trim()) return;

    setTranscript((prev) => {
      const last = prev[prev.length - 1];
      let next;
      if (last && last.speaker === speaker) {
        const needsSpace =
          !/\s$/.test(last.text) && !/^[.,!?;:'"\s]/.test(clean);
        next = [
          ...prev.slice(0, -1),
          {
            ...last,
            text: `${last.text}${needsSpace ? ' ' : ''}${clean}`,
          },
        ];
      } else {
        next = [
          ...prev,
          {
            speaker,
            text: clean.trimStart(),
            timestamp: new Date().toISOString(),
          },
        ];
      }
      transcriptRef.current = next;
      return next;
    });
  }, []);

  const stopAllPlayback = useCallback(() => {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // Ignore already stopped sources
      }
    });
    activeSourcesRef.current.clear();
    if (outputAudioCtxRef.current) {
      nextPlayTimeRef.current = outputAudioCtxRef.current.currentTime;
    } else {
      nextPlayTimeRef.current = 0;
    }
    setAiSpeaking(false);
  }, []);

  const playPcm24kChunk = useCallback((base64Data) => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!outputAudioCtxRef.current || outputAudioCtxRef.current.state === 'closed') {
      outputAudioCtxRef.current = new AudioCtx({ sampleRate: 24000 });
      nextPlayTimeRef.current = outputAudioCtxRef.current.currentTime;
    }

    const ctx = outputAudioCtxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const float32 = base64ToFloat32Pcm(base64Data);
    if (!float32.length) return;

    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    if (nextPlayTimeRef.current < now) {
      nextPlayTimeRef.current = now;
    }

    activeSourcesRef.current.add(source);
    setAiSpeaking(true);
    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (activeSourcesRef.current.size === 0) {
        setAiSpeaking(false);
      }
    };

    source.start(nextPlayTimeRef.current);
    nextPlayTimeRef.current += buffer.duration;
  }, []);

  const teardownMediaAndConnections = useCallback(() => {
    if (cleanedUpRef.current) return;
    cleanedUpRef.current = true;

    stopAllPlayback();

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // Ignore disconnect error
      }
      processorRef.current = null;
    }

    if (inputAudioCtxRef.current) {
      inputAudioCtxRef.current.close().catch(() => {});
      inputAudioCtxRef.current = null;
    }

    if (outputAudioCtxRef.current) {
      outputAudioCtxRef.current.close().catch(() => {});
      outputAudioCtxRef.current = null;
    }

    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }

    if (sessionRef.current) {
      try {
        sessionRef.current.close();
      } catch {
        // Ignore close error
      }
      sessionRef.current = null;
    }

    if (dataChannelRef.current) {
      try {
        dataChannelRef.current.close();
      } catch {
        // Ignore close error
      }
      dataChannelRef.current = null;
    }

    if (peerRef.current) {
      try {
        peerRef.current.close();
      } catch {
        // Ignore close error
      }
      peerRef.current = null;
    }
  }, [stopAllPlayback]);

  const handleFallback = useCallback(
    (reason) => {
      teardownMediaAndConnections();
      onFallBackToText(reason);
    },
    [teardownMediaAndConnections, onFallBackToText]
  );

  const handleFinishAndScore = useCallback(async () => {
    if (isEndingRef.current) return;
    isEndingRef.current = true;
    setIsEvaluating(true);
    setStatus('ending');
    teardownMediaAndConnections();

    const finalTranscript = transcriptRef.current;
    const hasUserSpeech = finalTranscript.some(
      (t) => t.speaker === 'user' && t.text.trim().length > 0
    );

    if (!hasUserSpeech) {
      toast('No spoken answers captured yet — switching to text mode so you can continue.');
      onFallBackToText('No spoken responses were captured before ending live voice.');
      return;
    }

    try {
      const durationSeconds = Math.max(
        1,
        Math.round((Date.now() - startTimeRef.current) / 1000)
      );
      const { data } = await api.post(`/interviews/${sessionId}/live/complete`, {
        transcript: finalTranscript,
        durationSeconds,
      });
      toast.success('Live voice interview evaluated!');
      onCompleted(data.data);
    } catch (err) {
      setIsEvaluating(false);
      isEndingRef.current = false;
      const msg = err.message || 'Failed to score live transcript.';
      setErrorMessage(msg);
      toast.error(`${msg} Switching to text mode.`);
      onFallBackToText(msg);
    }
  }, [sessionId, teardownMediaAndConnections, onFallBackToText, onCompleted]);

  useEffect(() => {
    transcriptBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript]);

  // Session length timer & hard cutoff enforcement
  useEffect(() => {
    if (status !== 'live' && status !== 'muted') return;
    const interval = setInterval(() => {
      const secs = Math.floor((Date.now() - startTimeRef.current) / 1000);
      setElapsedSeconds(secs);
      if (secs >= maxSeconds && !isEndingRef.current) {
        toast('Live voice time limit reached — saving and scoring transcript.');
        handleFinishAndScore();
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [status, maxSeconds, handleFinishAndScore]);

  useEffect(() => {
    let cancelled = false;

    const startLiveSession = async () => {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx || !navigator.mediaDevices?.getUserMedia) {
        handleFallback('Your browser does not support Web Audio / microphone streaming.');
        return;
      }

      try {
        // 1. Mint short-lived ephemeral token on backend (primary API keys never leave server)
        const { data: tokenRes } = await api.post(`/interviews/${sessionId}/live/token`);
        if (cancelled) return;

        const tokenData = tokenRes.data;
        const limitSec = tokenData.maxDurationSeconds || 600;
        setMaxSeconds(limitSec);

        // 2. Acquire microphone permission
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
          video: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        micStreamRef.current = stream;

        if (tokenData.provider === 'gemini') {
          const ai = new GoogleGenAI({
            apiKey: tokenData.token,
            httpOptions: { apiVersion: tokenData.apiVersion || 'v1alpha' },
          });

          const session = await ai.live.connect({
            model: tokenData.model,
            config: {
              responseModalities: [Modality.AUDIO],
              inputAudioTranscription: {},
              outputAudioTranscription: {},
            },
            callbacks: {
              onopen: () => {
                if (cancelled) return;
                startTimeRef.current = Date.now();
                setStatus('live');
              },
              onmessage: (msg) => {
                if (cancelled) return;

                if (msg.setupComplete) {
                  // Trigger interviewer's opening spoken greeting & Question 1
                  try {
                    session.sendClientContent({
                      turns: 'Begin the interview now by greeting me briefly and asking Question 1.',
                      turnComplete: true,
                    });
                  } catch {
                    // Ignore if server already initiated turn
                  }
                }

                const sc = msg.serverContent;
                if (sc) {
                  // Barge-in interruption: clear queued AI audio immediately
                  if (sc.interrupted) {
                    stopAllPlayback();
                    setWasInterrupted(true);
                    setTimeout(() => setWasInterrupted(false), 1800);
                  }

                  if (sc.inputTranscription?.text) {
                    appendTranscript('user', sc.inputTranscription.text);
                  }

                  if (sc.outputTranscription?.text) {
                    appendTranscript('ai', sc.outputTranscription.text);
                  }

                  if (sc.modelTurn?.parts) {
                    for (const part of sc.modelTurn.parts) {
                      if (part.inlineData?.data) {
                        playPcm24kChunk(part.inlineData.data);
                      } else if (part.text && !sc.outputTranscription?.text) {
                        appendTranscript('ai', part.text);
                      }
                    }
                  }
                }

                if (msg.goAway) {
                  toast('Live session closing soon — wrapping up.');
                }
              },
              onerror: (err) => {
                if (cancelled || isEndingRef.current) return;
                const msg = err?.message || 'Live voice connection error.';
                setErrorMessage(msg);
                setStatus('error');
              },
              onclose: () => {
                if (cancelled || isEndingRef.current) return;
                if (transcriptRef.current.some((t) => t.speaker === 'user')) {
                  toast('Live connection closed — click End & Evaluate or switch to text mode.');
                } else {
                  handleFallback('Live voice connection closed before recording.');
                }
              },
            },
          });

          if (cancelled) {
            session.close();
            return;
          }
          sessionRef.current = session;

          // Capture mic PCM at 16 kHz and stream continuously for low-latency VAD/interruption
          const inputCtx = new AudioCtx();
          inputAudioCtxRef.current = inputCtx;
          const source = inputCtx.createMediaStreamSource(stream);
          const processor = inputCtx.createScriptProcessor(2048, 1, 1);
          processorRef.current = processor;

          processor.onaudioprocess = (event) => {
            if (isMutedRef.current || !sessionRef.current || isEndingRef.current) return;
            const channelData = event.inputBuffer.getChannelData(0);
            const pcm16 = downsampleFloat32ToInt16(channelData, inputCtx.sampleRate, 16000);
            if (!pcm16.length) return;
            try {
              sessionRef.current.sendRealtimeInput({
                audio: {
                  data: int16ToBase64(pcm16),
                  mimeType: 'audio/pcm;rate=16000',
                },
              });
            } catch {
              // Socket closed cleanly
            }
          };

          const silentGain = inputCtx.createGain();
          silentGain.gain.value = 0;
          source.connect(processor);
          processor.connect(silentGain);
          silentGain.connect(inputCtx.destination);
        } else if (tokenData.provider === 'openai') {
          const pc = new RTCPeerConnection();
          peerRef.current = pc;

          const audioEl = remoteAudioRef.current || document.createElement('audio');
          audioEl.autoplay = true;
          pc.ontrack = (e) => {
            audioEl.srcObject = e.streams[0];
          };

          const dc = pc.createDataChannel('oai-events');
          dataChannelRef.current = dc;
          dc.onopen = () => {
            startTimeRef.current = Date.now();
            setStatus('live');
            dc.send(JSON.stringify({ type: 'response.create' }));
          };
          dc.onmessage = (e) => {
            try {
              const ev = JSON.parse(e.data);
              if (ev.type === 'input_audio_buffer.speech_started') {
                setWasInterrupted(true);
                setTimeout(() => setWasInterrupted(false), 1800);
              } else if (ev.type === 'response.audio_transcript.delta' && ev.delta) {
                appendTranscript('ai', ev.delta);
              } else if (
                ev.type === 'conversation.item.input_audio_transcription.completed' &&
                ev.transcript
              ) {
                appendTranscript('user', ev.transcript);
              }
            } catch {
              // Ignore non-JSON control messages
            }
          };

          stream.getTracks().forEach((track) => pc.addTrack(track, stream));
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);

          const sdpRes = await fetch('https://api.openai.com/v1/realtime/calls', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${tokenData.token}`,
              'Content-Type': 'application/sdp',
            },
            body: offer.sdp,
          });
          if (!sdpRes.ok) {
            throw new Error(`OpenAI Realtime handshake failed (${sdpRes.status})`);
          }
          const answerSdp = await sdpRes.text();
          await pc.setRemoteDescription({ type: 'answer', sdp: answerSdp });
        } else {
          throw new Error('Unsupported live voice provider');
        }
      } catch (err) {
        if (cancelled) return;
        const msg = err?.message || 'Unable to initialize live voice session.';
        setErrorMessage(msg);
        setStatus('error');
        toast.error(`${msg} Falling back to text mode.`);
        handleFallback(msg);
      }
    };

    startLiveSession();

    return () => {
      cancelled = true;
      teardownMediaAndConnections();
    };
  }, [
    sessionId,
    appendTranscript,
    playPcm24kChunk,
    stopAllPlayback,
    teardownMediaAndConnections,
    handleFallback,
  ]);

  const toggleMute = () => {
    const nextMuted = !isMuted;
    isMutedRef.current = nextMuted;
    setIsMuted(nextMuted);
    if (micStreamRef.current) {
      micStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = !nextMuted;
      });
    }
    setStatus(nextMuted ? 'muted' : 'live');
  };

  const handleManualInterrupt = () => {
    stopAllPlayback();
    setWasInterrupted(true);
    setTimeout(() => setWasInterrupted(false), 1500);
    if (dataChannelRef.current?.readyState === 'open') {
      dataChannelRef.current.send(JSON.stringify({ type: 'response.cancel' }));
    }
  };

  const remainingSeconds = Math.max(0, maxSeconds - elapsedSeconds);
  const hasUserAnswers = transcript.some((t) => t.speaker === 'user' && t.text.trim());

  return (
    <div className="space-y-6 animate-slide-up">
      <audio ref={remoteAudioRef} className="hidden" />

      {/* Top Live Session Bar */}
      <Card className="p-6 space-y-5" elevated>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-2xl border flex items-center justify-center ${
                status === 'live'
                  ? 'tone-accent'
                  : status === 'muted'
                  ? 'tone-warning'
                  : 'tone-default'
              }`}
            >
              <Radio
                size={20}
                className={status === 'live' ? 'animate-pulse' : ''}
              />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold text-text-primary">
                  Live Voice Interview
                </h2>
                <Badge
                  variant={
                    status === 'live'
                      ? 'success'
                      : status === 'muted'
                      ? 'warning'
                      : status === 'error'
                      ? 'danger'
                      : 'accent'
                  }
                >
                  {status === 'connecting'
                    ? 'Connecting...'
                    : status === 'live'
                    ? aiSpeaking
                      ? 'AI Speaking'
                      : 'Listening'
                    : status === 'muted'
                    ? 'Mic Muted'
                    : status === 'ending'
                    ? 'Evaluating...'
                    : 'Disconnected'}
                </Badge>
                {wasInterrupted && <Badge variant="warning">Interrupted</Badge>}
              </div>
              <p className="text-xs text-text-muted mt-0.5">
                {questions.length} planned questions · Speak naturally or interrupt anytime
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <div
              title="Remaining live voice time"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-mono text-xs ${
                remainingSeconds <= 60 ? 'tone-warning' : 'bg-base border-border text-text-primary'
              }`}
            >
              <Clock size={13} className="text-accent" />
              Limit: {formatMMSS(remainingSeconds)}
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => handleFallback('Switched to text mode by user')}
              disabled={isEvaluating}
              leftIcon={<MessageSquare size={14} />}
            >
              Switch to Text Mode
            </Button>
          </div>
        </div>

        {/* Live Status Visual & Controls */}
        {status === 'connecting' ? (
          <div className="py-10 flex flex-col items-center justify-center gap-3 bg-base rounded-2xl border border-border">
            <Spinner size="lg" />
            <p className="text-xs text-text-muted">
              Minting short-lived session token and connecting audio stream...
            </p>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-base border border-border flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-full border flex items-center justify-center ${
                  aiSpeaking ? 'tone-accent animate-pulse' : 'tone-success'
                }`}
              >
                {aiSpeaking ? <Volume2 size={18} /> : <Mic size={18} />}
              </div>
              <div className="text-xs">
                <p className="font-semibold text-text-primary">
                  {aiSpeaking
                    ? 'AI Interviewer is speaking...'
                    : isMuted
                    ? 'Microphone muted'
                    : 'Your turn — speak clearly into your microphone'}
                </p>
                <p className="text-text-muted">
                  Start speaking anytime to interrupt and take the floor.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {aiSpeaking && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleManualInterrupt}
                  leftIcon={<Hand size={14} />}
                >
                  Interrupt
                </Button>
              )}
              <Button
                type="button"
                variant={isMuted ? 'danger' : 'secondary'}
                size="sm"
                onClick={toggleMute}
                disabled={isEvaluating}
                leftIcon={isMuted ? <MicOff size={14} /> : <Mic size={14} />}
              >
                {isMuted ? 'Unmute Mic' : 'Mute Mic'}
              </Button>
              <Button
                type="button"
                size="sm"
                isLoading={isEvaluating}
                loadingText="Scoring..."
                disabled={!hasUserAnswers || isEvaluating}
                onClick={handleFinishAndScore}
                leftIcon={<PhoneOff size={14} />}
              >
                End & Evaluate
              </Button>
            </div>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="p-3.5 rounded-xl border tone-danger flex items-center justify-between gap-3 text-xs"
          >
            <div className="flex items-center gap-2">
              <AlertCircle size={15} />
              <span>{errorMessage}</span>
            </div>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={() => handleFallback(errorMessage)}
            >
              Fall Back to Text
            </Button>
          </div>
        )}
      </Card>

      {/* Live Transcript */}
      <Card className="p-6 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-primary">
            <Sparkles size={14} className="text-accent" />
            Live Transcript
          </div>
          <span className="text-xs font-mono text-text-muted">
            {transcript.length} turn{transcript.length !== 1 ? 's' : ''}
          </span>
        </div>

        <div className="bg-base border border-border rounded-xl p-4 max-h-80 overflow-y-auto space-y-3">
          {transcript.length === 0 ? (
            <p className="text-xs text-text-muted italic text-center py-6">
              Waiting for interviewer greeting...
            </p>
          ) : (
            transcript.map((item, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-xl text-sm leading-relaxed ${
                  item.speaker === 'ai'
                    ? 'bg-surface border border-border text-text-primary'
                    : 'bg-accent-subtle border border-accent/30 text-text-primary ml-4 sm:ml-10'
                }`}
              >
                <span className="block text-[10px] font-bold uppercase tracking-wider text-accent mb-1">
                  {item.speaker === 'ai' ? 'AI Interviewer' : 'You'}
                </span>
                {item.text}
              </div>
            ))
          )}
          <div ref={transcriptBottomRef} />
        </div>
      </Card>
    </div>
  );
};

export default LiveVoiceWorkspace;
