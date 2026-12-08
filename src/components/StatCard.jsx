const TONE_MAP = {
  maroon: 'bg-[#F8F0F3] text-[#701C35]',
  yellow: 'bg-[#FFF8E5] text-[#701C35] border border-[#F5C542]/60',
  solid: 'bg-[#701C35] text-[#FFFFFF]',
};

export default function StatCard({ icon: Icon, label, value, subtitle, tone = 'maroon' }) {
  const toneClass = TONE_MAP[tone] || TONE_MAP.maroon;

  return (
    <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8DDE1] p-5 shadow-sm hover:shadow-md transition-all">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[#75636B]">{label}</p>
          <p className="mt-2 text-2xl font-bold text-[#701C35] tracking-tight">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-[#75636B]">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-xl ${toneClass}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </div>
  );
}
