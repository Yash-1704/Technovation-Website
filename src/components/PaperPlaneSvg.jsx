import { useId } from 'react';

export default function PaperPlaneSvg({ className = '', id, accent = 'copper', ...props }) {
  const uid = useId().replace(/:/g, '');
  const isBlue = accent === 'blue';

  return (
    <svg
      className={className}
      id={id}
      viewBox="0 0 120 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id={`${uid}-upper`} x1="6" y1="22" x2="114" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f2ece0" />
          <stop offset="58%" stopColor="#ddd4c4" />
          <stop offset="100%" stopColor="#c4b8a6" />
        </linearGradient>

        <linearGradient id={`${uid}-valley`} x1="6" y1="22" x2="82" y2="39" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5d544b" />
          <stop offset="100%" stopColor="#7b7063" />
        </linearGradient>

        <linearGradient id={`${uid}-keel`} x1="12" y1="26" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#b9ae9d" />
          <stop offset="100%" stopColor="#85796b" />
        </linearGradient>

        <linearGradient id={`${uid}-front`} x1="6" y1="22" x2="104" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="50%" stopColor="#f9f3e8" />
          <stop offset="100%" stopColor="#e5dccb" />
        </linearGradient>

        <linearGradient id={`${uid}-copper`} x1="12" y1="23" x2="73" y2="39" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isBlue ? '#93c5fd' : '#ff9a45'} stopOpacity="0.92" />
          <stop offset="60%" stopColor={isBlue ? '#3b82f6' : '#e8602e'} stopOpacity="0.88" />
          <stop offset="100%" stopColor={isBlue ? '#1d4ed8' : '#b84218'} stopOpacity="0.35" />
        </linearGradient>
      </defs>

      {/* Far upper swept wing */}
      <polygon
        points="6,22 114,10 82,30"
        fill={`url(#${uid}-upper)`}
        stroke="rgba(255, 250, 242, 0.35)"
        strokeWidth="0.6"
        strokeLinejoin="round"
      />

      {/* Deep central valley fold */}
      <polygon
        points="6,22 82,30 74,39"
        fill={`url(#${uid}-valley)`}
        stroke="rgba(18, 14, 12, 0.3)"
        strokeWidth="0.5"
        strokeLinejoin="round"
      />

      {/* Lower central keel fin */}
      <polygon
        points="6,22 74,39 60,64"
        fill={`url(#${uid}-keel)`}
        stroke="rgba(18, 14, 12, 0.32)"
        strokeWidth="0.55"
        strokeLinejoin="round"
      />

      {/* Primary luminous foreground wing */}
      <polygon
        points="6,22 74,39 104,50"
        fill={`url(#${uid}-front)`}
        stroke="rgba(255, 255, 255, 0.52)"
        strokeWidth="0.65"
        strokeLinejoin="round"
      />

      {/* Crisp leading-edge specular highlight */}
      <polyline
        points="114,10 6,22 60,64"
        stroke="rgba(255, 255, 255, 0.65)"
        strokeWidth="0.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Subtle copper accent crease along main fuselage fold */}
      <line
        x1="12"
        y1="23.5"
        x2="72"
        y2="38.2"
        stroke={`url(#${uid}-copper)`}
        strokeWidth="1.15"
        strokeLinecap="round"
      />
    </svg>
  );
}
