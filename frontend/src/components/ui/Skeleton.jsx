const Skeleton = ({ className = '', style = {} }) => (
  <div
    className={`skeleton rounded-xl ${className}`}
    style={style}
    aria-hidden="true"
  />
);

export default Skeleton;
