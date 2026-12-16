/**
 * Money math for debt and home goals. Deterministic: the LLM never estimates these.
 */

/** Months to pay off `balance` at `apr` with fixed `payment`. Infinity if payment ≤ interest. */
export function monthsToPayoff(balance: number, apr: number, payment: number): number {
  if (balance <= 0) return 0;
  const r = apr / 12;
  if (r === 0) return Math.ceil(balance / payment);
  if (payment <= balance * r) return Infinity;
  const n = -Math.log(1 - (r * balance) / payment) / Math.log(1 + r);
  return Math.ceil(n);
}

/** Balance remaining after `months` payments. */
export function balanceAfter(balance: number, apr: number, payment: number, months: number): number {
  const r = apr / 12;
  let b = balance;
  for (let i = 0; i < months && b > 0; i++) b = b * (1 + r) - payment;
  return Math.max(0, Math.round(b));
}

/** Payment needed to clear `balance` in `months`. */
export function paymentFor(balance: number, apr: number, months: number): number {
  const r = apr / 12;
  if (months <= 0) return balance;
  if (r === 0) return Math.ceil(balance / months);
  return Math.ceil((balance * r) / (1 - Math.pow(1 + r, -months)));
}

/** Months to save `goal` with `monthly` deposits (no interest assumed: conservative). */
export function monthsToSave(goal: number, alreadySaved: number, monthly: number): number {
  const left = Math.max(0, goal - alreadySaved);
  if (left === 0) return 0;
  if (monthly <= 0) return Infinity;
  return Math.ceil(left / monthly);
}

export function roundMoney(n: number, step = 50): number {
  return Math.max(0, Math.round(n / step) * step);
}
