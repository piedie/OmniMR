export function Wordmark() {
  return (
    <div className="wordmark" aria-label="OmniMR">
      <span className="wordmark__mark" aria-hidden="true">
        <svg viewBox="0 0 40 40" width="36" height="36">
          <rect width="40" height="40" rx="10" fill="currentColor" />
          <path
            d="M9 28V12l6.5 10.5L22 12v16"
            fill="none"
            stroke="#fff"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M26 12v16h8"
            fill="none"
            stroke="#FFE8A3"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="wordmark__text">OmniMR</span>
    </div>
  );
}
