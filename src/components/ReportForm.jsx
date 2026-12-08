import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Upload, CheckCircle2, ArrowRight, Loader2, Database } from 'lucide-react';
import { CAMPUS_LOCATIONS, ITEM_CATEGORIES } from '../data/mockData';
import { addReportWithAIMatch } from '../services/findlyService';
import { useAuth } from '../context/AuthContext';

function compressImageToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSize = 640;
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function ReportForm({ mode }) {
  const { user, displayName } = useAuth();
  const isLost = mode === 'lost';

  const [form, setForm] = useState({
    title: '',
    category: ITEM_CATEGORIES[0],
    location: CAMPUS_LOCATIONS[0],
    date: new Date().toISOString().slice(0, 10),
    time: '12:00 PM',
    brand: '',
    color: '',
    description: '',
    privateDetails: '',
    photoName: '',
    imageUrl: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState(null);
  const [formError, setFormError] = useState('');

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setForm((prev) => ({ ...prev, photoName: file.name, imageUrl: dataUrl }));
    } catch {
      setFormError('Could not process the selected image. Please try a JPG or PNG file.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      setFormError('Please provide both an item title and a detailed description.');
      return;
    }

    setFormError('');
    setSubmitting(true);
    const result = await addReportWithAIMatch({
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      brand: form.brand.trim(),
      color: form.color.trim(),
      privateDetails: form.privateDetails.trim(),
      reporterName: user ? displayName : undefined,
      reporterEmail: user?.email,
      type: mode,
    });
    setSubmitting(false);
    setSubmittedResult(result);
  };

  if (submittedResult) {
    const { newItem, generatedMatches, storedInDatabase } = submittedResult;
    const hasDemoOnly = generatedMatches.length > 0 && generatedMatches.every((m) => m.isDemo);

    return (
      <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8DDE1] p-8 shadow-sm max-w-2xl">
        <div className="w-12 h-12 rounded-2xl bg-[#FFF8E5] text-[#701C35] border border-[#F5C542] flex items-center justify-center">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h2 className="mt-4 text-xl font-bold text-[#701C35]">
          {isLost ? 'Lost Item' : 'Found Item'} Report Published ({newItem.id})
        </h2>
        <p className="mt-2 text-sm text-[#75636B]">
          Your report for <span className="font-semibold text-[#2B1720]">{newItem.title}</span> has
          been compared against existing {isLost ? 'found' : 'lost'} campus reports.
        </p>

        {generatedMatches.length > 0 ? (
          <div className="mt-5 rounded-xl bg-[#FFF8E5] border border-[#F5C542] p-4 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[#701C35] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#701C35]" />
                {generatedMatches.length} possible match
                {generatedMatches.length > 1 ? 'es' : ''} found!
              </p>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#701C35] text-[#FFFFFF]">
                {hasDemoOnly ? 'Demo Heuristic Result' : 'Vision AI Match'}
              </span>
            </div>
            <p className="text-xs text-[#2B1720]">
              Top match confidence: {generatedMatches[0].confidence}% —{' '}
              {hasDemoOnly
                ? 'Demo estimate (live Vision AI service unavailable).'
                : `Analyzed with ${generatedMatches[0].modelLabel}.`}
            </p>
          </div>
        ) : (
          <div className="mt-5 rounded-xl bg-[#F8F0F3] border border-[#E8DDE1] p-4 text-xs text-[#75636B]">
            No matching {isLost ? 'found' : 'lost'} report exceeded the threshold yet. Your report
            is indexed for future submissions.
          </div>
        )}

        <div className="mt-4 flex items-center gap-2 text-xs text-[#75636B]">
          <Database className="w-3.5 h-3.5 text-[#701C35]" />
          {storedInDatabase
            ? 'Report and matching results saved to Supabase database.'
            : 'Saved in local session (configure backend Supabase service role key for database persistence).'}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {generatedMatches.length > 0 && (
            <Link
              to="/ai-matches"
              className="btn-primary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium"
            >
              View AI Match Results
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
          <Link
            to="/my-reports"
            className="btn-outline inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium"
          >
            Go to My Reports
          </Link>
          <button
            type="button"
            onClick={() => {
              setSubmittedResult(null);
              setForm((prev) => ({
                ...prev,
                title: '',
                brand: '',
                color: '',
                description: '',
                privateDetails: '',
                photoName: '',
                imageUrl: '',
              }));
            }}
            className="btn-secondary px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
          >
            Submit Another Report
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-[#FFFFFF] rounded-2xl border border-[#E8DDE1] p-6 md:p-8 shadow-sm space-y-6"
    >
      {formError && (
        <div className="rounded-xl bg-[#F8F0F3] border border-[#701C35]/40 p-3 text-xs font-medium text-[#701C35]">
          {formError}
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-[#2B1720] mb-1.5">
            Item Title <span className="text-[#701C35]">*</span>
          </label>
          <input
            type="text"
            required
            value={form.title}
            onChange={handleChange('title')}
            placeholder={
              isLost
                ? 'e.g., Silver MacBook Air M2 or Black Sony Headphones'
                : 'e.g., Found Blue Herschel Wallet near Dining Hall'
            }
            className="w-full rounded-xl border border-[#E8DDE1] px-3.5 py-2.5 text-sm text-[#2B1720] placeholder:text-[#75636B]"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-[#2B1720] mb-1.5">Category</label>
          <select
            value={form.category}
            onChange={handleChange('category')}
            className="w-full rounded-xl border border-[#E8DDE1] px-3.5 py-2.5 text-sm bg-[#FFFFFF] text-[#2B1720]"
          >
            {ITEM_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-[#2B1720] mb-1.5">
            {isLost ? 'Last Seen Location' : 'Found Location'}
          </label>
          <select
            value={form.location}
            onChange={handleChange('location')}
            className="w-full rounded-xl border border-[#E8DDE1] px-3.5 py-2.5 text-sm bg-[#FFFFFF] text-[#2B1720]"
          >
            {CAMPUS_LOCATIONS.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-[#2B1720] mb-1.5">Date</label>
          <input
            type="date"
            value={form.date}
            onChange={handleChange('date')}
            className="w-full rounded-xl border border-[#E8DDE1] px-3.5 py-2.5 text-sm text-[#2B1720]"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-[#2B1720] mb-1.5">
            Approximate Time
          </label>
          <input
            type="text"
            value={form.time}
            onChange={handleChange('time')}
            placeholder="e.g., 3:30 PM"
            className="w-full rounded-xl border border-[#E8DDE1] px-3.5 py-2.5 text-sm text-[#2B1720] placeholder:text-[#75636B]"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-[#2B1720] mb-1.5">Brand / Make</label>
          <input
            type="text"
            value={form.brand}
            onChange={handleChange('brand')}
            placeholder="e.g., Apple, Sony, Hydro Flask"
            className="w-full rounded-xl border border-[#E8DDE1] px-3.5 py-2.5 text-sm text-[#2B1720] placeholder:text-[#75636B]"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-[#2B1720] mb-1.5">Primary Color</label>
          <input
            type="text"
            value={form.color}
            onChange={handleChange('color')}
            placeholder="e.g., Silver, Matte Black, Navy"
            className="w-full rounded-xl border border-[#E8DDE1] px-3.5 py-2.5 text-sm text-[#2B1720] placeholder:text-[#75636B]"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-[#2B1720] mb-1.5">
            Detailed Description <span className="text-[#701C35]">*</span>
          </label>
          <textarea
            rows={4}
            required
            value={form.description}
            onChange={handleChange('description')}
            placeholder="Include distinguishing features, stickers, scratches, or accessories inside..."
            className="w-full rounded-xl border border-[#E8DDE1] px-3.5 py-2.5 text-sm text-[#2B1720] placeholder:text-[#75636B]"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-[#2B1720] mb-1.5">
            {isLost
              ? 'Private Identifying Details (Hidden from Public)'
              : 'Private Verification Details (Hidden from Public)'}
          </label>
          <input
            type="text"
            value={form.privateDetails}
            onChange={handleChange('privateDetails')}
            placeholder={
              isLost
                ? 'e.g., Exact sticker text, lock-screen photo, or serial last 4 digits'
                : 'e.g., Exact engraving, initials, or hidden contents inside (only visible to reviewer)'
            }
            className="w-full rounded-xl border border-[#E8DDE1] px-3.5 py-2.5 text-sm text-[#2B1720] placeholder:text-[#75636B]"
          />
          <p className="mt-1 text-[11px] text-[#75636B]">
            Kept private and never displayed in public item listings. Used only during ownership
            verification review.
          </p>
        </div>

        <div className="md:col-span-2 space-y-3">
          <label className="block text-sm font-medium text-[#2B1720]">
            Item Photo (Used by Vision AI for visual matching)
          </label>
          <label className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-[#E8DDE1] bg-[#F8F0F3]/70 px-4 py-3 cursor-pointer hover:border-[#701C35] transition-colors">
            <div className="flex items-center gap-3">
              <Upload className="w-5 h-5 text-[#701C35]" />
              <span className="text-sm text-[#2B1720]">
                {form.photoName ? form.photoName : 'Select an image to attach for Vision AI comparison'}
              </span>
            </div>
            <span className="text-xs font-semibold text-[#701C35]">Browse</span>
            <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
          </label>

          {form.imageUrl && (
            <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#FFF8E5] border border-[#F5C542]">
              <img
                src={form.imageUrl}
                alt="Uploaded item preview"
                className="w-16 h-16 rounded-lg object-cover border border-[#E8DDE1]"
              />
              <div className="text-xs">
                <p className="font-semibold text-[#701C35]">Photo ready for visual matching</p>
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, photoName: '', imageUrl: '' }))}
                  className="mt-1 font-semibold text-[#75636B] hover:text-[#701C35] cursor-pointer"
                >
                  Remove photo
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#E8DDE1]">
        <p className="text-xs text-[#75636B] flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-[#701C35]" />
          Compares image appearance, category, description, date/time, and campus location.
        </p>
        <button
          type="submit"
          disabled={submitting}
          className={`${
            isLost ? 'btn-primary' : 'btn-secondary'
          } inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold shadow-sm cursor-pointer disabled:opacity-60`}
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Comparing Reports...
            </>
          ) : isLost ? (
            'Submit Lost Report'
          ) : (
            'Submit Found Report'
          )}
        </button>
      </div>
    </form>
  );
}
