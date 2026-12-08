import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, PackageX } from 'lucide-react';
import { loadState } from '../services/findlyService';
import { CAMPUS_LOCATIONS, ITEM_CATEGORIES } from '../data/mockData';
import ItemCard from '../components/ItemCard';
import ItemDetailModal from '../components/ItemDetailModal';
import EmptyState from '../components/EmptyState';

export default function BrowseItems() {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [selectedItem, setSelectedItem] = useState(null);

  const { items } = loadState();

  useEffect(() => {
    setQuery(searchParams.get('q') || '');
  }, [searchParams]);

  const filteredItems = items.filter((item) => {
    if (item.moderationStatus && item.moderationStatus !== 'active') return false;
    if (typeFilter !== 'all' && item.type !== typeFilter) return false;
    if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
    if (locationFilter !== 'all' && item.location !== locationFilter) return false;

    if (query.trim()) {
      const q = query.toLowerCase();
      const haystack = `${item.title} ${item.description} ${item.brand} ${item.color} ${item.location} ${item.aiTags?.join(' ')}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#701C35]">Browse Campus Items</h1>
        <p className="text-sm text-[#75636B]">
          Search across all reported lost and found belongings indexed on campus.
        </p>
      </div>

      {/* Filters Bar */}
      <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8DDE1] p-4 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#75636B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by keyword, brand, color, sticker, or building..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E8DDE1] text-sm text-[#2B1720] placeholder:text-[#75636B]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-[#E8DDE1] px-3 py-2.5 text-sm bg-[#FFFFFF] text-[#2B1720]"
            >
              <option value="all">All Categories</option>
              {ITEM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="rounded-xl border border-[#E8DDE1] px-3 py-2.5 text-sm bg-[#FFFFFF] text-[#2B1720]"
            >
              <option value="all">All Locations</option>
              {CAMPUS_LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#701C35]" />
            {['all', 'lost', 'found'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer transition-colors ${
                  typeFilter === t
                    ? 'bg-[#701C35] text-[#FFFFFF]'
                    : 'bg-[#F8F0F3] text-[#75636B] hover:text-[#701C35]'
                }`}
              >
                {t === 'all' ? 'All Items' : `${t} Items`}
              </button>
            ))}
          </div>
          <p className="text-xs text-[#75636B]">
            Showing <span className="font-semibold text-[#2B1720]">{filteredItems.length}</span>{' '}
            item{filteredItems.length === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      {filteredItems.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredItems.map((item) => (
            <ItemCard key={item.id} item={item} onSelect={setSelectedItem} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={PackageX}
          title="No matching items found"
          description="Try clearing a filter or report a new lost or found item so Findly AI can notify you."
          actionLabel="Report Lost Item"
          actionTo="/report-lost"
        />
      )}

      <ItemDetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />
    </div>
  );
}
