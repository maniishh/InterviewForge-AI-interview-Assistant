import { jsPDF } from 'jspdf';

const toAsciiPrintable = (str) => {
  let out = '';
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    if (c === 9 || c === 10 || c === 13 || (c >= 32 && c <= 126)) {
      out += str[i];
    } else {
      out += ' ';
    }
  }
  return out;
};

const sanitizePdfText = (value = '') =>
  toAsciiPrintable(
    String(value ?? '')
      .replace(/\u2192/g, '->')
      .replace(/\u2022/g, '-')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/\u2013|\u2014/g, '-')
      .replace(/\u00b7/g, '|')
  );

const formatSeconds = (seconds) => {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) return null;
  const rounded = Math.round(seconds);
  if (rounded < 60) return `${rounded}s`;
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}m ${secs}s`;
};

const formatScore = (val) =>
  typeof val === 'number' && Number.isFinite(val) ? `${val.toFixed(1)}/10` : 'N/A';

const slugify = (str = '') =>
  String(str)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'session';

const deriveLabel = (score = 0) => {
  if (score >= 9) return 'Outstanding';
  if (score >= 7) return 'Strong';
  if (score >= 5) return 'Developing';
  if (score >= 3) return 'Needs Work';
  return 'Beginning';
};

export const buildInterviewReportPdf = (reportInput) => {
  const session = reportInput?.session || reportInput || {};
  const overallScore = reportInput?.overallScore ?? session.overallScore ?? 0;
  const avgTechnical = reportInput?.avgTechnicalScore ?? session.avgTechnicalScore ?? 0;
  const avgCommunication =
    reportInput?.avgCommunicationScore ?? session.avgCommunicationScore ?? 0;
  const avgDepth = reportInput?.avgDepthScore ?? session.avgDepthScore ?? 0;
  const perfLabel = reportInput?.performance?.label || deriveLabel(overallScore);

  const company = sanitizePdfText(session.company || 'Interview');
  const jobRole = sanitizePdfText(session.jobRole || 'Candidate');
  const dateObj = new Date(session.completedAt || session.createdAt || Date.now());
  const dateDisplay = Number.isNaN(dateObj.getTime())
    ? 'N/A'
    : dateObj.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
  const dateSlug = Number.isNaN(dateObj.getTime())
    ? 'report'
    : dateObj.toISOString().slice(0, 10);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = 16;

  const ensureSpace = (needed = 10) => {
    if (y + needed > pageHeight - 16) {
      doc.addPage();
      y = 16;
    }
  };

  const writeWrapped = (
    text,
    { fontSize = 10, fontStyle = 'normal', color = [30, 41, 59], indent = 0, lineHeight = 5 } = {}
  ) => {
    const clean = sanitizePdfText(text).trim();
    if (!clean) return;
    doc.setFont('helvetica', fontStyle);
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(clean, Math.max(20, contentWidth - indent));
    for (const line of lines) {
      ensureSpace(lineHeight + 1);
      doc.text(line, margin + indent, y);
      y += lineHeight;
    }
  };

  const writeLabeledField = (label, value, { indent = 0, labelColor = [99, 91, 255] } = {}) => {
    const clean = sanitizePdfText(value).trim();
    if (!clean) return;
    ensureSpace(8);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...labelColor);
    doc.text(`${label}:`, margin + indent, y);
    y += 4.5;
    writeWrapped(clean, { fontSize: 9.5, indent: indent + 2, lineHeight: 4.5 });
    y += 1.5;
  };

  // Header Banner
  doc.setFillColor(99, 91, 255);
  doc.roundedRect(margin, y, contentWidth, 24, 3, 3, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text('InterviewForge Performance Report', margin + 5, y + 9);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const metaLine = sanitizePdfText(
    `${company} - ${jobRole} | ${dateDisplay} | ${(session.difficulty || 'medium').toUpperCase()} | ${
      session.mode === 'adaptive' ? 'Adaptive Mode' : 'Standard Mode'
    }`
  );
  doc.text(doc.splitTextToSize(metaLine, contentWidth - 10)[0], margin + 5, y + 17.5);
  y += 30;

  // Overall Score Summary Box
  ensureSpace(26);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, contentWidth, 22, 2.5, 2.5, 'FD');

  const scoreCols = [
    { label: 'OVERALL', value: `${formatScore(overallScore)} (${perfLabel})` },
    { label: 'TECHNICAL', value: formatScore(avgTechnical) },
    { label: 'COMMUNICATION', value: formatScore(avgCommunication) },
    { label: 'DEPTH', value: formatScore(avgDepth) },
  ];
  const colW = contentWidth / scoreCols.length;
  scoreCols.forEach((col, idx) => {
    const x = margin + idx * colW + 4;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(col.label, x, y + 7.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(23, 32, 51);
    doc.text(sanitizePdfText(col.value), x, y + 15.5);
  });
  y += 28;

  // Adaptive Progression & Topic Summary
  if (session.mode === 'adaptive' && session.difficultyHistory?.length > 0) {
    const progression = session.difficultyHistory
      .map((h) => `Q${(h.questionIndex ?? 0) + 1}: ${h.from} -> ${h.to}`)
      .join(' | ');
    writeLabeledField('Adaptive Difficulty Progression', progression);
  }

  const evaluations = session.evaluations || [];
  const improvementsList = evaluations.map((e) => e.improvements).filter(Boolean);
  const strengthsList = evaluations.map((e) => e.strengths).filter(Boolean);

  if (strengthsList.length > 0 || improvementsList.length > 0) {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(23, 32, 51);
    doc.text('Summary Highlights', margin, y);
    y += 6;

    if (strengthsList.length > 0) {
      writeLabeledField(
        'Key Strengths',
        strengthsList.slice(0, 3).map((s) => `- ${s}`).join('\n'),
        { labelColor: [22, 163, 74] }
      );
    }

    if (improvementsList.length > 0) {
      writeLabeledField(
        'Priority Improvements',
        improvementsList.slice(0, 3).map((s) => `- ${s}`).join('\n'),
        { labelColor: [217, 119, 6] }
      );
    }
    y += 2;
  }

  // Question-by-Question Details
  ensureSpace(14);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(23, 32, 51);
  doc.text('Question-by-Question Breakdown', margin, y);
  y += 6;

  const questions = session.questions || [];
  const answers = session.answers || [];
  const followUps = session.followUps || [];
  const codeSubmissions = session.codeSubmissions || [];

  questions.forEach((q, idx) => {
    const answer = answers.find((a) => a.questionIndex === idx);
    const evaluation = evaluations.find((e) => e.questionIndex === idx);
    const followUp = followUps.find((f) => f.questionIndex === idx);
    const codeSub = codeSubmissions.find((c) => c.questionIndex === idx);

    ensureSpace(18);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, margin + contentWidth, y);
    y += 5;

    const timeStr = formatSeconds(answer?.timeTakenSeconds);
    const metaTags = [
      `Q${idx + 1}`,
      (q.type || 'technical').toUpperCase(),
      q.category || 'General',
      q.difficulty ? q.difficulty.toUpperCase() : null,
      timeStr ? `Time: ${timeStr}` : null,
      evaluation ? `Score: ${formatScore(evaluation.overallScore)}` : null,
    ]
      .filter(Boolean)
      .join(' | ');

    writeWrapped(metaTags, {
      fontSize: 9,
      fontStyle: 'bold',
      color: [99, 91, 255],
      lineHeight: 4.5,
    });
    y += 1;

    const questionTitle = q.codingMeta?.title ? `${q.codingMeta.title}\n${q.text}` : q.text;
    writeWrapped(questionTitle, { fontSize: 10.5, fontStyle: 'bold', lineHeight: 5 });
    y += 2;

    if (codeSub) {
      writeLabeledField(
        `Submitted Code (${codeSub.language} - ${codeSub.testsPassed}/${codeSub.testsTotal} tests passed)`,
        codeSub.code
      );
    } else {
      writeLabeledField('Your Answer', answer?.text || 'No answer provided');
      if (answer?.inputMode === 'voice' && answer?.voiceMetrics) {
        const vm = answer.voiceMetrics;
        writeWrapped(
          `Voice Delivery -> Words/Min: ${vm.wordsPerMinute ?? 0} WPM | Filler Words: ${
            vm.fillerWordCount ?? 0
          } | Long Pauses: ${vm.longPauses ?? 0}`,
          { fontSize: 9, fontStyle: 'bold', color: [71, 85, 105], indent: 2, lineHeight: 4.5 }
        );
        y += 1.5;
      }
    }

    if (evaluation) {
      writeWrapped(
        `Scores -> Technical: ${formatScore(evaluation.technicalScore)} | Communication: ${formatScore(
          evaluation.communicationScore
        )} | Depth: ${formatScore(evaluation.depthScore)} | Overall: ${formatScore(
          evaluation.overallScore
        )}`,
        { fontSize: 9, fontStyle: 'bold', color: [71, 85, 105], lineHeight: 4.5 }
      );
      y += 1.5;

      writeLabeledField('AI Feedback', evaluation.feedback);
      writeLabeledField('Strengths', evaluation.strengths, { labelColor: [22, 163, 74] });
      writeLabeledField('Improvements', evaluation.improvements, { labelColor: [217, 119, 6] });
      writeLabeledField('Suggested Ideal Outline', evaluation.suggestedAnswer, {
        labelColor: [71, 85, 105],
      });
    }

    if (followUp) {
      writeWrapped('Follow-Up Question:', {
        fontSize: 9.5,
        fontStyle: 'bold',
        color: [99, 91, 255],
        indent: 4,
        lineHeight: 4.5,
      });
      writeWrapped(followUp.questionText, {
        fontSize: 9.5,
        fontStyle: 'bold',
        indent: 4,
        lineHeight: 4.5,
      });
      y += 1;
      writeLabeledField(
        'Follow-Up Answer',
        followUp.answerText || 'No follow-up answer provided',
        { indent: 4 }
      );
      if (followUp.inputMode === 'voice' && followUp.voiceMetrics) {
        const vm = followUp.voiceMetrics;
        writeWrapped(
          `Follow-Up Voice Delivery -> Words/Min: ${vm.wordsPerMinute ?? 0} WPM | Filler Words: ${
            vm.fillerWordCount ?? 0
          } | Long Pauses: ${vm.longPauses ?? 0}`,
          { fontSize: 9, fontStyle: 'bold', color: [71, 85, 105], indent: 6, lineHeight: 4.5 }
        );
        y += 1.5;
      }
      if (followUp.evaluation) {
        writeLabeledField(
          `Follow-Up Feedback (${formatScore(followUp.evaluation.overallScore)})`,
          followUp.evaluation.feedback,
          { indent: 4 }
        );
        writeLabeledField('Follow-Up Improvements', followUp.evaluation.improvements, {
          indent: 4,
          labelColor: [217, 119, 6],
        });
      }
    }

    y += 2;
  });

  // Footer page numbers on all pages
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Generated by InterviewForge  |  Page ${p} of ${pageCount}`,
      margin,
      pageHeight - 8
    );
  }

  const filename = `interviewforge-${slugify(company)}-${slugify(jobRole)}-${dateSlug}.pdf`;
  return { doc, filename };
};

export const downloadInterviewReportPdf = (reportInput) => {
  const { doc, filename } = buildInterviewReportPdf(reportInput);
  doc.save(filename);
  return filename;
};
