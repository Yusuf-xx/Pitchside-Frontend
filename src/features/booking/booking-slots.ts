/** Hour starts (IST labels) for turf booking MVP — server stores strings as-is. */
export const IST_BOOKING_SLOTS: string[] = Array.from({ length: 17 }, (_, i) => {
  const h = i + 6
  return `${String(h).padStart(2, '0')}:00`
})
