import { useState } from 'react';
import {
  Building2,
  Briefcase,
  Gauge,
  Sparkles,
  ChevronRight,
  Clock,
  Layers,
  CheckCircle2,
  Lightbulb,
  AlertCircle,
  RotateCcw,
  TrendingUp,
  Code2,
  FileText,
  Upload,
  X,
  Radio,
} from 'lucide-react';
import useInterview from '../hooks/useInterview';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';

const COMPANIES = [
  'Google',
  'Amazon',
  'Microsoft',
  'Meta',
  'Apple',
  'Netflix',
  'Uber',
  'Airbnb',
  'Stripe',
  'Flipkart',
];

const ROLES = [
  'Backend Engineer',
  'Frontend Engineer',
  'Full Stack Developer',
  'SDE-1',
  'SDE-2',
  'Senior Engineer',
  'Data Engineer',
  'DevOps Engineer',
];

const DIFFICULTIES = [
  {
    value: 'easy',
    label: 'Entry Level',
    exp: '0–1 yrs',
    detail: 'Core fundamentals, data structures, clean explanations',
    badgeVariant: 'success',
    dot: 'var(--success)',
    tip: 'Focus on clear problem decomposition, clean base cases, and time complexity.',
  },
  {
    value: 'medium',
    label: 'Mid Level',
    exp: '2–4 yrs',
    detail: 'Applied algorithms, API trade-offs, practical design',
    badgeVariant: 'accent',
    dot: 'var(--accent)',
    tip: 'Balance correctness with scalability trade-offs and structured STAR stories.',
  },
  {
    value: 'hard',
    label: 'Senior Level',
    exp: '5+ yrs',
    detail: 'Distributed systems, bottlenecks, deep architecture',
    badgeVariant: 'warning',
    dot: 'var(--warning)',
    tip: 'Lead with requirements, failure modes, consistency models, and measurable impact.',
  },
];

const COUNTS = [3, 5, 7, 10];

const INTERVIEW_TYPES = [
  { label: 'Technical', variant: 'technical' },
  { label: 'Behavioral', variant: 'behavioral' },
  { label: 'System Design', variant: 'system-design' },
];

const MAX_RESUME_BYTES = 2 * 1024 * 1024; // 2 MB

