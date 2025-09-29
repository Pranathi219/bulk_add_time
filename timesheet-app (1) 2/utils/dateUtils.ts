export const getWeekStart = (date: Date): Date => {
  const d = new Date(date)
  const day = d.getDay() // 0 = Sun … 6 = Sat
  const diff = d.getDate() - day + (day === 0 ? -6 : 1) // back to Monday
  d.setDate(diff)
  d.setHours(0, 0, 0, 0)
  return d
}

export const getWeekEnd = (date: Date): Date => {
  const d = new Date(getWeekStart(date))
  d.setDate(d.getDate() + 6) // Sunday
  d.setHours(23, 59, 59, 999)
  return d
}

export const getWeekDates = (startDate: Date): string[] => {
  const dates: string[] = []
  const current = new Date(startDate)
  for (let i = 0; i < 7; i++) {
    dates.push(current.toISOString().split("T")[0])
    current.setDate(current.getDate() + 1)
  }
  return dates
}

export const formatWeekRange = (weekStart: string, weekEnd: string): string => {
  const start = new Date(weekStart)
  const end = new Date(weekEnd)

  const startMonth = start.toLocaleString("en-US", { month: "short" })
  const startDay = start.getDate()
  const endMonth = end.toLocaleString("en-US", { month: "short" })
  const endDay = end.getDate()
  const year = start.getFullYear()

  return startMonth === endMonth
    ? `${startMonth} ${startDay}-${endDay}, ${year}`
    : `${startMonth} ${startDay} - ${endMonth} ${endDay}, ${year}`
}

export const formatDisplayDate = (dateString: string): string =>
  new Date(dateString).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  })
