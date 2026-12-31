import {
  Banknote, BookOpen, Car, CreditCard, Ellipsis, HeartPulse, Landmark,
  Popcorn, ReceiptText, ShoppingBag, ShoppingBasket, Smartphone, Utensils,
} from 'lucide-react';

export const CATEGORIES = {
  Food: { icon: Utensils, color: '#f97316' },
  Groceries: { icon: ShoppingBasket, color: '#16a34a' },
  Travel: { icon: Car, color: '#0ea5e9' },
  Shopping: { icon: ShoppingBag, color: '#ec4899' },
  Bills: { icon: ReceiptText, color: '#6366f1' },
  Entertainment: { icon: Popcorn, color: '#a855f7' },
  Health: { icon: HeartPulse, color: '#ef4444' },
  Education: { icon: BookOpen, color: '#ca8a04' },
  Other: { icon: Ellipsis, color: '#64748b' },
};

export const PAYMENT_METHODS = {
  Cash: Banknote,
  UPI: Smartphone,
  Card: CreditCard,
  'Bank Transfer': Landmark,
};
