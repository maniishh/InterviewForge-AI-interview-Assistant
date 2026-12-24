import { useState } from 'react';
import { Mic, Type, RotateCcw, Send, Edit3, Volume2, Square, AlertTriangle, Gauge, MessageSquareWarning, PauseCircle } from 'lucide-react';
import useSpeechToText from '../../hooks/useSpeechToText';
import useVoiceRecorder from '../../hooks/useVoiceRecorder';
import { calculateVoiceMetrics } from '../../utils/voiceMetrics';
import Spinner from '../ui/Spinner';
import VoiceBrowserWarning from './VoiceBrowserWarning';

const VoiceMetricsPills = ({ metrics }) => {
  if (!metrics) return null;
  return (
    <div className="grid grid-cols-3 gap-2.5 pt-1">
      <div className="p-2.5 rounded-xl bg-surface border border-border flex items-center gap-2">
        <Gauge size={14} className="text-accent flex-shrink-0" />
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-text-muted">Words / Min</p>
          <p className="text-xs sm:text-sm font-mono font-bold text-text-primary">
            {metrics.wordsPerMinute} WPM
          </p>
        </div>
      </div>
      <div className="p-2.5 rounded-xl bg-surface border border-border flex items-center gap-2">
        <MessageSquareWarning size={14} className="text-accent flex-shrink-0" />
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-text-muted">Filler Words</p>
          <p className="text-xs sm:text-sm font-mono font-bold text-text-primary">
            {metrics.fillerWordCount}
          </p>
        </div>
      </div>
      <div className="p-2.5 rounded-xl bg-surface border border-border flex items-center gap-2">
        <PauseCircle size={14} className="text-accent flex-shrink-0" />
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-text-muted">Long Pauses</p>
          <p className="text-xs sm:text-sm font-mono font-bold text-text-primary">
            {metrics.longPauses}
          </p>
        </div>
      </div>
    </div>
  );
};

const Waveform = ({ audioLevel, isListening }) => {
  const bars = 16;
  const phases = Array.from({ length: bars }, (_, i) =>
    Math.sin((i / bars) * Math.PI * 2) * 0.5 + 0.5
  );
  return (
    <div className="flex items-center gap-[3px] h-9">
      {phases.map((phase, i) => {
        const h = isListening
          ? Math.max(5, 5 + (audioLevel / 100) * 30 * phase)
          : 5;
        return (
          <div
            key={i}
            className="w-[3px] rounded-full transition-[height] duration-75"
            style={{
              height: `${h}px`,
              background: isListening ? 'var(--accent)' : 'var(--border-strong)',
              opacity: isListening ? 0.45 + phase * 0.55 : 0.75,
            }}
          />
        );
      })}
    </div>
  );
};

