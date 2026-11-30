/** Slot times are entered and shown in Sri Lankan time (UTC+05:30). */
export const toInstant = (date, time) => new Date(`${date}T${time}:00+05:30`).toISOString()

export const localParts = (iso) => {
  const d = new Date(iso)
  const date = d.toLocaleDateString('en-CA', { timeZone: 'Asia/Colombo' })
  const time = d.toLocaleTimeString('en-GB', { timeZone: 'Asia/Colombo', hour: '2-digit', minute: '2-digit' })
  return { date, time }
}

export const addMinutes = (time, minutes) => {
  const [h, m] = time.split(':').map(Number)
  const total = Math.min(23 * 60 + 59, h * 60 + m + minutes)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

/** ISO date (yyyy-mm-dd) arithmetic without timezone drift. */
export const shiftDate = (iso, days) => {
  const d = new Date(`${iso}T12:00:00`)
  d.setDate(d.getDate() + days)
  return d.toLocaleDateString('en-CA')
}

/** Monday of the week containing the ISO date. */
export const mondayOf = (iso) => {
  const d = new Date(`${iso}T12:00:00`)
  return shiftDate(iso, -((d.getDay() + 6) % 7))
}