const Setup = () => {
  const { startInterview, isStarting, startError, clearStartError } = useInterview();

  const [form, setForm] = useState({
    company: '',
    jobRole: '',
    difficulty: 'medium',
    questionCount: 5,
    mode: 'static',
    includeCoding: false,
    liveVoice: false,
    jobDescription: '',
  });
  const [resumeFile, setResumeFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [showCompanySuggestions, setShowCompanySuggestions] = useState(false);
  const [showRoleSuggestions, setShowRoleSuggestions] = useState(false);

  const companySuggestions = COMPANIES.filter(
    (c) => c.toLowerCase().includes(form.company.toLowerCase()) && form.company
  );
  const roleSuggestions = ROLES.filter(
    (r) => r.toLowerCase().includes(form.jobRole.toLowerCase()) && form.jobRole
  );

  const selectedDifficulty =
    DIFFICULTIES.find((d) => d.value === form.difficulty) || DIFFICULTIES[1];

  const handleResumeSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setErrors((p) => ({ ...p, resume: 'Only PDF (.pdf) resume files are allowed' }));
      e.target.value = '';
      return;
    }

    if (file.size > MAX_RESUME_BYTES) {
      setErrors((p) => ({ ...p, resume: 'Resume PDF must be 2 MB or smaller' }));
      e.target.value = '';
      return;
    }

    setErrors((p) => ({ ...p, resume: '' }));
    setResumeFile(file);
  };

  const validate = () => {
    const e = {};
    if (!form.company.trim()) e.company = 'Company name is required';
    else if (form.company.trim().length < 2) e.company = 'Company name must be at least 2 characters';
    if (!form.jobRole.trim()) e.jobRole = 'Job role is required';
    else if (form.jobRole.trim().length < 2) e.jobRole = 'Job role must be at least 2 characters';
    if (form.jobDescription.length > 5000) e.jobDescription = 'Job description cannot exceed 5000 characters';
    return e;
  };

  const runStartInterview = async () => {
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setErrors({});
    clearStartError();
    await startInterview({
      ...form,
      company: form.company.trim(),
      jobRole: form.jobRole.trim(),
      jobDescription: form.jobDescription.trim(),
      resumeFile,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await runStartInterview();
  };

  return (
    <div className="space-y-6 page-enter">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent mb-1">
          <Sparkles size={13} />
          AI Session Builder
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
          New Mock Interview
        </h1>
        <p className="text-sm text-text-muted mt-0.5">
          Tailor your interview loop by target company, role, and experience level.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          <Card className="p-6 space-y-5">
            {/* Target Company */}
            <div>
              <label className="flex items-center gap-2 text-xs font-semibold text-text-primary uppercase tracking-wider mb-2">
                <Building2 size={14} className="text-accent" />
                Target Company
              </label>
              <div className="relative">
                <input
                  className={`input-base ${errors.company ? '!border-danger' : ''}`}
                  placeholder="e.g. Google, Amazon, Stripe..."
                  value={form.company}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, company: e.target.value }));
                    setShowCompanySuggestions(true);
                    if (errors.company) setErrors((p) => ({ ...p, company: '' }));
                  }}
                  onFocus={() => setShowCompanySuggestions(true)}
                  onBlur={() => setTimeout(() => setShowCompanySuggestions(false), 150)}
                />

                {showCompanySuggestions && companySuggestions.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1.5 z-20 bg-surface border border-border rounded-xl shadow-card-lg overflow-hidden">
                    {companySuggestions.map((c) => (
                      <button
                        key={c}
                        type="button"
                        className="w-full text-left px-3.5 py-2 text-sm text-text-primary hover:bg-accent-subtle hover:text-accent transition-colors"
                        onMouseDown={() => {
                          setForm((p) => ({ ...p, company: c }));
                          setShowCompanySuggestions(false);
                          if (errors.company) setErrors((p) => ({ ...p, company: '' }));
                        }}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {errors.company && (
                <p className="text-xs mt-1.5 flex items-center gap-1" style={{ color: 'var(--danger-text)' }}>
                  <AlertCircle size={12} /> {errors.company}
                </p>
              )}

              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {COMPANIES.slice(0, 7).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setForm((p) => ({ ...p, company: c }));
                      if (errors.company) setErrors((p) => ({ ...p, company: '' }));
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-all duration-150 ${
                      form.company === c
                        ? 'tone-accent font-semibold'
                        : 'bg-base border-border text-text-muted hover:border-border-strong hover:text-text-primary'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-px bg-border" />

            {/* Job Role */}
            <div>
              <label className="flex items-center gap-2 text-xs font-semibold text-text-primary uppercase tracking-wider mb-2">
                <Briefcase size={14} className="text-accent" />
                Job Role
              </label>
              <div className="relative">
                <input
                  className={`input-base ${errors.jobRole ? '!border-danger' : ''}`}
                  placeholder="e.g. Backend Engineer, SDE-2..."
                  value={form.jobRole}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, jobRole: e.target.value }));
                    setShowRoleSuggestions(true);
                    if (errors.jobRole) setErrors((p) => ({ ...p, jobRole: '' }));
                  }}
                  onFocus={() => setShowRoleSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowRoleSuggestions(false), 150)}
                />

                {showRoleSuggestions && roleSuggestions.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1.5 z-20 bg-surface border border-border rounded-xl shadow-card-lg overflow-hidden">
                    {roleSuggestions.map((r) => (
                      <button
                        key={r}
                        type="button"
                        className="w-full text-left px-3.5 py-2 text-sm text-text-primary hover:bg-accent-subtle hover:text-accent transition-colors"
                        onMouseDown={() => {
                          setForm((p) => ({ ...p, jobRole: r }));
                          setShowRoleSuggestions(false);
                          if (errors.jobRole) setErrors((p) => ({ ...p, jobRole: '' }));
                        }}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {errors.jobRole && (
                <p className="text-xs mt-1.5 flex items-center gap-1" style={{ color: 'var(--danger-text)' }}>
                  <AlertCircle size={12} /> {errors.jobRole}
                </p>
              )}

              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {ROLES.slice(0, 6).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setForm((p) => ({ ...p, jobRole: r }));
                      if (errors.jobRole) setErrors((p) => ({ ...p, jobRole: '' }));
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-all duration-150 ${
                      form.jobRole === r
                        ? 'tone-accent font-semibold'
                        : 'bg-base border-border text-text-muted hover:border-border-strong hover:text-text-primary'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-px bg-border" />

            {/* Difficulty Level */}
            <div>
              <label className="flex items-center gap-2 text-xs font-semibold text-text-primary uppercase tracking-wider mb-2.5">
                <Gauge size={14} className="text-accent" />
                Difficulty Level
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {DIFFICULTIES.map((d) => {
                  const active = form.difficulty === d.value;
                  return (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, difficulty: d.value }))}
                      className={`p-3.5 rounded-xl border text-left transition-all duration-150 ${
                        active
                          ? 'bg-accent-subtle border-accent shadow-sm'
                          : 'bg-base border-border hover:border-border-strong hover:bg-surface'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="w-2 h-2 rounded-full" style={{ background: d.dot }} />
                        <span className="text-[11px] font-mono text-text-muted">{d.exp}</span>
                      </div>
                      <p className="text-sm font-semibold text-text-primary">{d.label}</p>
                      <p className="text-[11px] text-text-muted mt-1 leading-snug">{d.detail}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="h-px bg-border" />

            {/* Interview Type & Question Count */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="flex items-center gap-2 text-xs font-semibold text-text-primary uppercase tracking-wider mb-2.5">
                  <Layers size={14} className="text-accent" />
                  Interview Format
                </label>
                <div className="p-3 rounded-xl bg-base border border-border">
                  <div className="flex flex-wrap gap-1.5 mb-1.5">
                    {INTERVIEW_TYPES.map((t) => (
                      <Badge key={t.label} variant={t.variant}>
                        {t.label}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-[11px] text-text-muted">
                    Balanced loop generated for your role
                  </p>
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 text-xs font-semibold text-text-primary uppercase tracking-wider mb-2.5">
                  <Clock size={14} className="text-accent" />
                  Number of Questions
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {COUNTS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, questionCount: n }))}
                      className={`py-2.5 rounded-xl border font-mono font-bold text-sm transition-all duration-150 ${
                        form.questionCount === n
                          ? 'bg-accent text-white border-accent shadow-sm'
                          : 'bg-base border-border text-text-primary hover:border-border-strong'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-text-muted mt-2">
                  Est. {form.questionCount * 3}–{form.questionCount * 5} minutes total
                </p>
              </div>
            </div>

            <div className="h-px bg-border" />

            {/* Adaptive Difficulty Toggle */}
            <div className="flex items-start justify-between gap-4 p-4 rounded-xl bg-base border border-border">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <TrendingUp size={14} className="text-accent" />
                  <span className="text-xs font-semibold text-text-primary uppercase tracking-wider">
                    Adaptive Mode
                  </span>
                  <Badge variant={form.mode === 'adaptive' ? 'accent' : 'default'}>
                    {form.mode === 'adaptive' ? 'Enabled' : 'Optional'}
                  </Badge>
                </div>
                <p className="text-xs text-text-muted leading-relaxed">
                  {form.mode === 'adaptive'
                    ? 'Generates one question at a time: raises difficulty on scores of 8+ and lowers it below 5.'
                    : 'Off by default (Static Mode generates all questions upfront at your selected difficulty).'}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={form.mode === 'adaptive'}
                aria-label="Toggle adaptive interview mode"
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    mode: p.mode === 'adaptive' ? 'static' : 'adaptive',
                  }))
                }
                className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full border transition-colors duration-200 focus:outline-none ${
                  form.mode === 'adaptive'
                    ? 'bg-accent border-accent'
                    : 'bg-surface border-border-strong'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    form.mode === 'adaptive' ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Coding Round Toggle */}
            <div className="flex items-start justify-between gap-4 p-4 rounded-xl bg-base border border-border">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <Code2 size={14} className="text-accent" />
                  <span className="text-xs font-semibold text-text-primary uppercase tracking-wider">
                    Coding Round
                  </span>
                  <Badge variant={form.includeCoding ? 'accent' : 'default'}>
                    {form.includeCoding ? 'Monaco + Judge0' : 'Optional'}
                  </Badge>
                </div>
                <p className="text-xs text-text-muted leading-relaxed">
                  {form.includeCoding
                    ? 'Interactive Monaco code editor supporting JavaScript, Python & Java with live Judge0 test execution and AI code review.'
                    : 'Turn on to practice live coding problems instead of Q&A prompts.'}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={form.includeCoding}
                aria-label="Toggle coding round"
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    includeCoding: !p.includeCoding,
                    liveVoice: !p.includeCoding ? false : p.liveVoice,
                  }))
                }
                className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full border transition-colors duration-200 focus:outline-none ${
                  form.includeCoding
                    ? 'bg-accent border-accent'
                    : 'bg-surface border-border-strong'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    form.includeCoding ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Live Voice Interview Toggle */}
            <div className="flex items-start justify-between gap-4 p-4 rounded-xl bg-base border border-border">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <Radio size={14} className="text-accent" />
                  <span className="text-xs font-semibold text-text-primary uppercase tracking-wider">
                    Live Voice Interview
                  </span>
                  <Badge variant={form.liveVoice ? 'accent' : 'default'}>
                    {form.liveVoice ? 'Realtime AI Audio' : 'Optional'}
                  </Badge>
                </div>
                <p className="text-xs text-text-muted leading-relaxed">
                  {form.liveVoice
                    ? 'AI asks questions aloud, listens, handles interruptions & follow-ups, then scores the transcript (auto-fallback to text if unavailable).'
                    : 'Enable real-time two-way spoken conversation with the AI interviewer.'}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={form.liveVoice}
                aria-label="Toggle live voice interview"
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    liveVoice: !p.liveVoice,
                    includeCoding: !p.liveVoice ? false : p.includeCoding,
                  }))
                }
                className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full border transition-colors duration-200 focus:outline-none ${
                  form.liveVoice
                    ? 'bg-accent border-accent'
                    : 'bg-surface border-border-strong'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    form.liveVoice ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="h-px bg-border" />

            {/* Optional Personalization: Resume PDF & Job Description */}
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label className="flex items-center gap-2 text-xs font-semibold text-text-primary uppercase tracking-wider">
                    <FileText size={14} className="text-accent" />
                    Resume PDF <span className="text-[11px] font-normal normal-case text-text-muted">(Optional · max 2 MB)</span>
                  </label>
                </div>

                {resumeFile ? (
                  <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-accent-subtle border border-accent/40">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText size={16} className="text-accent flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-text-primary truncate">
                          {resumeFile.name}
                        </p>
                        <p className="text-[11px] text-text-muted">
                          {(resumeFile.size / 1024).toFixed(0)} KB · Text extracted in memory only (not stored)
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setResumeFile(null)}
                      className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface transition-colors"
                      aria-label="Remove resume PDF"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-dashed border-border-strong bg-base hover:border-accent hover:bg-accent-subtle/40 cursor-pointer transition-colors">
                    <div className="flex items-center gap-2.5 text-xs text-text-muted">
                      <Upload size={15} className="text-accent flex-shrink-0" />
                      <span>Upload a `.pdf` resume to tailor questions to your projects & skills</span>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-surface border border-border text-xs font-medium text-text-primary flex-shrink-0">
                      Choose PDF
                    </span>
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={handleResumeSelect}
                      className="sr-only"
                    />
                  </label>
                )}

                {errors.resume && (
                  <p className="text-xs mt-1.5 flex items-center gap-1" style={{ color: 'var(--danger-text)' }}>
                    <AlertCircle size={12} /> {errors.resume}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label
                    htmlFor="job-description-input"
                    className="flex items-center gap-2 text-xs font-semibold text-text-primary uppercase tracking-wider"
                  >
                    Job Description <span className="text-[11px] font-normal normal-case text-text-muted">(Optional)</span>
                  </label>
                  <span className="text-[11px] font-mono text-text-muted">
                    {form.jobDescription.length}/5000
                  </span>
                </div>
                <textarea
                  id="job-description-input"
                  rows={3}
                  maxLength={5000}
                  className={`input-base resize-y min-h-[82px] ${errors.jobDescription ? '!border-danger' : ''}`}
                  placeholder="Paste key responsibilities, tech stack, or requirements from the job posting..."
                  value={form.jobDescription}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, jobDescription: e.target.value }));
                    if (errors.jobDescription) setErrors((p) => ({ ...p, jobDescription: '' }));
                  }}
                />
                {errors.jobDescription && (
                  <p className="text-xs mt-1.5 flex items-center gap-1" style={{ color: 'var(--danger-text)' }}>
                    <AlertCircle size={12} /> {errors.jobDescription}
                  </p>
                )}
              </div>
            </div>
          </Card>
        </div>

        {/* Right Preview Card */}
        <div className="lg:col-span-5 lg:sticky lg:top-6">
          <Card className="p-6 space-y-5" elevated>
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                  Session Preview
                </p>
                <h2 className="text-lg font-bold text-text-primary mt-0.5">
                  {form.company.trim() || 'Target Company'}
                </h2>
                <p className="text-sm text-text-muted">
                  {form.jobRole.trim() || 'Select or enter a job role'}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <Badge variant={selectedDifficulty.badgeVariant}>
                  {selectedDifficulty.label}
                </Badge>
                {form.mode === 'adaptive' && (
                  <Badge variant="accent">Adaptive</Badge>
                )}
                {form.includeCoding && (
                  <Badge variant="accent">Coding</Badge>
                )}
                {form.liveVoice && (
                  <Badge variant="accent">Live Voice</Badge>
                )}
                {(resumeFile || form.jobDescription.trim()) && (
                  <Badge variant="success">Personalized</Badge>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-base border border-border">
                <p className="text-[11px] text-text-muted">Questions</p>
                <p className="text-xl font-bold font-mono text-text-primary mt-0.5">
                  {form.questionCount}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-base border border-border">
                <p className="text-[11px] text-text-muted">Est. Duration</p>
                <p className="text-xl font-bold font-mono text-text-primary mt-0.5">
                  {form.questionCount * 3}–{form.questionCount * 5}m
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-text-primary">What&apos;s included</p>
              {[
                form.includeCoding
                  ? 'Monaco Editor (JS, Python, Java) + Judge0 tests'
                  : form.mode === 'adaptive'
                  ? 'Real-time adaptive difficulty (step up ≥ 8, down < 5)'
                  : 'RAG-contextualized company & role prompts',
                form.includeCoding
                  ? 'AI review on correctness, readability & complexity'
                  : 'Voice speech-to-text or typed answers',
                ...(resumeFile || form.jobDescription.trim()
                  ? ['Questions tailored to your resume/JD (data only, PDF not saved)']
                  : []),
                '4-dimension AI evaluation after each answer',
              ].map((item) => (
                <div key={item} className="flex items-center gap-2 text-xs text-text-muted">
                  <CheckCircle2 size={14} className="flex-shrink-0" style={{ color: 'var(--success)' }} />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <div className="p-3.5 rounded-xl border tone-accent flex items-start gap-2.5">
              <Lightbulb size={15} className="flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-text-primary">Preparation Tip</p>
                <p className="text-xs text-text-muted mt-0.5 leading-relaxed">
                  {selectedDifficulty.tip}
                </p>
              </div>
            </div>

            {startError && (
              <div
                role="alert"
                className="p-3.5 rounded-xl border tone-danger space-y-2.5"
              >
                <div className="flex items-start gap-2 text-xs">
                  <AlertCircle size={15} className="flex-shrink-0 mt-0.5" />
                  <span>{startError}</span>
                </div>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  className="w-full"
                  onClick={runStartInterview}
                  disabled={isStarting}
                  leftIcon={<RotateCcw size={13} />}
                >
                  Retry Generation
                </Button>
              </div>
            )}

            <div className="pt-1">
              <Button
                type="submit"
                className="w-full"
                size="lg"
                isLoading={isStarting}
                loadingText={
                  form.mode === 'adaptive'
                    ? 'Generating first question...'
                    : 'Generating questions... (up to 60s)'
                }
                rightIcon={<ChevronRight size={17} />}
              >
                Start Interview
              </Button>
              <p className="text-[11px] text-text-muted text-center mt-2.5">
                AI question generation may take 15–60 seconds on first run.
              </p>
            </div>
          </Card>
        </div>
      </form>
    </div>
  );
};

export default Setup;
