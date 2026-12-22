import { useEffect, useState } from 'react';
import type { ArenaMood, RivalId } from '../types/game';

interface AnimatedRivalProps {
  rivalId: RivalId;
  mood: ArenaMood | 'panic' | 'talk' | 'listen' | 'ko';
  speaking?: boolean;
  fever?: boolean;
  size?: number;
  className?: string;
}

const SKINS: Record<
  RivalId,
  {
    skin: string;
    hair: string;
    jacket: string;
    shirt: string;
    tie: string;
    pants: string;
    accent: string;
    hasGlasses?: boolean;
    hasBeard?: boolean;
    hasTopHat?: boolean;
    hasBun?: boolean;
  }
> = {
  barnaby: {
    skin: '#FCD5B5',
    hair: '#5C3A21',
    jacket: '#1E3A8A',
    shirt: '#FFFFFF',
    tie: '#F43F5E',
    pants: '#0F172A',
    accent: '#F59E0B',
    hasBeard: true,
  },
  clara: {
    skin: '#FDE2C8',
    hair: '#6B3E26',
    jacket: '#0D9488',
    shirt: '#FFFFFF',
    tie: '#FBBF24',
    pants: '#1E293B',
    accent: '#F59E0B',
    hasGlasses: true,
    hasBun: true,
  },
  toby: {
    skin: '#FBD3B0',
    hair: '#3B2314',
    jacket: '#F59E0B',
    shirt: '#FFFFFF',
    tie: '#2563EB',
    pants: '#1E293B',
    accent: '#F43F5E',
    hasTopHat: true,
  },
};

