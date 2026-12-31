import { memo } from 'react';

function TeamAvatar({ member }) {
  const { backdrop, avatar, id } = member;
  const gradBgId = `av-bg-${id}`;
  const gradSkinId = `av-sk-${id}`;
  const gradHairId = `av-hr-${id}`;

  return (
    <svg className="team-avatar-svg" viewBox="0 0 240 270" aria-hidden="true">
      <defs>
        <radialGradient id={gradBgId} cx="48%" cy="38%" r="72%">
          <stop offset="0%" stopColor={backdrop[0]} />
          <stop offset="100%" stopColor={backdrop[1]} />
        </radialGradient>
        <linearGradient id={gradSkinId} x1="25%" y1="15%" x2="80%" y2="85%">
          <stop offset="0%" stopColor={avatar.skin} />
          <stop offset="100%" stopColor={avatar.shadow} />
        </linearGradient>
        <linearGradient id={gradHairId} x1="20%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor={avatar.hair} />
          <stop offset="100%" stopColor="#0f0d10" />
        </linearGradient>
      </defs>

      {/* Studio backdrop */}
      <rect x="0" y="0" width="240" height="270" fill={`url(#${gradBgId})`} />
      <ellipse cx="120" cy="112" rx="76" ry="76" fill="rgba(255, 255, 255, 0.22)" />

      {/* Back Hair Layer (long styles) */}
      {(avatar.hairStyle === 'bob-bangs' || avatar.hairStyle === 'long-bun' || avatar.hairStyle === 'long-wave') && (
        <path
          d={
            avatar.hairStyle === 'long-wave'
              ? 'M64 114 C60 66, 86 42, 120 42 C154 42, 180 66, 176 114 L182 214 L58 214 Z'
              : 'M72 110 C70 68, 92 50, 120 50 C148 50, 170 68, 168 110 L176 206 L64 206 Z'
          }
          fill={`url(#${gradHairId})`}
        />
      )}

      {avatar.hairStyle === 'long-bun' && (
        <circle cx="120" cy="46" r="22" fill={`url(#${gradHairId})`} />
      )}

      {/* Shoulders / Sweater Silhouette */}
      <path
        d="M28 270 C34 214, 72 192, 120 192 C168 192, 206 214, 212 270 Z"
        fill={avatar.shirt}
      />
      <path
        d="M28 270 C34 214, 72 192, 120 192 C142 192, 162 198, 176 208 C154 202, 118 206, 94 236 C78 256, 72 270, 72 270 Z"
        fill="rgba(255, 255, 255, 0.12)"
      />
      {/* Crew neckline */}
      <path
        d="M90 196 Q120 220 150 196"
        fill="none"
        stroke="rgba(0, 0, 0, 0.22)"
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* Neck & Chin Shadow */}
      <rect x="98" y="152" width="44" height="54" rx="22" fill={`url(#${gradSkinId})`} />
      <ellipse cx="120" cy="176" rx="22" ry="11" fill="rgba(0, 0, 0, 0.16)" />

      {/* Ears + Optional Hoops */}
      <ellipse cx="83" cy="126" rx="9" ry="14" fill={avatar.skin} />
      <ellipse cx="157" cy="126" rx="9" ry="14" fill={avatar.shadow} />
      {avatar.earrings && (
        <>
          <circle cx="80" cy="144" r="6.5" fill="none" stroke="#f7e6c8" strokeWidth="2.4" />
          <circle cx="160" cy="144" r="6.5" fill="none" stroke="#f7e6c8" strokeWidth="2.4" />
        </>
      )}

      {/* Clay-Style Rounded Head */}
      <rect x="82" y="72" width="76" height="100" rx="38" fill={`url(#${gradSkinId})`} />
      {/* Soft cheek warmth & 3D key highlight */}
      <ellipse cx="104" cy="108" rx="18" ry="22" fill="rgba(255, 255, 255, 0.12)" />
      <ellipse cx="96" cy="134" rx="10" ry="6" fill="rgba(174, 181, 191, 0.18)" />
      <ellipse cx="144" cy="134" rx="10" ry="6" fill="rgba(174, 181, 191, 0.15)" />

      {/* Minimal Expressive Eyes & Nose */}
      <ellipse cx="107" cy="121" rx="3.4" ry="5.2" fill="#181518" />
      <ellipse cx="133" cy="121" rx="3.4" ry="5.2" fill="#181518" />
      <circle cx="108.4" cy="119" r="1.2" fill="#ffffff" />
      <circle cx="134.4" cy="119" r="1.2" fill="#ffffff" />
      <path d="M120 124 L120 135 Q120 138 124 137" fill="none" stroke="rgba(90, 46, 28, 0.34)" strokeWidth="2.6" strokeLinecap="round" />

      {/* Optional Minimal Glasses */}
      {avatar.glasses && (
        <g stroke="#1b181c" strokeWidth="2.3" fill="rgba(255,255,255,0.08)">
          <circle cx="107" cy="121" r="11" />
          <circle cx="133" cy="121" r="11" />
          <line x1="118" y1="121" x2="122" y2="121" />
        </g>
      )}

      {/* Front Hair Styles */}
      {avatar.hairStyle === 'sweep' && (
        <path
          d="M78 106 C76 66, 102 52, 134 54 C156 56, 174 68, 174 86 C158 92, 136 86, 114 90 C96 93, 84 102, 78 112 Z"
          fill={`url(#${gradHairId})`}
        />
      )}
      {avatar.hairStyle === 'curls' && (
        <g fill={`url(#${gradHairId})`}>
          <circle cx="96" cy="74" r="18" />
          <circle cx="120" cy="66" r="21" />
          <circle cx="146" cy="76" r="18" />
          <circle cx="84" cy="92" r="13" />
          <circle cx="154" cy="94" r="13" />
        </g>
      )}
      {avatar.hairStyle === 'parted' && (
        <path
          d="M80 108 C78 68, 102 54, 122 54 C144 54, 162 70, 160 106 C148 86, 134 80, 120 88 C108 80, 92 86, 80 108 Z"
          fill={`url(#${gradHairId})`}
        />
      )}
      {avatar.hairStyle === 'short' && (
        <path
          d="M81 102 C80 68, 100 54, 120 54 C140 54, 160 68, 159 102 C148 88, 134 84, 120 84 C106 84, 92 88, 81 102 Z"
          fill={`url(#${gradHairId})`}
        />
      )}
      {(avatar.hairStyle === 'bob-bangs' || avatar.hairStyle === 'long-bun') && (
        <path
          d="M80 102 C80 68, 98 54, 120 54 C142 54, 160 68, 160 102 C146 92, 134 90, 124 94 L120 82 L116 94 C104 90, 92 92, 80 102 Z"
          fill={`url(#${gradHairId})`}
        />
      )}
      {avatar.hairStyle === 'long-wave' && (
        <path
          d="M76 112 C74 68, 98 48, 120 48 C144 48, 166 68, 164 112 C152 88, 136 82, 122 92 C110 82, 92 88, 76 112 Z"
          fill={`url(#${gradHairId})`}
        />
      )}
    </svg>
  );
}

export default memo(TeamAvatar);
