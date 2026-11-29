export const CURRENCIES = [
  { code: 'USD', symbol: '$', label: 'USD ($)', rateFromUsd: 1 },
  { code: 'LKR', symbol: 'Rs.', label: 'LKR (Rs.)', rateFromUsd: 300 },
  { code: 'EUR', symbol: '€', label: 'EUR (€)', rateFromUsd: 0.92 },
];

const RATE_MAP = {
  USD: 1,
  LKR: 300,
  EUR: 0.92,
};

export function convertPrice(amount, fromCurrency = 'USD', toCurrency = 'USD') {
  const numeric = Number(amount) || 0;
  const fromRate = RATE_MAP[fromCurrency] || 1;
  const toRate = RATE_MAP[toCurrency] || 1;
  const usdValue = numeric / fromRate;
  return usdValue * toRate;
}

export function formatMoney(amount, fromCurrency = 'USD', toCurrency = 'USD') {
  const converted = convertPrice(amount, fromCurrency, toCurrency);
  if (toCurrency === 'LKR') {
    const rounded = Math.round(converted);
    return `Rs. ${rounded.toLocaleString('en-US')}`;
  }
  if (toCurrency === 'EUR') {
    return new Intl.NumberFormat('en-IE', {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 0,
    }).format(converted);
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(converted);
}
