import { useNavigate } from 'react-router-dom';
import { X, MapPin, Calendar, Tag, ShieldCheck, Sparkles, User } from 'lucide-react';
import CategoryIcon from './CategoryIcon';
import StatusBadge from './StatusBadge';

export default function ItemDetailModal({ item, onClose }) {
  const navigate = useNavigate();

  if (!item) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B1720]/50 backdrop-blur-xs p-4">
      <div className="bg-[#FFFFFF] rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-xl border border-[#E8DDE1]">
        <div className="px-6 py-4 border-b border-[#E8DDE1] flex items-center justify-between sticky top-0 bg-[#FFFFFF] z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F8F0F3] text-[#701C35] flex items-center justify-center">
              <CategoryIcon category={item.category} className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-mono text-[#75636B]">{item.id}</span>
              <h2 className="text-base font-semibold text-[#701C35] leading-tight">
                {item.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#75636B] hover:text-[#701C35] hover:bg-[#F8F0F3] transition-colors cursor-pointer"
            aria-label="Close details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {item.imageUrl && (
            <div className="rounded-xl overflow-hidden border border-[#E8DDE1] bg-[#F8F0F3]">
              <img
                src={item.imageUrl}
                alt={item.title}
                className="w-full h-44 object-cover"
              />
            </div>
          )}

          <div className="flex items-center gap-2 flex-wrap">
            <StatusBadge status={item.type} />
            <StatusBadge status={item.status} />
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F8F0F3] text-[#2B1720] border border-[#E8DDE1]">
              {item.category}
            </span>
          </div>

          <p className="text-sm text-[#2B1720] leading-relaxed">{item.description}</p>

          <div className="grid grid-cols-2 gap-3 bg-[#F8F0F3] rounded-xl p-4 text-xs border border-[#E8DDE1]">
            <div className="flex items-center gap-2 text-[#2B1720]">
              <MapPin className="w-4 h-4 text-[#701C35] shrink-0" />
              <span>{item.location}</span>
            </div>
            <div className="flex items-center gap-2 text-[#2B1720]">
              <Calendar className="w-4 h-4 text-[#701C35] shrink-0" />
              <span>
                {item.date} ({item.time})
              </span>
            </div>
            <div className="flex items-center gap-2 text-[#2B1720]">
              <Tag className="w-4 h-4 text-[#701C35] shrink-0" />
              <span>
                {item.brand} · {item.color}
              </span>
            </div>
            <div className="flex items-center gap-2 text-[#2B1720]">
              <User className="w-4 h-4 text-[#701C35] shrink-0" />
              <span>{item.reporter?.name}</span>
            </div>
          </div>

          {item.aiTags?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-[#75636B] uppercase tracking-wider mb-2">
                Extracted Item Attributes
              </p>
              <div className="flex flex-wrap gap-1.5">
                {item.aiTags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFF8E5] text-[#2B1720] border border-[#F5C542]/60 text-xs font-medium"
                  >
                    <Sparkles className="w-3 h-3 text-[#701C35]" />
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-xl border border-[#F5C542] bg-[#FFF8E5] p-3.5 text-xs text-[#2B1720]">
            <p className="font-semibold flex items-center gap-1.5 text-[#701C35]">
              <ShieldCheck className="w-4 h-4 text-[#701C35]" />
              Protected Ownership Verification
            </p>
            <p className="mt-1 text-[#2B1720]">
              Private identifying details are kept hidden from public listings. Claimants must
              answer tailored ownership verification questions reviewed by the finder or an
              authorised campus admin.
            </p>
          </div>
        </div>

        <div className="px-6 py-4 bg-[#F8F0F3] border-t border-[#E8DDE1] flex items-center justify-end gap-3">
          {item.status === 'matched' && (
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate('/ai-matches');
              }}
              className="btn-outline px-4 py-2 rounded-xl text-sm font-medium cursor-pointer"
            >
              Inspect AI Match
            </button>
          )}
          {item.type === 'found' || item.status === 'matched' ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate(`/claim-verification?itemId=${item.id}`);
              }}
              className="btn-primary px-4 py-2 rounded-xl text-sm font-medium cursor-pointer"
            >
              Verify & Claim Item
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate('/report-found');
              }}
              className="btn-secondary px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer"
            >
              I Found This Item
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
