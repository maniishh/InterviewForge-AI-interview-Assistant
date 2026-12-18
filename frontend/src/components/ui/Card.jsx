const Card = ({
  children,
  className = '',
  elevated = false,
  hover = false,
  ...props
}) => (
  <div
    className={`
      ${elevated ? 'card-elevated' : hover ? 'card-hover' : 'card'}
      ${className}
    `}
    {...props}
  >
    {children}
  </div>
);

export default Card;
