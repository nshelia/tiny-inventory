import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2
});

export const formatCurrency = (value: number) => currencyFormatter.format(value);

const numberFormatter = new Intl.NumberFormat('en-US');

export const formatNumber = (value: number) => numberFormatter.format(value);

