/** Rotating 3D broadcast medallion — pure CSS 3D, no assets. */
export default function Logo3D({ size = 40, slow = false }: { size?: number; slow?: boolean }) {
  return (
    <div className="logo3d-scene" style={{ width: size, height: size }}>
      <div className={`logo3d-coin ${slow ? 'logo3d-slow' : ''}`} style={{ width: size, height: size }}>
        {/* front face */}
        <div className="logo3d-face logo3d-front" style={{ borderRadius: '50%', transform: `translateZ(${Math.max(3, size * 0.09)}px)` }}>
          <svg viewBox="0 0 40 40" width={size * 0.62} height={size * 0.62} fill="none">
            <circle cx="20" cy="20" r="17" stroke="#1a1205" strokeWidth="2.4" opacity="0.55" />
            <circle cx="20" cy="20" r="3.4" fill="#1a1205" />
            <path d="M20 5v4.5M20 30.5V35M5 20h4.5M30.5 20H35" stroke="#1a1205" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M13.8 26.2a9 9 0 0 1 0-12.4M26.2 13.8a9 9 0 0 1 0 12.4" stroke="#1a1205" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
          </svg>
        </div>
        {/* back face */}
        <div className="logo3d-face logo3d-back" style={{ borderRadius: '50%', transform: `rotateY(180deg) translateZ(${Math.max(3, size * 0.09)}px)` }}>
          <svg viewBox="0 0 40 40" width={size * 0.62} height={size * 0.62} fill="none">
            <circle cx="20" cy="20" r="16" stroke="#ffcf5c" strokeWidth="2.2" opacity="0.9" />
            <path d="M20 7l8 13H12l8-7z" fill="#ffcf5c" opacity="0.95" />
            <circle cx="20" cy="26" r="2.6" fill="#ffcf5c" />
          </svg>
        </div>
        {/* coin edge bands to sell depth */}
        <div
          className="logo3d-edge"
          style={{ borderRadius: '50%', inset: 0, border: `${Math.max(3, size * 0.09)}px solid #b45309`, transform: 'rotateY(90deg)' }}
        />
        <div
          className="logo3d-edge"
          style={{ borderRadius: '50%', inset: 0, border: `${Math.max(3, size * 0.09)}px solid #d97706`, transform: 'rotateX(90deg)' }}
        />
      </div>
    </div>
  );
}
