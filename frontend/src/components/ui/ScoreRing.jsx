import { useEffect, useRef } from 'react';
import useTheme from '../../hooks/useTheme';

const getScoreColor = (score, isDark) => {
  if (score >= 8) return isDark ? '#00D9A3' : '#10B981';
  if (score >= 6) return isDark ? '#6C63FF' : '#635BFF';
  if (score >= 4) return isDark ? '#FFB547' : '#F59E0B';
  return isDark ? '#FF5757' : '#EF4444';
};

const getScoreLabel = (score) => {
  if (score >= 9) return 'Outstanding';
  if (score >= 7) return 'Strong';
  if (score >= 5) return 'Developing';
  if (score >= 3) return 'Needs Work';
  return 'Beginning';
};

const ScoreRing = ({
  score = 0,
  size = 120,
  label,
  showLabel = true,
  strokeWidth = 8,
  animate = true,
  className = '',
}) => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const circleRef = useRef(null);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const safeScore = Math.max(0, Math.min(10, Number(score) || 0));
  const color = getScoreColor(safeScore, isDark);
  const offset = circumference - (safeScore / 10) * circumference;

  useEffect(() => {
    if (!animate || !circleRef.current) return;

    circleRef.current.style.strokeDashoffset = circumference;

    const timer = setTimeout(() => {
      if (circleRef.current) {
        circleRef.current.style.transition =
          'stroke-dashoffset 1s cubic-bezier(0.22, 1, 0.36, 1)';
        circleRef.current.style.strokeDashoffset = offset;
      }
    }, 60);

    return () => clearTimeout(timer);
  }, [safeScore, circumference, offset, animate]);

  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--track-bg)"
            strokeWidth={strokeWidth}
          />

          <circle
            ref={circleRef}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={animate ? circumference : offset}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="font-mono font-bold leading-none text-text-primary"
            style={{ fontSize: Math.max(13, size * 0.23) }}
          >
            {safeScore.toFixed(1)}
          </span>

          <span
            className="text-text-subtle font-mono leading-none mt-0.5"
            style={{ fontSize: Math.max(9, size * 0.1) }}
          >
            /10
          </span>
        </div>
      </div>

      {showLabel && label && (
        <div className="text-center">
          <p className="text-xs font-semibold text-text-muted">
            {label}
          </p>

          {safeScore > 0 && (
            <p className="text-[11px] font-medium mt-0.5" style={{ color }}>
              {getScoreLabel(safeScore)}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default ScoreRing;
