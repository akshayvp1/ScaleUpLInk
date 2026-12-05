/** Formats an amount in rupees with two decimals, e.g. "₹120.00". */
export const formatRupees = (amount: number) => `₹${amount.toFixed(2)}`;
