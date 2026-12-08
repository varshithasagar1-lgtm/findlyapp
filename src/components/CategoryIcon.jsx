import {
  Laptop,
  CreditCard,
  KeyRound,
  Backpack,
  Watch,
  BookOpen,
  Shirt,
  Package,
} from 'lucide-react';

const ICON_MAP = {
  Electronics: Laptop,
  'ID & Cards': CreditCard,
  Keys: KeyRound,
  'Bags & Wallets': Backpack,
  Accessories: Watch,
  'Books & Notes': BookOpen,
  Clothing: Shirt,
  Other: Package,
};

export default function CategoryIcon({ category, className = 'w-5 h-5' }) {
  const IconComponent = ICON_MAP[category] || Package;
  return <IconComponent className={className} />;
}
