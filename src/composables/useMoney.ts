import { useLanguage } from '@/composables/useLanguage';
import { formatMoney } from '@/lib/money';

/** Money in the language being read. */
export function useMoney() {
  const { language } = useLanguage();
  // Western digits in Arabic too, as on the receipts.
  return (amount: number, currency: string) =>
    formatMoney(amount, currency, language.value === 'ar' ? 'ar-u-nu-latn' : 'en');
}
