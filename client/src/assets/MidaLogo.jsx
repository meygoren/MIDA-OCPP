// Placeholder wordmark — the real logo file (blue/lime swirl mark + "MiDA" wordmark) couldn't be
// saved into this environment as a raster asset. Replace this component's contents with an
// <img src="/mida-logo.png" ... /> once the real file is added to client/src/assets/.
export default function MidaLogo({ className = '' }) {
  return (
    <svg viewBox="0 0 200 40" className={className} role="img" aria-label="Mida Power">
      <circle cx="18" cy="20" r="14" fill="#1B75BB" />
      <circle cx="18" cy="20" r="14" fill="none" stroke="#A4CE3E" strokeWidth="2" strokeDasharray="18 70" />
      <text x="40" y="28" fontSize="22" fontWeight="700" fill="#f1f5f9" fontFamily="Inter, sans-serif">
        Mida <tspan fill="#A4CE3E">Power</tspan>
      </text>
    </svg>
  );
}