const ModeToggle = ({ mode, onChange }) => (
  <div className="inline-flex bg-elevated border border-border rounded-xl p-1 gap-1">
    {[
      { key: 'voice', icon: Mic, label: 'Voice' },
      { key: 'text', icon: Type, label: 'Text' },
    ].map(({ key, icon: Icon, label }) => (
      <button
        key={key}
        type="button"
        onClick={() => onChange(key)}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
          mode === key
            ? 'bg-surface text-accent shadow-sm'
            : 'text-text-muted hover:text-text-primary'
        }`}
      >
        <Icon size={13} />
        {label}
      </button>
    ))}
  </div>
);

const SubmitBtn = ({ disabled, onClick, loading }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="btn-primary px-5 py-2.5 text-sm"
  >
    {loading ? (
      <>
        <Spinner size="sm" light />
        <span>Evaluating Answer...</span>
      </>
    ) : (
      <>
        <Send size={14} />
        <span>Submit Answer</span>
      </>
    )}
  </button>
);

const VoiceAnswerInput = ({
  onAnswer,
  onDraftChange,
  isSubmitting = false,
  disabled = false,
  initialAnswer = '',
  submittedMetrics = null,
}) => {
  const {
    transcript,
    interimText,
    isListening,
    speakingSeconds,
    speechLongPauses,
    isSupported,
    error: speechError,
    startListening,
    stopListening,
    resetTranscript,
  } = useSpeechToText({ language: 'en-US', continuous: true });

  const [inputMode, setInputMode] = useState(() => {
    if (submittedMetrics) return 'voice';
    return initialAnswer || !isSupported ? 'text' : 'voice';
  });
  const [textAnswer, setTextAnswer] = useState(initialAnswer || '');
  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState('');

  const {
    audioLevel,
    longPauses: audioLongPauses,
    hasPermission,
    permError,
    requestPermission,
    startMonitoring,
    stopMonitoring,
    resetPauseStats,
  } = useVoiceRecorder();

  const phase = isListening ? 'listening' : transcript ? 'reviewing' : 'idle';

  const handleMicClick = async () => {
    if (disabled || isSubmitting) return;
    if (isListening) {
      stopListening();
      stopMonitoring();
      return;
    }
    if (hasPermission === null) {
      const ok = await requestPermission();
      if (!ok) return;
    }
    resetTranscript();
    resetPauseStats();
    setIsEditing(false);
    startListening();
    startMonitoring();
  };

  const confirmText = isEditing ? editDraft : transcript;
  const activeLongPauses = hasPermission ? audioLongPauses : speechLongPauses;
  const liveVoiceMetrics =
    inputMode === 'voice' && confirmText.trim()
      ? calculateVoiceMetrics({
          text: confirmText,
          durationSeconds: speakingSeconds,
          longPauses: activeLongPauses,
        })
      : null;

  const handleSubmit = () => {
    const text =
      inputMode === 'text'
        ? textAnswer
        : isEditing
        ? editDraft
        : transcript;
    if (!text.trim() || isSubmitting || disabled) return;
    if (inputMode === 'voice') {
      onAnswer(text.trim(), {
        inputMode: 'voice',
        voiceMetrics: liveVoiceMetrics,
      });
    } else {
      onAnswer(text.trim(), { inputMode: 'text' });
    }
  };

  const handleReset = () => {
    stopListening();
    stopMonitoring();
    resetTranscript();
    resetPauseStats();
    setIsEditing(false);
    setEditDraft('');
  };

  const wordCount = confirmText.trim().split(/\s+/).filter(Boolean).length;
  const textWordCount = textAnswer.trim().split(/\s+/).filter(Boolean).length;
  const canSubmit = confirmText.trim().length > 0 && !isSubmitting && !disabled;
  const error = speechError || permError;

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
        <div>
          <p className="text-sm font-semibold text-text-primary">Your Response</p>
          <p className="text-xs text-text-muted">
            {inputMode === 'voice'
              ? 'Record with your microphone or switch to text'
              : 'Write a structured, detailed response'}
          </p>
        </div>

        <ModeToggle
          mode={inputMode}
          onChange={(m) => {
            setInputMode(m);
            handleReset();
          }}
        />
      </div>

      {inputMode === 'voice' && <VoiceBrowserWarning />}

      <div
        className={`rounded-2xl border p-5 transition-colors bg-base ${
          phase === 'listening'
            ? 'border-accent'
            : phase === 'reviewing'
            ? 'border-success'
            : 'border-border'
        }`}
      >
        {inputMode === 'text' ? (
          <div className="animate-fade-in">
            <textarea
              rows={6}
              disabled={disabled || isSubmitting}
              value={textAnswer}
              onChange={(e) => {
                const value = e.target.value;
                setTextAnswer(value);
                onDraftChange?.(value);
              }}
              placeholder="Type your answer here... Explain your reasoning, trade-offs, and complexity."
              className="w-full bg-surface border border-border rounded-xl p-4 text-sm text-text-primary placeholder-text-subtle leading-relaxed resize-y outline-none focus:border-accent transition-all disabled:opacity-65 disabled:cursor-not-allowed"
            />
            <div className="flex items-center justify-between gap-3 mt-3 flex-wrap">
              <div className="flex items-center gap-3 text-xs text-text-muted">
                <span className="font-mono">{textWordCount} words</span>
                {textWordCount > 0 && textWordCount < 15 && !disabled && (
                  <span className="inline-flex items-center gap-1 border tone-warning px-2 py-0.5 rounded-md">
                    <AlertTriangle size={11} /> Add more detail for stronger evaluation
                  </span>
                )}
              </div>

              <SubmitBtn
                disabled={!textAnswer.trim() || isSubmitting || disabled}
                onClick={handleSubmit}
                loading={isSubmitting}
              />
            </div>
          </div>
        ) : phase === 'idle' ? (
          <div className="flex flex-col items-center justify-center py-7 px-4 gap-4 animate-fade-in">
            {error && (
              <div className="w-full px-3.5 py-2.5 rounded-xl border tone-danger text-xs">
                {error} —{' '}
                <button
                  type="button"
                  onClick={() => setInputMode('text')}
                  className="underline font-semibold"
                >
                  switch to text input
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleMicClick}
              disabled={disabled || isSubmitting}
              className="w-20 h-20 rounded-full border-2 tone-accent hover:border-accent hover:scale-105 flex items-center justify-center transition-all duration-150 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Start recording answer"
            >
              <Mic size={28} />
            </button>

            <div className="text-center">
              <p className="text-sm font-semibold text-text-primary">
                {disabled ? 'Answer submitted' : 'Click microphone to start speaking'}
              </p>
              {!disabled && (
                <p className="text-xs text-text-muted mt-0.5">
                  Speak naturally — live transcription appears as you talk
                </p>
              )}
            </div>

            {disabled && submittedMetrics && (
              <div className="w-full space-y-2.5 pt-2 border-t border-border">
                {initialAnswer && (
                  <p className="text-xs text-text-muted bg-surface border border-border rounded-xl p-3">
                    {initialAnswer}
                  </p>
                )}
                <VoiceMetricsPills metrics={submittedMetrics} />
              </div>
            )}
          </div>
        ) : phase === 'listening' ? (
          <div className="animate-fade-in space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full animate-pulse" style={{ background: 'var(--danger)' }} />
                <span className="text-xs font-bold tracking-wider uppercase" style={{ color: 'var(--danger-text)' }}>
                  Recording
                </span>
              </div>

              <Waveform audioLevel={audioLevel} isListening />

              <button
                type="button"
                onClick={handleMicClick}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border tone-danger text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                <Square size={11} className="fill-current" />
                Stop
              </button>
            </div>

            <div className="bg-surface border border-border rounded-xl p-4 min-h-[110px] text-sm leading-relaxed text-text-primary">
              {transcript ? (
                <span>{transcript}</span>
              ) : (
                <span className="text-text-subtle italic">
                  Listening... start speaking your answer.
                </span>
              )}
              {interimText && <span className="text-text-muted"> {interimText}</span>}
            </div>
          </div>
        ) : (
          <div className="animate-fade-in space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Volume2 size={15} style={{ color: 'var(--success)' }} />
                <span className="text-xs font-semibold" style={{ color: 'var(--success-text)' }}>
                  Transcript ready
                </span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full border tone-success">
                  {wordCount} words
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={disabled || isSubmitting}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border bg-surface text-xs font-medium text-text-muted hover:text-text-primary hover:border-border-strong transition-colors disabled:opacity-50"
                >
                  <RotateCcw size={11} /> Re-record
                </button>
                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditDraft(transcript);
                      setIsEditing(true);
                    }}
                    disabled={disabled || isSubmitting}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border bg-surface text-xs font-medium text-text-muted hover:text-text-primary hover:border-border-strong transition-colors disabled:opacity-50"
                  >
                    <Edit3 size={11} /> Edit
                  </button>
                )}
              </div>
            </div>

            {isEditing ? (
              <textarea
                value={editDraft}
                onChange={(e) => {
                  const value = e.target.value;
                  setEditDraft(value);
                  onDraftChange?.(value);
                }}
                rows={5}
                disabled={disabled || isSubmitting}
                autoFocus
                className="w-full bg-surface border border-accent rounded-xl p-3.5 text-sm text-text-primary leading-relaxed outline-none resize-y"
              />
            ) : (
              <div className="bg-surface border border-border rounded-xl p-3.5 text-sm text-text-primary leading-relaxed max-h-40 overflow-y-auto">
                {transcript}
              </div>
            )}

            {liveVoiceMetrics && <VoiceMetricsPills metrics={liveVoiceMetrics} />}

            {wordCount > 0 && wordCount < 15 && (
              <div className="px-3 py-2 rounded-lg border tone-warning text-xs flex items-center gap-1.5">
                <AlertTriangle size={12} /> Short answer — consider elaborating for a higher depth score.
              </div>
            )}

            <div className="flex justify-end pt-1">
              <SubmitBtn disabled={!canSubmit} onClick={handleSubmit} loading={isSubmitting} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VoiceAnswerInput;
