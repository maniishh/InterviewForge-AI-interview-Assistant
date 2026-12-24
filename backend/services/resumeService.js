'use strict';

const { PDFParse } = require('pdf-parse');
const AppError = require('../utils/AppError');

const MAX_RESUME_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_CONTEXT_CHARS = 3500;
const MAX_JOB_DESCRIPTION_CHARS = 5000;
const MAX_PDF_PAGES = 10;

const stripControlChars = (str) => {
  let out = '';
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code === 9 || code === 10 || code === 13 || (code >= 32 && code !== 127)) {
      out += str[i];
    } else {
      out += ' ';
    }
  }
  return out;
};

const sanitizeUntrustedContext = (rawText = '', maxChars = MAX_CONTEXT_CHARS) => {
  if (!rawText || typeof rawText !== 'string') return '';

  const cleaned = stripControlChars(rawText)
    // Escape angle brackets so untrusted text cannot forge closing XML/delimiter tags
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (cleaned.length <= maxChars) return cleaned;
  return `${cleaned.slice(0, maxChars)}…`;
};

const isValidPdfBuffer = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
};

/**
 * Extracts plain text from an in-memory PDF buffer and never persists the file.
 */
const extractTextFromPdfBuffer = async (buffer) => {
  if (!isValidPdfBuffer(buffer)) {
    throw AppError.badRequest('Invalid file contents. Only valid PDF documents are allowed.');
  }

  let parser;
  try {
    parser = new PDFParse({ data: buffer });
    const result = await parser.getText({ first: MAX_PDF_PAGES, pageJoiner: '\n' });
    const extracted = sanitizeUntrustedContext(result?.text || '', MAX_CONTEXT_CHARS);

    if (!extracted) {
      throw AppError.badRequest(
        'Could not extract readable text from this PDF resume. Please upload a text-based PDF or paste key details into the job description.'
      );
    }

    return extracted;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw AppError.badRequest(`Failed to read PDF resume: ${err.message}`);
  } finally {
    if (parser && typeof parser.destroy === 'function') {
      await parser.destroy().catch(() => {});
    }
  }
};

module.exports = {
  MAX_RESUME_BYTES,
  MAX_CONTEXT_CHARS,
  MAX_JOB_DESCRIPTION_CHARS,
  sanitizeUntrustedContext,
  isValidPdfBuffer,
  extractTextFromPdfBuffer,
};
