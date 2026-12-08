import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Search,
  ShieldCheck,
  MapPin,
  ArrowRight,
  Clock,
} from 'lucide-react';
import campusMap from '../assets/campus-map.svg';
import { loadState } from '../services/findlyService';
import ItemCard from '../components/ItemCard';
import ItemDetailModal from '../components/ItemDetailModal';

export default function Home() {
  const [selectedItem, setSelectedItem] = useState(null);
  const { items, matches } = loadState();
  const recentItems = items
    .filter((item) => !item.moderationStatus || item.moderationStatus === 'active')
    .slice(0, 3);
  const activeMatchesCount = matches.filter((m) => m.status !== 'dismissed').length;

  return (
    <div className="space-y-10">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#701C35] to-[#501226] text-[#FFFFFF] p-8 md:p-10 shadow-lg">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF8E5] text-[#701C35] text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-[#701C35]" />
              AI-Powered Campus Lost & Found
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-[#FFFFFF]">
              Reuniting campus belongings in minutes, not weeks.
            </h1>
            <p className="text-[#F8F0F3] text-sm sm:text-base max-w-xl leading-relaxed">
              Findly uses semantic & visual attribute matching, campus zone proximity, and
              automated ownership verification to connect lost reports with found items across
              every building.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/report-lost"
                className="btn-secondary inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold shadow-sm"
              >
                <AlertCircle className="w-4 h-4 text-[#701C35]" />
                Report Lost Item
              </Link>
              <Link
                to="/report-found"
                className="btn-outline inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4 text-[#701C35]" />
                Report Found Item
              </Link>
              <Link
                to="/browse"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#FFFFFF]/15 border border-[#FFFFFF]/25 text-[#FFFFFF] text-sm font-semibold hover:bg-[#FFFFFF]/25 transition-colors"
              >
                <Search className="w-4 h-4 text-[#F5C542]" />
                Browse All Items
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-[#FFFFFF]/10 backdrop-blur-xs rounded-2xl p-4 border border-[#FFFFFF]/20">
              <img
                src={campusMap}
                alt="Campus Lost & Found AI Zone Map"
                className="w-full rounded-xl shadow-md"
              />
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="bg-[#FFFFFF]/10 rounded-xl p-2.5 border border-[#FFFFFF]/15">
                  <p className="text-lg font-bold text-[#F5C542]">{items.length}</p>
                  <p className="text-[11px] text-[#F8F0F3]">Indexed Items</p>
                </div>
                <div className="bg-[#FFFFFF]/10 rounded-xl p-2.5 border border-[#FFFFFF]/15">
                  <p className="text-lg font-bold text-[#F5C542]">{activeMatchesCount}</p>
                  <p className="text-[11px] text-[#F8F0F3]">AI Matches</p>
                </div>
                <div className="bg-[#FFFFFF]/10 rounded-xl p-2.5 border border-[#FFFFFF]/15">
                  <p className="text-lg font-bold text-[#F5C542]">84%</p>
                  <p className="text-[11px] text-[#F8F0F3]">Recovery Rate</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How Findly Works */}
      <section>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl font-bold text-[#701C35]">How Findly AI Works</h2>
            <p className="text-sm text-[#75636B]">
              Three automated steps from report submission to verified pickup.
            </p>
          </div>
          <Link
            to="/dashboard"
            className="text-sm font-semibold text-[#701C35] hover:text-[#501226] inline-flex items-center gap-1 transition-colors"
          >
            Open Dashboard
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8DDE1] p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-11 h-11 rounded-xl bg-[#F8F0F3] text-[#701C35] flex items-center justify-center">
              <MapPin className="w-5 h-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-[#701C35]">
              1. Structured Campus Reporting
            </h3>
            <p className="mt-1.5 text-sm text-[#75636B]">
              Log lost or found items in 30 seconds with campus building tags, color, brand, and
              distinguishing markers.
            </p>
          </div>

          <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8DDE1] p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-11 h-11 rounded-xl bg-[#FFF8E5] text-[#701C35] border border-[#F5C542] flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-[#701C35]">
              2. Real-Time AI Match Scoring
            </h3>
            <p className="mt-1.5 text-sm text-[#75636B]">
              Findly compares visual tags, descriptions, and time/location proximity to surface
              high-confidence pairs.
            </p>
          </div>

          <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8DDE1] p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-11 h-11 rounded-xl bg-[#F8F0F3] text-[#701C35] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-[#701C35]">
              3. Verified Campus Handover
            </h3>
            <p className="mt-1.5 text-sm text-[#75636B]">
              Owners answer secret verification prompts before picking up items at Main Library or
              Student Union desks.
            </p>
          </div>
        </div>
      </section>

      {/* Recent Campus Activity */}
      <section>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl font-bold text-[#701C35] flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#701C35]" />
              Latest Campus Reports
            </h2>
            <p className="text-sm text-[#75636B]">
              Recently logged items across Main Library, Student Union, and academic halls.
            </p>
          </div>
          <Link
            to="/browse"
            className="text-sm font-semibold text-[#701C35] hover:text-[#501226] inline-flex items-center gap-1 transition-colors"
          >
            View All
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {recentItems.map((item) => (
            <ItemCard key={item.id} item={item} onSelect={setSelectedItem} />
          ))}
        </div>
      </section>

      <ItemDetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />
    </div>
  );
}
