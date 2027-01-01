const DAY = 86400000
// Календарные дни не зависят от часового пояса и перевода часов.
export const dayNumber = (date: string) => Date.parse(date) / DAY
export const toDate = (n: number) => new Date(n * DAY).toISOString().slice(0, 10)
export const weekday = (n: number) => (((n + 4) % 7) + 7) % 7
export const isWeekend = (n: number) => [0, 6].includes(weekday(n))
export const weekName = (date: string) =>
  ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"][weekday(dayNumber(date))]
export function localToday(now = new Date()) {
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
const shortMonths = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"]
export const monthNames = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
]
export const shortDate = (date: string, year = false) =>
  Number(date.slice(8)) +
  " " +
  shortMonths[Number(date.slice(5, 7)) - 1] +
  (year ? " " + date.slice(0, 4) : "")
export const rangeLabel = (from: string, to: string) =>
  from === to
    ? shortDate(to, true)
    : shortDate(from, from.slice(0, 4) !== to.slice(0, 4)) + " — " + shortDate(to, true)
export const monthTitle = (month: string) =>
  monthNames[Number(month.slice(5, 7)) - 1] + " " + month.slice(0, 4)
