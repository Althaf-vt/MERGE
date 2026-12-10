export const formatCurrencyDisplay = (formatted?: string | null): string => {
    if (!formatted) return '';
    return formatted.replace(/^INR\s*/i, '₹').replace(/^USD\s*/i, '$');
};

export const formatCurrencyAmount = (amount: number, currency: string = 'INR'): string => {
    const symbol = currency === 'INR' ? '₹' : '$';
    return `${symbol}${amount.toFixed(2)}`;
};
