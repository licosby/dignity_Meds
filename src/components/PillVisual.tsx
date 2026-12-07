import { ScheduledMedication } from '../engine/types';

interface PillVisualProps {
  visual: ScheduledMedication['pillVisual'];
  name: string;
  compact?: boolean;
}

export function PillVisual({ visual, name, compact = false }: PillVisualProps) {
  return (
    <div
      className={`${
        compact ? 'w-12 h-12 rounded-xl' : 'w-20 h-20 rounded-2xl'
      } bg-[#F0F4F8] border border-[#D8E2EC] flex items-center justify-center shrink-0`}
      aria-label={`${name} tablet appearance: ${visual.shape}, imprint ${visual.imprint}`}
    >
      <svg
        width={compact ? '42' : '58'}
        height={compact ? '42' : '58'}
        viewBox="0 0 58 58"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-hidden="true"
      >
        {visual.shape === 'oval' && (
          <>
            <ellipse
              cx="29"
              cy="29"
              rx="22"
              ry="14"
              fill={visual.colorHex}
              stroke="#94A3B8"
              strokeWidth="1.5"
            />
            <line
              x1="29"
              y1="16"
              x2="29"
              y2="42"
              stroke="#64748B"
              strokeWidth="1"
              strokeOpacity="0.55"
            />
          </>
        )}
        {visual.shape === 'round' && (
          <>
            <circle
              cx="29"
              cy="29"
              r="18"
              fill={visual.colorHex}
              stroke="#94A3B8"
              strokeWidth="1.5"
            />
            <line
              x1="14"
              y1="29"
              x2="44"
              y2="29"
              stroke="#64748B"
              strokeWidth="1"
              strokeOpacity="0.55"
            />
          </>
        )}
        {visual.shape === 'capsule' && (
          <>
            <rect
              x="8"
              y="18"
              width="42"
              height="22"
              rx="11"
              fill={visual.colorHex}
              stroke="#94A3B8"
              strokeWidth="1.5"
            />
            <path
              d="M29 18H39C45.0751 18 50 22.9249 50 29C50 35.0751 45.0751 40 39 40H29V18Z"
              fill="#DBEAFE"
              stroke="#94A3B8"
              strokeWidth="1.5"
            />
          </>
        )}
        <text
          x="29"
          y="32"
          textAnchor="middle"
          fontSize="9"
          fontWeight="600"
          fill="#334155"
          fontFamily="IBM Plex Mono, monospace"
        >
          {visual.imprint}
        </text>
      </svg>
    </div>
  );
}

interface CarouselRingVisualProps {
  highlightedSlots: number[];
  filledCount: number;
}

export function CarouselRingVisual({
  highlightedSlots,
  filledCount,
}: CarouselRingVisualProps) {
  const totalSlots = 28;
  const cx = 110;
  const cy = 110;
  const radius = 84;

  return (
    <div className="flex flex-col items-center">
      <svg
        width="220"
        height="220"
        viewBox="0 0 220 220"
        className="max-w-full h-auto"
        role="img"
        aria-label={`28-slot rotary medication carousel showing ${highlightedSlots.length} target wells`}
      >
        <circle
          cx={cx}
          cy={cy}
          r={102}
          fill="#F0F4F8"
          stroke="#CBD5E1"
          strokeWidth="1.5"
        />
        <circle
          cx={cx}
          cy={cy}
          r={56}
          fill="#FFFFFF"
          stroke="#D8E2EC"
          strokeWidth="1.5"
        />
        {Array.from({ length: totalSlots }, (_, idx) => {
          const slotNum = idx + 1;
          const angle = (idx / totalSlots) * Math.PI * 2 - Math.PI / 2;
          const x = cx + Math.cos(angle) * radius;
          const y = cy + Math.sin(angle) * radius;
          const isTarget = highlightedSlots.includes(slotNum);
          const targetIdx = highlightedSlots.indexOf(slotNum);
          const isFilled = isTarget && targetIdx < filledCount;

          let fill = '#E2E8F0';
          let stroke = '#CBD5E1';
          if (isFilled) {
            fill = '#0E8345';
            stroke = '#065F46';
          } else if (isTarget) {
            fill = '#FEF3C7';
            stroke = '#D97706';
          }

          return (
            <g key={slotNum}>
              <circle
                cx={x}
                cy={y}
                r={7.5}
                fill={fill}
                stroke={stroke}
                strokeWidth="1.5"
              />
            </g>
          );
        })}
        <text
          x={cx}
          y={cy - 6}
          textAnchor="middle"
          fontSize="13"
          fontWeight="700"
          fill="#0A2540"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          28-Dose
        </text>
        <text
          x={cx}
          y={cy + 14}
          textAnchor="middle"
          fontSize="12"
          fill="#475569"
          fontFamily="IBM Plex Mono, monospace"
        >
          Wells {highlightedSlots[0]}–{highlightedSlots[highlightedSlots.length - 1]}
        </text>
      </svg>
    </div>
  );
}
