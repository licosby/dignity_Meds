import { ShieldAlert, ShieldCheck, ShieldHalf } from 'lucide-react';
import { SkipRiskLevel } from '../engine/types';
import { MedicationTypeAvatar } from './MedicationTypeAvatar';

interface SkipRiskDialGraphicProps {
  level: SkipRiskLevel;
  medicationName: string;
  dose: string;
  drugType?: 'RX' | 'OTC';
  explanation: string;
  safeWindowEndLabel?: string;
  compact?: boolean;
}

export function SkipRiskDialGraphic({
  level,
  medicationName,
  dose,
  drugType,
  explanation,
  safeWindowEndLabel,
  compact = false,
}: SkipRiskDialGraphicProps) {
  const needleAngle = level === 'LOW' ? -58 : level === 'MODERATE' ? 0 : 58;

  const meta =
    level === 'CRITICAL'
      ? {
          title: 'Critical — Take on Schedule',
          shortLabel: 'CRITICAL',
          textColor: 'text-[#991B1B]',
          badgeBg: 'bg-[#FEE2E2]/70 border-[#FCA5A5]',
          needleColor: '#DC2626',
          Icon: ShieldAlert,
        }
      : level === 'MODERATE'
        ? {
            title: 'Moderate — Keep Consistent',
            shortLabel: 'MODERATE',
            textColor: 'text-[#92400E]',
            badgeBg: 'bg-[#FEF3C7]/80 border-[#FCD34D]',
            needleColor: '#D97706',
            Icon: ShieldHalf,
          }
        : {
            title: 'Low — Safe to Resume Tomorrow',
            shortLabel: 'LOW',
            textColor: 'text-[#0E8345]',
            badgeBg: 'bg-[#E8F5E9] border-[#A7F3D0]',
            needleColor: '#0E8345',
            Icon: ShieldCheck,
          };

  const Icon = meta.Icon;

  const gaugeSvg = (
    <svg
      width={compact ? '118' : '240'}
      height={compact ? '68' : '136'}
      viewBox="0 0 240 140"
      className="max-w-full h-auto shrink-0"
      aria-hidden="true"
    >
      <path
        d="M 28 112 A 92 92 0 0 1 78 30"
        fill="none"
        stroke="#0E8345"
        strokeWidth={level === 'LOW' ? '18' : '12'}
        strokeLinecap="round"
        opacity={level === 'LOW' ? 1 : 0.3}
      />
      <path
        d="M 88 26 A 92 92 0 0 1 152 26"
        fill="none"
        stroke="#D97706"
        strokeWidth={level === 'MODERATE' ? '18' : '12'}
        strokeLinecap="round"
        opacity={level === 'MODERATE' ? 1 : 0.3}
      />
      <path
        d="M 162 30 A 92 92 0 0 1 212 112"
        fill="none"
        stroke="#DC2626"
        strokeWidth={level === 'CRITICAL' ? '18' : '12'}
        strokeLinecap="round"
        opacity={level === 'CRITICAL' ? 1 : 0.3}
      />
      <text
        x="24"
        y="134"
        fontSize="13"
        fontWeight="600"
        fill="#0E8345"
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        Low
      </text>
      <text
        x="120"
        y="14"
        textAnchor="middle"
        fontSize="13"
        fontWeight="600"
        fill="#92400E"
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        Moderate
      </text>
      <text
        x="216"
        y="134"
        textAnchor="end"
        fontSize="13"
        fontWeight="600"
        fill="#DC2626"
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        Critical
      </text>
      <g transform={`translate(120, 112) rotate(${needleAngle})`}>
        <line
          x1="0"
          y1="0"
          x2="0"
          y2="-68"
          stroke={meta.needleColor}
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <circle cx="0" cy="0" r="8" fill="#0A2540" />
        <circle cx="0" cy="0" r="3.5" fill="#FFFFFF" />
      </g>
    </svg>
  );

  if (compact) {
    return (
      <div
        className={`rounded-xl border px-3.5 py-3 flex items-center gap-3.5 ${meta.badgeBg}`}
      >
        <div
          className="flex flex-col items-center justify-center shrink-0"
          role="meter"
          aria-label={`${medicationName} skip risk level ${level}`}
          aria-valuemin={1}
          aria-valuemax={3}
          aria-valuenow={level === 'LOW' ? 1 : level === 'MODERATE' ? 2 : 3}
        >
          {gaugeSvg}
          <div
            className={`inline-flex items-center gap-1 text-[11px] font-bold mt-1 ${meta.textColor}`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{meta.shortLabel}</span>
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2 min-w-0">
            <MedicationTypeAvatar
              name={medicationName}
              drugType={drugType}
              size="xs"
            />
            <h3 className="font-display text-[15px] font-bold text-[#0F172A] truncate leading-tight">
              {medicationName} {dose}
            </h3>
          </div>

          <p className={`text-xs font-semibold leading-snug ${meta.textColor}`}>
            {meta.title}
          </p>

          <p className="text-[11px] leading-snug text-[#334155]">
            {explanation}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`rounded-xl border p-5 space-y-4 ${meta.badgeBg}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <MedicationTypeAvatar
            name={medicationName}
            drugType={drugType}
            size="md"
          />
          <div className="min-w-0">
            <h3 className="font-display text-xl font-bold text-[#0F172A] truncate">
              {medicationName} {dose}
            </h3>
          </div>
        </div>
        <div
          className={`inline-flex items-center gap-1 text-xs font-bold shrink-0 ${meta.textColor}`}
        >
          <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{meta.shortLabel}</span>
        </div>
      </div>

      <div
        className="flex flex-col items-center"
        role="meter"
        aria-label={`${medicationName} skip risk level ${level}`}
        aria-valuemin={1}
        aria-valuemax={3}
        aria-valuenow={level === 'LOW' ? 1 : level === 'MODERATE' ? 2 : 3}
      >
        {gaugeSvg}
        <p className={`text-base font-bold mt-1 text-center ${meta.textColor}`}>
          {meta.title}
        </p>
      </div>

      <p className="text-[15px] leading-relaxed text-[#334155]">{explanation}</p>

      {safeWindowEndLabel && (
        <p className="text-xs font-medium text-[#475569]">
          Safe daily window: before{' '}
          <span className="font-mono font-semibold text-[#0F172A]">{safeWindowEndLabel}</span>
        </p>
      )}
    </div>
  );
}
