import { AlertTriangle, CheckCircle2, Layers, XCircle } from 'lucide-react';

export default function SummaryCards({ summary, activeStatus, onFilterStatus }) {
  const cards = [
    {
      key: 'All',
      title: 'Total Licenses',
      value: summary?.total ?? 0,
      subtitle: `${summary?.totalSeats ?? 0} total seats provisioned`,
      icon: Layers,
      accent: 'border-slate-200 bg-white hover:border-indigo-300',
      iconWrap: 'bg-indigo-50 text-indigo-600',
      ring: 'ring-2 ring-indigo-500 border-indigo-400',
    },
    {
      key: 'Active',
      title: 'Active Licenses',
      value: summary?.active ?? 0,
      subtitle: 'Compliant & within valid term',
      icon: CheckCircle2,
      accent: 'border-slate-200 bg-white hover:border-emerald-300',
      iconWrap: 'bg-emerald-50 text-emerald-600',
      ring: 'ring-2 ring-emerald-500 border-emerald-400',
    },
    {
      key: 'Expiring Soon',
      title: 'Expiring Soon',
      value: summary?.expiringSoon ?? 0,
      subtitle: 'Requires renewal within 30 days',
      icon: AlertTriangle,
      accent: 'border-slate-200 bg-white hover:border-amber-300',
      iconWrap: 'bg-amber-50 text-amber-600',
      ring: 'ring-2 ring-amber-500 border-amber-400',
    },
    {
      key: 'Expired',
      title: 'Expired Licenses',
      value: summary?.expired ?? 0,
      subtitle: 'Past expiry date — action needed',
      icon: XCircle,
      accent: 'border-slate-200 bg-white hover:border-rose-300',
      iconWrap: 'bg-rose-50 text-rose-600',
      ring: 'ring-2 ring-rose-500 border-rose-400',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        const selected = activeStatus === card.key;
        return (
          <button
            key={card.key}
            type="button"
            onClick={() => onFilterStatus?.(card.key)}
            className={`group flex flex-col justify-between rounded-2xl border p-5 text-left shadow-xs transition ${
              card.accent
            } ${selected ? card.ring : ''}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-500">{card.title}</p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                  {card.value}
                </p>
              </div>
              <div className={`rounded-xl p-2.5 ${card.iconWrap}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500">{card.subtitle}</p>
          </button>
        );
      })}
    </div>
  );
}
