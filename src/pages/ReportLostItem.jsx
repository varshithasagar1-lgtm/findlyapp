import { AlertCircle, Sparkles, ShieldCheck } from 'lucide-react';
import ReportForm from '../components/ReportForm';

export default function ReportLostItem() {
  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F8F0F3] text-[#701C35] border border-[#E8DDE1] text-xs font-semibold mb-2">
          <AlertCircle className="w-3.5 h-3.5" />
          Lost Item Report
        </div>
        <h1 className="text-2xl font-bold text-[#701C35]">Report a Lost Item</h1>
        <p className="text-sm text-[#75636B]">
          Describe what you lost so Findly AI can immediately scan all turned-in campus items.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <ReportForm mode="lost" />
        </div>

        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8DDE1] p-5 shadow-sm space-y-3">
            <h2 className="text-sm font-bold text-[#701C35] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#701C35]" />
              Tips for Higher AI Match Accuracy
            </h2>
            <ul className="text-xs text-[#75636B] space-y-2 list-disc pl-4">
              <li>Include brand, model, and exact color (e.g., Silver MacBook Air M2).</li>
              <li>Mention stickers, engravings, keychains, or case accessories.</li>
              <li>Pick the most specific campus building or floor where you last had it.</li>
            </ul>
          </div>

          <div className="bg-[#FFF8E5] rounded-2xl border border-[#F5C542] p-5 space-y-2">
            <h3 className="text-sm font-bold text-[#701C35] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#701C35]" />
              Privacy & Ownership Safety
            </h3>
            <p className="text-xs text-[#2B1720] leading-relaxed">
              Your secret identifier is used during Claim Verification so only the true owner can
              claim high-value items.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