export function AnimatedRival({
  rivalId,
  mood,
  speaking = false,
  fever = false,
  size = 156,
  className = '',
}: AnimatedRivalProps) {
  const skin = SKINS[rivalId];
  const [blink, setBlink] = useState(false);
  const [talkOpen, setTalkOpen] = useState(false);

  // Natural eye blinking
  useEffect(() => {
    const loop = () => {
      const delay = 2200 + Math.random() * 2400;
      return window.setTimeout(() => {
        setBlink(true);
        window.setTimeout(() => setBlink(false), 130);
        timerId = loop();
      }, delay);
    };
    let timerId = loop();
    return () => window.clearTimeout(timerId);
  }, []);

  // Lip-sync mouth toggle when speaking or taunting
  useEffect(() => {
    if (!speaking && mood !== 'talk' && mood !== 'taunt') {
      setTalkOpen(false);
      return;
    }
    const id = window.setInterval(() => {
      setTalkOpen((v) => !v);
    }, 130);
    return () => window.clearInterval(id);
  }, [speaking, mood]);

  const isHit =
    mood === 'dunk' ||
    mood === 'slap' ||
    mood === 'pie' ||
    mood === 'slime' ||
    mood === 'spring' ||
    mood === 'ko';
  const isTaunt = mood === 'taunt';
  const isPanic = mood === 'panic' || fever;

  // Dynamic body & limb rotations
  const leftArmTransform = isHit
    ? 'rotate(-128 48 82)'
    : isTaunt
      ? 'rotate(-55 48 82)'
      : isPanic
        ? 'rotate(-110 48 82)'
        : mood === 'listen'
          ? 'rotate(-18 48 82)'
          : 'rotate(12 48 82)';

  const rightArmTransform = isHit
    ? 'rotate(128 112 82)'
    : isTaunt
      ? 'rotate(-112 112 82)'
      : isPanic
        ? 'rotate(110 112 82)'
        : mood === 'listen'
          ? 'rotate(24 112 82)'
          : 'rotate(-14 112 82)';

  const headTilt = isHit
    ? mood === 'slap'
      ? 'rotate(-20 80 68)'
      : 'rotate(10 80 68)'
    : isTaunt
      ? 'rotate(-7 80 68)'
      : mood === 'listen'
        ? 'rotate(6 80 68)'
        : 'rotate(0 80 68)';

  const leftLegTransform = isHit ? 'rotate(22 68 126)' : isTaunt ? 'rotate(-8 68 126)' : 'rotate(0 68 126)';
  const rightLegTransform = isHit ? 'rotate(-24 92 126)' : isTaunt ? 'rotate(12 92 126)' : 'rotate(0 92 126)';

  // Eyebrows
  const leftBrowY = isHit || isPanic ? 41 : isTaunt ? 40 : 43;
  const rightBrowY = isHit || isPanic ? 41 : isTaunt ? 46 : 43;

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: size, height: size * 1.12 }}
    >
      <svg
        viewBox="0 0 160 180"
        className="h-full w-full overflow-visible drop-shadow-[0_6px_12px_rgba(15,23,42,0.28)]"
      >
        {/* Fever Panic Aura */}
        {(isPanic || isHit) && (
          <g opacity={isHit ? 0.9 : 0.75}>
            <circle
              cx="80"
              cy="86"
              r="62"
              fill={isHit ? '#F43F5E' : '#FACC15'}
              opacity="0.18"
            />
          </g>
        )}

        {/* Legs */}
        <g>
          <g style={{ transform: leftLegTransform, transition: 'transform 160ms ease-out' }}>
            <rect x="61" y="124" width="15" height="34" rx="7" fill={skin.pants} stroke="#0F172A" strokeWidth="3.2" />
            <ellipse cx="66" cy="158" rx="12" ry="6.5" fill="#1F2937" stroke="#0F172A" strokeWidth="3" />
          </g>
          <g style={{ transform: rightLegTransform, transition: 'transform 160ms ease-out' }}>
            <rect x="84" y="124" width="15" height="34" rx="7" fill={skin.pants} stroke="#0F172A" strokeWidth="3.2" />
            <ellipse cx="94" cy="158" rx="12" ry="6.5" fill="#1F2937" stroke="#0F172A" strokeWidth="3" />
          </g>
        </g>

        {/* Left Arm */}
        <g style={{ transform: leftArmTransform, transition: 'transform 180ms cubic-bezier(0.22,1,0.36,1)' }}>
          <rect x="33" y="78" width="17" height="40" rx="8.5" fill={skin.jacket} stroke="#0F172A" strokeWidth="3.2" />
          <circle cx="41" cy="118" r="8.5" fill={skin.skin} stroke="#0F172A" strokeWidth="3" />
        </g>

        {/* Right Arm (pointing teasing finger when taunting!) */}
        <g style={{ transform: rightArmTransform, transition: 'transform 180ms cubic-bezier(0.22,1,0.36,1)' }}>
          <rect x="110" y="78" width="17" height="40" rx="8.5" fill={skin.jacket} stroke="#0F172A" strokeWidth="3.2" />
          <circle cx="119" cy="118" r="8.5" fill={skin.skin} stroke="#0F172A" strokeWidth="3" />
          {isTaunt && (
            <rect x="116" y="122" width="6" height="14" rx="3" fill={skin.skin} stroke="#0F172A" strokeWidth="2.5" />
          )}
        </g>

        {/* Torso / Outfit */}
        <g>
          <rect x="49" y="76" width="62" height="54" rx="18" fill={skin.jacket} stroke="#0F172A" strokeWidth="3.5" />
          {/* Inner Shirt V */}
          <path d="M68 78 L80 112 L92 78 Z" fill={skin.shirt} stroke="#0F172A" strokeWidth="2.6" strokeLinejoin="round" />
          {/* Bow Tie or Tie */}
          <g transform="translate(80, 82)">
            <polygon points="-13,-5 0,0 -13,5" fill={skin.tie} stroke="#0F172A" strokeWidth="2.2" strokeLinejoin="round" />
            <polygon points="13,-5 0,0 13,5" fill={skin.tie} stroke="#0F172A" strokeWidth="2.2" strokeLinejoin="round" />
            <circle cx="0" cy="0" r="3.8" fill={skin.accent} stroke="#0F172A" strokeWidth="2" />
          </g>
          {/* Jacket badge / pocket square */}
          <circle cx="96" cy="98" r="4.5" fill={skin.accent} stroke="#0F172A" strokeWidth="2" />
        </g>

        {/* Head Group */}
        <g style={{ transform: headTilt, transition: 'transform 160ms cubic-bezier(0.22,1,0.36,1)' }}>
          {/* Hair back bun for Clara */}
          {skin.hasBun && (
            <circle cx="106" cy="24" r="14" fill={skin.hair} stroke="#0F172A" strokeWidth="3.2" />
          )}

          {/* Ears */}
          <circle cx="48" cy="52" r="7" fill={skin.skin} stroke="#0F172A" strokeWidth="3" />
          <circle cx="112" cy="52" r="7" fill={skin.skin} stroke="#0F172A" strokeWidth="3" />

          {/* Face Base */}
          <rect x="50" y="20" width="60" height="58" rx="26" fill={skin.skin} stroke="#0F172A" strokeWidth="3.5" />

          {/* Rosy cheeks */}
          <ellipse cx="62" cy="58" rx="5.5" ry="3.2" fill="#FB7185" opacity={isHit ? '0.65' : '0.32'} />
          <ellipse cx="98" cy="58" rx="5.5" ry="3.2" fill="#FB7185" opacity={isHit ? '0.65' : '0.32'} />

          {/* Beard for Barnaby */}
          {skin.hasBeard && (
            <path
              d="M52 58 Q56 79 80 79 Q104 79 108 58 Q99 68 80 68 Q61 68 52 58 Z"
              fill={skin.hair}
              stroke="#0F172A"
              strokeWidth="2.5"
              opacity="0.88"
            />
          )}

          {/* Hair Top */}
          <path
            d="M49 38 Q48 16 80 14 Q112 16 111 38 Q101 25 84 26 Q66 24 49 38 Z"
            fill={skin.hair}
            stroke="#0F172A"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />

          {/* Top Hat for Toby (lifts off slightly when hit!) */}
          {skin.hasTopHat && (
            <g
              style={{
                transform: isHit ? 'translateY(-18px) rotate(-22deg)' : 'translateY(0px) rotate(-8deg)',
                transformOrigin: '80px 18px',
                transition: 'transform 260ms cubic-bezier(0.22,1,0.36,1)',
              }}
            >
              <rect x="61" y="-12" width="38" height="28" rx="4" fill="#1E3A8A" stroke="#0F172A" strokeWidth="3" />
              <rect x="61" y="7" width="38" height="7" fill="#F43F5E" />
              <ellipse cx="80" cy="17" rx="30" ry="6.5" fill="#1D4ED8" stroke="#0F172A" strokeWidth="3" />
            </g>
          )}

          {/* Eyebrows */}
          <path
            d={`M61 ${leftBrowY} Q68 ${leftBrowY - (isTaunt ? 4 : 3)} 75 ${leftBrowY}`}
            stroke="#0F172A"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={`M85 ${rightBrowY} Q92 ${rightBrowY - (isTaunt ? -2 : 3)} 99 ${rightBrowY}`}
            stroke="#0F172A"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />

          {/* Eyes */}
          {isHit ? (
            // Dizzy spiral / X eyes!
            <g stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round">
              <line x1="63" y1="47" x2="73" y2="55" />
              <line x1="73" y1="47" x2="63" y2="55" />
              <line x1="87" y1="47" x2="97" y2="55" />
              <line x1="97" y1="47" x2="87" y2="55" />
            </g>
          ) : blink ? (
            <g stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round">
              <line x1="62" y1="51" x2="74" y2="51" />
              <line x1="86" y1="51" x2="98" y2="51" />
            </g>
          ) : (
            <g>
              <ellipse cx="68" cy="51" rx="6.5" ry={isPanic ? '7.5' : '6.2'} fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.8" />
              <ellipse cx="92" cy="51" rx="6.5" ry={isPanic ? '7.5' : '6.2'} fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.8" />
              <circle cx={isTaunt ? '70' : '68'} cy="51.5" r={isPanic ? '2.4' : '3.2'} fill="#0F172A" />
              <circle cx={isTaunt ? '94' : '92'} cy="51.5" r={isPanic ? '2.4' : '3.2'} fill="#0F172A" />
              <circle cx="69.5" cy="49.5" r="1.2" fill="#FFFFFF" />
              <circle cx="93.5" cy="49.5" r="1.2" fill="#FFFFFF" />
            </g>
          )}

          {/* Glasses for Clara */}
          {skin.hasGlasses && (
            <g fill="none" stroke="#F59E0B" strokeWidth="3.2">
              <circle cx="68" cy="51" r="10.5" />
              <circle cx="92" cy="51" r="10.5" />
              <line x1="78.5" y1="51" x2="81.5" y2="51" />
            </g>
          )}

          {/* Mouth (Expressive + Lip-Sync!) */}
          {isHit ? (
            <ellipse cx="80" cy="67" rx="8.5" ry="9" fill="#881337" stroke="#0F172A" strokeWidth="2.8" />
          ) : isTaunt ? (
            <g>
              <path
                d={talkOpen ? 'M68 62 Q80 78 92 62 Z' : 'M68 63 Q81 74 93 62'}
                fill={talkOpen ? '#991B1B' : '#FFFFFF'}
                stroke="#0F172A"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              {!talkOpen && (
                <path d="M84 65 Q87 72 90 66" fill="#FB7185" stroke="#0F172A" strokeWidth="1.8" />
              )}
            </g>
          ) : talkOpen ? (
            <ellipse cx="80" cy="65" rx="7" ry="6" fill="#991B1B" stroke="#0F172A" strokeWidth="2.5" />
          ) : isPanic ? (
            <path d="M68 67 Q74 62 80 67 Q86 62 92 67" fill="none" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
          ) : (
            <path d="M68 64 Q80 73 92 63" fill="none" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
          )}

          {/* Panic sweat drops */}
          {(isPanic || mood === 'dunk') && (
            <g>
              <path d="M114 34 Q120 42 114 47 Q108 42 114 34 Z" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.8" />
              <path d="M44 38 Q48 44 44 48 Q40 44 44 38 Z" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.5" />
            </g>
          )}
        </g>

        {/* Slime Dump Overlay */}
        {mood === 'slime' && (
          <g className="anim-slime">
            <path
              d="M36 10 H124 V52 Q118 82 106 66 Q94 52 88 86 Q80 106 70 82 Q60 54 50 78 Q42 94 36 62 Z"
              fill="#22C55E"
              stroke="#14532D"
              strokeWidth="3"
              opacity="0.94"
            />
            {/* Rubber duck on top */}
            <g transform="translate(66, -2)">
              <ellipse cx="14" cy="18" rx="11" ry="7" fill="#FACC15" stroke="#854D0E" strokeWidth="2" />
              <circle cx="19" cy="11" r="5.5" fill="#FACC15" stroke="#854D0E" strokeWidth="2" />
              <polygon points="24,10 30,12 24,14" fill="#F97316" />
              <circle cx="20.5" cy="10" r="1.2" fill="#0F172A" />
            </g>
          </g>
        )}

        {/* Dizzy orbiting stars on hit */}
        {isHit && (
          <g transform="translate(80, 6)">
            <path d="M-28 4 L-25 10 L-19 11 L-23 15 L-22 21 L-28 18 L-34 21 L-33 15 L-37 11 L-31 10 Z" fill="#FACC15" stroke="#78350F" strokeWidth="1.8" />
            <path d="M0 -8 L3 -2 L9 -1 L5 3 L6 9 L0 6 L-6 9 L-5 3 L-9 -1 L-3 -2 Z" fill="#FEF08A" stroke="#78350F" strokeWidth="1.8" />
            <path d="M28 4 L31 10 L37 11 L33 15 L34 21 L28 18 L22 21 L23 15 L19 11 L25 10 Z" fill="#FACC15" stroke="#78350F" strokeWidth="1.8" />
          </g>
        )}

        {/* Foam hand slap impact */}
        {mood === 'slap' && (
          <g className="anim-foam-hand" transform="translate(68, 22)">
            <path
              d="M22 29 L10 21 C6 18 9 11 14 13 L26 20 L20 8 C17 3 24 0 27 5 L34 17 L33 5 C32 0 40 0 40 5 L42 18 L47 8 C49 3 56 6 53 11 L48 24 L59 23 C65 22 65 31 59 32 L48 34 L47 46 C46 51 41 53 36 53 L26 53 C19 53 16 46 17 39 Z"
              fill="#F43F5E"
              stroke="#881337"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* Cream pie splat */}
        {mood === 'pie' && (
          <g className="anim-pie">
            <circle cx="80" cy="52" r="30" fill="#FFFFFF" stroke="#D97706" strokeWidth="3.5" />
            <circle cx="60" cy="36" r="12" fill="#FFFBEB" />
            <circle cx="100" cy="38" r="11" fill="#FFFBEB" />
            <circle cx="64" cy="70" r="11" fill="#FFFBEB" />
            <circle cx="96" cy="70" r="12" fill="#FFFBEB" />
            <circle cx="80" cy="52" r="7" fill="#EF4444" stroke="#7F1D1D" strokeWidth="2" />
          </g>
        )}
      </svg>
    </div>
  );
}
