export function createItemThumbnail({ category, type, label }) {
  const isLost = type === 'lost';
  const bg = isLost ? '#F8F0F3' : '#FFF8E5';
  const badgeBg = isLost ? '#701C35' : '#F5C542';
  const badgeText = isLost ? '#FFFFFF' : '#2B1720';
  const typeLabel = isLost ? 'LOST ITEM' : 'FOUND ITEM';
  const safeCategory = String(category || 'Item').replace(/[<>&"']/g, '');
  const safeLabel = String(label || safeCategory)
    .slice(0, 26)
    .replace(/[<>&"']/g, '');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240" fill="none">
    <rect width="400" height="240" rx="16" fill="${bg}"/>
    <rect x="16" y="16" width="368" height="208" rx="12" fill="#FFFFFF" stroke="#E8DDE1" stroke-width="2"/>
    <rect x="32" y="32" width="94" height="26" rx="13" fill="${badgeBg}"/>
    <text x="79" y="49" text-anchor="middle" fill="${badgeText}" font-family="sans-serif" font-size="11" font-weight="700">${typeLabel}</text>
    <circle cx="200" cy="112" r="36" fill="${bg}" stroke="#701C35" stroke-width="2.5"/>
    <rect x="183" y="96" width="34" height="32" rx="6" fill="#701C35"/>
    <circle cx="200" cy="112" r="7" fill="#F5C542"/>
    <text x="200" y="174" text-anchor="middle" fill="#701C35" font-family="sans-serif" font-size="14" font-weight="700">${safeLabel}</text>
    <text x="200" y="196" text-anchor="middle" fill="#75636B" font-family="sans-serif" font-size="12" font-weight="500">${safeCategory} · Campus Report Photo</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
