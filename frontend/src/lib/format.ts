/** Naira with thousands separators, the way the product writes money: ₦15,000. */
export const naira = (amount: number) => `₦${amount.toLocaleString('en-NG')}`
