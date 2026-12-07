import { AppLanguage, TimelineBucketId, getLocalizedCopy } from '../engine/i18n';

interface DailyScheduleScrubberProps {
  language: AppLanguage;
  activeBucket: TimelineBucketId;
  onSelectBucket: (bucket: TimelineBucketId) => void;
}

const BUCKET_ORDER: TimelineBucketId[] = ['MORNING', 'AFTERNOON', 'EVENING', 'BEDTIME'];

export function DailyScheduleScrubber({
  language,
  activeBucket,
  onSelectBucket,
}: DailyScheduleScrubberProps) {
  const copy = getLocalizedCopy(language);

  return (
    <div
      role="tablist"
      aria-label="Polypharmacy daily schedule timeline"
      data-testid="daily-schedule-scrubber"
      className="grid grid-cols-4 gap-2.5 shrink-0"
    >
      {BUCKET_ORDER.map((bucketId) => {
        const bucket = copy.timelineBuckets[bucketId];
        const isActive = activeBucket === bucketId;

        return (
          <button
            key={bucketId}
            type="button"
            role="tab"
            aria-selected={isActive}
            data-testid={`timeline-bucket-${bucketId.toLowerCase()}`}
            onClick={() => onSelectBucket(bucketId)}
            className={`min-h-[52px] px-4 py-2 rounded-full flex items-center justify-between gap-2 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0052CC] ${
              isActive
                ? 'btn-clinical-primary border border-[#0052CC] scale-[1.01]'
                : 'bg-white hover:bg-[#EBF4FF] active:scale-[0.99] text-[#0F172A] border border-[#D8E2EC] shadow-xs'
            }`}
          >
            <span className="flex items-center gap-2 min-w-0">
              {isActive && (
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rounded-full bg-[#00A3E0] ring-2 ring-white/80 shadow-[0_0_8px_#00A3E0] shrink-0"
                />
              )}
              <span aria-hidden="true" className="text-base leading-none shrink-0">
                {bucket.emoji}
              </span>
              <span className="text-xs lg:text-[13px] font-semibold truncate">
                {bucket.label}
              </span>
            </span>

            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-white/20 text-white border border-white/30'
                  : 'badge-clinical-ice'
              }`}
            >
              {bucket.statusBadge}
            </span>
          </button>
        );
      })}
    </div>
  );
}
