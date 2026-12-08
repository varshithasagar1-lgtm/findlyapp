import { CheckCircle2, MapPin, Sparkles } from 'lucide-react';
import ReportForm from '../components/ReportForm';

export default function ReportFoundItem() {
  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF8E5] text-[#2B1720] border border-[#F5C542] text-xs font-semibold mb-2">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#701C35]" />
          Found Item Report
        </div>
        <h1 className="text-2xl font-bold text-[#701C35]">Report a Found Item</h1>
        <p className="text-sm text-[#75636B]">
          Help a fellow student recover their item. Findly AI will notify potential owners right
          away.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <ReportForm mode="found" />
        </div>

        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8DDE1] p-5 shadow-sm space-y-3">
            <h2 className="text-sm font-bold text-[#701C35] flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#701C35]" />
              Campus Drop-Off Desks
            </h2>
            <ul className="text-xs text-[#75636B] space-y-2">
              <li>
                <span className="font-semibold text-[#2B1720]">Main Library:</span> 1st Floor
                Circulation Desk (7 AM – 10 PM)
              </li>
              <li>
                <span className="font-semibold text-[#2B1720]">Student Union:</span> Welcome Info
                Desk (8 AM – 10 PM)
              </li>
              <li>
                <span className="font-semibold text-[#2B1720]">Campus Safety:</span> 24/7 Dispatch
                Office (West Gate)
              </li>
            </ul>
          </div>

          <div className="bg-[#FFF8E5] rounded-2xl border border-[#F5C542] p-5 space-y-2">
            <h3 className="text-sm font-bold text-[#701C35] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#701C35]" />
              Keep One Detail Private
            </h3>
            <p className="text-xs text-[#2B1720] leading-relaxed">
              Add a verification question (like wallpaper, sticker, or contents) so claimants must
              prove ownership before pickup.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
