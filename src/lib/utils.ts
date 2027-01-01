import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
const formatter = new Intl.NumberFormat("ru-RU")
export const fmt = (n: number) => formatter.format(Math.round(n))
export const rub = (n: number) => fmt(n) + " ₽"
export const axisMoney = (n: number) =>
  Math.abs(n) >= 1000000
    ? formatter.format(n / 1000000) + " млн"
    : Math.abs(n) >= 1000
      ? formatter.format(n / 1000) + " тыс."
      : fmt(n)
export const uid = () =>
  crypto.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2)
