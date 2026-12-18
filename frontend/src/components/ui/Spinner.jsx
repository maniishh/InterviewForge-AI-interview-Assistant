const sizes = {
  sm: 'w-4 h-4 border-2',
  md: 'w-5 h-5 border-2',
  lg: 'w-8 h-8 border-[3px]',
  xl: 'w-11 h-11 border-4',
};

const Spinner = ({ size = 'md', light = false, className = '' }) => (
  <div
    className={`
      ${sizes[size] || sizes.md}
      rounded-full
      ${light ? 'border-white/30 border-t-white' : 'border-border border-t-accent'}
      animate-spin
      ${className}
    `}
    role="status"
    aria-label="Loading"
  />
);

export default Spinner;
