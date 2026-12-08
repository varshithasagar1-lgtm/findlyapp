import { Link } from 'react-router-dom';

export default function EmptyState({ icon: Icon, title, description, actionLabel, actionTo }) {
  return (
    <div className="bg-[#FFFFFF] rounded-2xl border border-dashed border-[#E8DDE1] p-10 text-center shadow-xs">
      {Icon && (
        <div className="mx-auto w-12 h-12 rounded-2xl bg-[#F8F0F3] text-[#701C35] flex items-center justify-center mb-4">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <h3 className="text-base font-semibold text-[#701C35]">{title}</h3>
      <p className="mt-1 text-sm text-[#75636B] max-w-md mx-auto">{description}</p>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="btn-primary mt-5 inline-flex items-center px-4 py-2 rounded-xl text-sm font-medium"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
