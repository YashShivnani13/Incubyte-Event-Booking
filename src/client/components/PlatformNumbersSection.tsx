import { useI18n } from '../i18n/LanguageContext.tsx';

export function PlatformNumbersSection() {
  const { t } = useI18n();

  const stats = [
    { value: '12,480+', label: t.platformNumbers.ticketsBookedLabel },
    { value: '185+', label: t.platformNumbers.liveShowsLabel },
    { value: '24', label: t.platformNumbers.partnerVenuesLabel },
    { value: '4', label: t.platformNumbers.citiesCoveredLabel },
  ];

  return (
    <section
      aria-labelledby="platform-numbers-heading"
      className="pt-4 space-y-4"
    >
      <div className="space-y-1">
        <h2
          id="platform-numbers-heading"
          className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight"
        >
          {t.platformNumbers.heading}
        </h2>
        <p className="text-xs font-medium text-slate-600">{t.platformNumbers.demoNote}</p>
      </div>

      <div className="bg-slate-800 border border-slate-800 rounded-xl sm:rounded-2xl grid grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden">
        {stats.map((item) => (
          <div key={item.label} className="bg-slate-900 px-3.5 py-3.5 sm:px-6 sm:py-6 space-y-1 min-w-0">
            <div className="font-mono text-xl sm:text-3xl font-bold text-white tabular-nums truncate">
              {item.value}
            </div>
            <div className="text-xs sm:text-sm text-slate-300 font-medium leading-snug">
              {item.label}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
