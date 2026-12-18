const VoiceBrowserWarning = () => {
  const isChrome = /Chrome/.test(navigator.userAgent) && !/Edg/.test(navigator.userAgent);
  const isEdge = /Edg/.test(navigator.userAgent);

  if (isChrome || isEdge) return null;

  return (
    <div className="px-3.5 py-2.5 rounded-xl mb-3 border tone-warning text-xs leading-relaxed">
      <strong>Voice mode works best in Chrome or Edge.</strong> Your browser has limited speech recognition support — use text mode for best results.
    </div>
  );
};

export default VoiceBrowserWarning;
