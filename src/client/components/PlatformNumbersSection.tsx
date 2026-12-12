import { useI18n } from '../i18n/LanguageContext.tsx';

export function PlatformNumbersSection() {
  const { t } = useI18n();

  const stats = [
    { value: '12,480+', label: t.platformNumbers.ticketsBookedLabel },
    { value: '185+', label: t.platformNumbers.liveShowsLabel },
    { value: '24', label: t.platformNumbers.partnerVenuesLabel },
    { value: '99.4%', label: t.platformNumbers.onTimeEntryLabel },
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
        <p className="text-xs text-slate-500">{t.platformNumbers.demoNote}</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        {stats.map((item) => (
          <div key={item.label} className="px-6 py-6 space-y-1.5">
            <div className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
              {item.value}
            </div>
            <div className="text-xs sm:text-sm text-slate-600 font-medium">{item.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
