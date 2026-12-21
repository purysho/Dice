export function Logo() {
  return (
    <span className="brand" aria-label="Dice">
      <svg className="brand__mark" viewBox="0 0 40 40" aria-hidden="true">
        <rect x="2" y="2" width="36" height="36" rx="11" fill="#172044" />
        <circle cx="13" cy="13" r="3.6" fill="#fff8e7" />
        <circle cx="27" cy="13" r="3.6" fill="#fff8e7" />
        <circle cx="13" cy="27" r="3.6" fill="#fff8e7" />
        <rect x="22.4" y="22.4" width="9.2" height="9.2" rx="3" fill="#ff5a36" transform="rotate(12 27 27)" />
      </svg>
      <span className="brand__word">
        dice<span className="brand__dot">.</span>
      </span>
    </span>
  );
}
