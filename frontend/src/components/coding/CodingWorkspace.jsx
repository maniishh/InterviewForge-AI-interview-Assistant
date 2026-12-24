import Editor from '@monaco-editor/react';
import {
  Play,
  Send,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Code2,
  AlertCircle,
  Terminal,
  Lock,
  Cpu,
} from 'lucide-react';
import useTheme from '../../hooks/useTheme';
import Button from '../ui/Button';
import Badge from '../ui/Badge';

const LANGUAGES = [
  { key: 'javascript', label: 'JavaScript', monaco: 'javascript' },
  { key: 'python', label: 'Python', monaco: 'python' },
  { key: 'java', label: 'Java', monaco: 'java' },
];

const CodingWorkspace = ({
  question,
  draftState,
  submission,
  testRunResult,
  isRunning,
  isSubmitting,
  codeError,
  onDraftChange,
  onRunCode,
  onSubmitCode,
}) => {
  const { resolvedTheme } = useTheme();
  const codingMeta = question?.codingMeta || {};
  const starterCode = codingMeta.starterCode || {};
  const sampleTests = (codingMeta.testCases || []).filter((tc) => !tc.isHidden);

  const activeLanguage = submission?.language || draftState?.language || 'javascript';
  const codeByLanguage = draftState?.codeByLanguage || {};
  const activeCode = submission
    ? submission.code
    : codeByLanguage[activeLanguage] ?? starterCode[activeLanguage] ?? '';

  const langMeta = LANGUAGES.find((l) => l.key === activeLanguage) || LANGUAGES[0];
  const isLocked = Boolean(submission);
  const isBusy = isRunning || isSubmitting;

  const handleLanguageChange = (nextLang) => {
    if (isLocked || nextLang === activeLanguage) return;
    onDraftChange({
      language: nextLang,
      codeByLanguage: {
        ...codeByLanguage,
        [activeLanguage]: activeCode,
      },
    });
  };

  const handleCodeChange = (nextVal) => {
    if (isLocked) return;
    onDraftChange({
      language: activeLanguage,
      codeByLanguage: {
        ...codeByLanguage,
        [activeLanguage]: nextVal ?? '',
      },
    });
  };

  const handleReset = () => {
    if (isLocked) return;
    onDraftChange({
      language: activeLanguage,
      codeByLanguage: {
        ...codeByLanguage,
        [activeLanguage]: starterCode[activeLanguage] ?? '',
      },
    });
  };

  const displayResults = testRunResult?.results || null;

  return (
    <div className="space-y-5">
      {/* Problem Specs (Input / Output / Constraints) */}
      {(codingMeta.inputFormat || codingMeta.outputFormat || codingMeta.constraints) && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {codingMeta.inputFormat && (
            <div className="p-3.5 rounded-xl bg-base border border-border">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted mb-1">
                Input Format
              </p>
              <p className="text-xs text-text-primary whitespace-pre-line font-mono">
                {codingMeta.inputFormat}
              </p>
            </div>
          )}
          {codingMeta.outputFormat && (
            <div className="p-3.5 rounded-xl bg-base border border-border">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted mb-1">
                Output Format
              </p>
              <p className="text-xs text-text-primary whitespace-pre-line font-mono">
                {codingMeta.outputFormat}
              </p>
            </div>
          )}
          {codingMeta.constraints && (
            <div className="p-3.5 rounded-xl bg-base border border-border">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted mb-1">
                Constraints
              </p>
              <p className="text-xs text-text-primary whitespace-pre-line font-mono">
                {codingMeta.constraints}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Editor Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-muted mr-1">
            <Code2 size={14} className="text-accent" />
            Language:
          </span>
          <div className="inline-flex bg-base border border-border rounded-xl p-1 gap-1">
            {LANGUAGES.map((lang) => (
              <button
                key={lang.key}
                type="button"
                disabled={isLocked}
                onClick={() => handleLanguageChange(lang.key)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                  activeLanguage === lang.key
                    ? 'bg-surface text-accent shadow-sm font-semibold'
                    : 'text-text-muted hover:text-text-primary disabled:opacity-50'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
          <Badge variant="default" className="hidden md:inline-flex">
            <Cpu size={11} /> Judge0 Sandbox
          </Badge>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {!isLocked && (
            <>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleReset}
                disabled={isBusy}
                leftIcon={<RotateCcw size={13} />}
              >
                Reset
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                isLoading={isRunning}
                loadingText="Running..."
                disabled={isBusy || !activeCode.trim()}
                onClick={() => onRunCode({ language: activeLanguage, code: activeCode })}
                leftIcon={<Play size={13} />}
              >
                Run Tests
              </Button>
              <Button
                type="button"
                size="sm"
                isLoading={isSubmitting}
                loadingText="Submitting..."
                disabled={isBusy || !activeCode.trim()}
                onClick={() => onSubmitCode({ language: activeLanguage, code: activeCode })}
                leftIcon={<Send size={13} />}
              >
                Submit Code
              </Button>
            </>
          )}
          {isLocked && (
            <Badge variant="success">
              <CheckCircle2 size={12} /> Submitted ({submission.testsPassed}/{submission.testsTotal})
            </Badge>
          )}
        </div>
      </div>

      {/* Monaco Editor */}
      <div className="rounded-xl overflow-hidden border border-border">
        <Editor
          height="380px"
          language={langMeta.monaco}
          value={activeCode}
          theme={resolvedTheme === 'dark' ? 'vs-dark' : 'light'}
          onChange={handleCodeChange}
          options={{
            readOnly: isLocked,
            minimap: { enabled: false },
            fontSize: 13.5,
            tabSize: activeLanguage === 'python' ? 4 : 2,
            scrollBeyondLastLine: false,
            automaticLayout: true,
            padding: { top: 12, bottom: 12 },
          }}
        />
      </div>

      {/* Inline Error + Retry */}
      {codeError && (
        <div
          role="alert"
          className="p-4 rounded-xl border tone-danger flex items-start gap-2.5 text-xs animate-fade-in"
        >
          <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Code execution / evaluation failed</p>
            <p className="opacity-90 mt-0.5">{codeError}</p>
          </div>
        </div>
      )}

      {/* Test Cases / Execution Output */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-xs font-semibold text-text-primary">
            <Terminal size={14} className="text-accent" />
            {displayResults ? 'Judge0 Test Results' : 'Sample Test Cases'}
          </div>
          {testRunResult && (
            <Badge
              variant={
                testRunResult.testsPassed === testRunResult.testsTotal
                  ? 'success'
                  : testRunResult.testsPassed > 0
                  ? 'warning'
                  : 'danger'
              }
            >
              {testRunResult.testsPassed}/{testRunResult.testsTotal} Passed
            </Badge>
          )}
        </div>

        {displayResults ? (
          <div className="space-y-2.5">
            {displayResults.map((res, idx) => (
              <div
                key={idx}
                className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                  res.passed ? 'bg-base border-border' : 'tone-danger'
                }`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 font-semibold text-text-primary">
                    {res.passed ? (
                      <CheckCircle2 size={14} style={{ color: 'var(--success)' }} />
                    ) : (
                      <XCircle size={14} style={{ color: 'var(--danger)' }} />
                    )}
                    <span>
                      Case {idx + 1}
                      {res.isHidden && (
                        <span className="ml-1.5 inline-flex items-center gap-1 text-[11px] text-text-muted font-normal">
                          <Lock size={10} /> Hidden
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-[11px] text-text-muted">
                    <span>{res.status}</span>
                    {res.time != null && <span>· {res.time}s</span>}
                    {res.memory != null && <span>· {Math.round(res.memory / 1024)}MB</span>}
                  </div>
                </div>

                {!res.isHidden && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11px]">
                    <div className="p-2 rounded-lg bg-surface border border-border overflow-x-auto">
                      <span className="block text-text-muted mb-0.5">Input</span>
                      <pre className="whitespace-pre-wrap text-text-primary">{res.stdin}</pre>
                    </div>
                    <div className="p-2 rounded-lg bg-surface border border-border overflow-x-auto">
                      <span className="block text-text-muted mb-0.5">Expected</span>
                      <pre className="whitespace-pre-wrap text-text-primary">{res.expectedOutput}</pre>
                    </div>
                    <div className="p-2 rounded-lg bg-surface border border-border overflow-x-auto">
                      <span className="block text-text-muted mb-0.5">Your Output</span>
                      <pre className="whitespace-pre-wrap text-text-primary">
                        {res.actualOutput || '(empty)'}
                      </pre>
                    </div>
                  </div>
                )}

                {(res.compileOutput || res.stderr) && (
                  <pre className="p-2.5 rounded-lg bg-surface border border-border font-mono text-[11px] whitespace-pre-wrap overflow-x-auto">
                    {res.compileOutput || res.stderr}
                  </pre>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {sampleTests.map((tc, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl bg-base border border-border text-xs space-y-2"
              >
                <p className="font-semibold text-text-primary">Sample Case {idx + 1}</p>
                <div className="font-mono text-[11px] space-y-1.5">
                  <div>
                    <span className="text-text-muted">stdin:</span>
                    <pre className="mt-0.5 p-2 rounded-lg bg-surface border border-border whitespace-pre-wrap text-text-primary">
                      {tc.stdin}
                    </pre>
                  </div>
                  <div>
                    <span className="text-text-muted">expected:</span>
                    <pre className="mt-0.5 p-2 rounded-lg bg-surface border border-border whitespace-pre-wrap text-text-primary">
                      {tc.expectedOutput}
                    </pre>
                  </div>
                </div>
                {tc.explanation && (
                  <p className="text-[11px] text-text-muted">{tc.explanation}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CodingWorkspace;
