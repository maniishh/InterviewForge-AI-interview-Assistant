'use strict';

const FILLER_PATTERNS = [
  /\byou know\b/gi,
  /\bi mean\b/gi,
  /\bsort of\b/gi,
  /\bkind of\b/gi,
  /\bum+\b/gi,
  /\buh+\b/gi,
  /\berm?\b/gi,
  /\bah+\b/gi,
  /\bbasically\b/gi,
  /\bactually\b/gi,
  /\bliterally\b/gi,
  /\blike\b/gi,
];

const countWords = (text = '') => {
  if (!text || typeof text !== 'string') return 0;
  return text.trim().split(/\s+/).filter(Boolean).length;
};

const countFillerWords = (text = '') => {
  if (!text || typeof text !== 'string') return 0;
  let total = 0;
  for (const pattern of FILLER_PATTERNS) {
    const matches = text.match(pattern);
    if (matches) {
      total += matches.length;
    }
  }
  return total;
};

/**
 * Deterministically computes speech delivery metrics in code (never AI).
 */
const calculateVoiceMetrics = ({
  text = '',
  durationSeconds = 0,
  longPauses = 0,
} = {}) => {
  const safeDuration =
    typeof durationSeconds === 'number' && Number.isFinite(durationSeconds) && durationSeconds > 0
      ? Math.round(durationSeconds)
      : 0;
  const safePauses =
    typeof longPauses === 'number' && Number.isFinite(longPauses) && longPauses >= 0
      ? Math.round(longPauses)
      : 0;

  const wordCount = countWords(text);
  const fillerWordCount = countFillerWords(text);
  const effectiveSeconds = Math.max(safeDuration, 1);
  const wordsPerMinute =
    wordCount > 0 && safeDuration > 0
      ? Math.round((wordCount / effectiveSeconds) * 60)
      : 0;

  return {
    wordsPerMinute,
    fillerWordCount,
    longPauses: safePauses,
    durationSeconds: safeDuration,
  };
};

module.exports = {
  FILLER_PATTERNS,
  countWords,
  countFillerWords,
  calculateVoiceMetrics,
};
