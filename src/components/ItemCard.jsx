import { MapPin, Calendar, Sparkles, ArrowUpRight } from 'lucide-react';
import CategoryIcon from './CategoryIcon';
import StatusBadge from './StatusBadge';

export default function ItemCard({ item, onSelect }) {
  const isLost = item.type === 'lost';

  return (
    <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8DDE1] p-5 shadow-sm hover:shadow-md hover:border-[#701C35]/40 transition-all flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              isLost
                ? 'bg-[#F8F0F3] text-[#701C35]'
                : 'bg-[#FFF8E5] text-[#701C35] border border-[#F5C542]/70'
            }`}
          >
            <CategoryIcon category={item.category} className="w-5 h-5" />
          </div>
          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            <span className="text-xs font-mono text-[#75636B]">{item.id}</span>
            <StatusBadge status={item.status} />
          </div>
        </div>

        <h3 className="mt-4 text-base font-semibold text-[#2B1720] line-clamp-1">
          {item.title}
        </h3>
        <p className="mt-1.5 text-sm text-[#75636B] line-clamp-2">{item.description}</p>

        <div className="mt-4 space-y-1.5 text-xs text-[#75636B]">
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#701C35] shrink-0" />
            <span className="truncate">{item.location}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#701C35] shrink-0" />
            <span>
              {item.date} at {item.time}
            </span>
          </div>
        </div>

        {item.aiTags?.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {item.aiTags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FFF8E5] text-[#2B1720] border border-[#F5C542]/50 text-[11px] font-medium"
              >
                <Sparkles className="w-2.5 h-2.5 text-[#701C35]" />
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-5 pt-4 border-t border-[#E8DDE1] flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#75636B]">{item.category}</span>
        {onSelect && (
          <button
            type="button"
            onClick={() => onSelect(item)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#701C35] hover:text-[#501226] transition-colors cursor-pointer"
          >
            View Details
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
