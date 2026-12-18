const variants = {
  default: 'tone-default',
  accent: 'tone-accent',
  success: 'tone-success',
  warning: 'tone-warning',
  danger: 'tone-danger',
  technical: 'tone-accent',
  behavioral: 'tone-warning',
  'system-design': 'tone-success',
};

const Badge = ({ children, variant = 'default', className = '' }) => (
  <span
    className={`
      inline-flex items-center gap-1 px-2.5 py-0.5
      text-xs font-medium rounded-full border
      ${variants[variant] || variants.default} ${className}
    `}
  >
    {children}
  </span>
);

export default Badge;
