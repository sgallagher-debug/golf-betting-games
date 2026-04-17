import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number): string {
  const abs = Math.abs(amount);
  const formatted = abs % 1 === 0 ? `$${abs.toFixed(0)}` : `$${abs.toFixed(2)}`;
  return amount < 0 ? `-${formatted}` : formatted;
}

export function formatMoneySign(amount: number): string {
  if (amount === 0) return "E";
  return amount > 0 ? `+${formatCurrency(amount)}` : formatCurrency(amount);
}
