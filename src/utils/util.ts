export const getMonthRange = (year: string, month: string): { startOfMonth: string; endOfMonth: string } => {
  const yearNum = parseInt(year)
  const monthNum = parseInt(month)

  const startDate = new Date(Date.UTC(yearNum, monthNum - 1, 1))
  const endDate = new Date(Date.UTC(yearNum, monthNum, 0))

  const startOfMonth = startDate.toISOString().split('T')[0]
  const endOfMonth = endDate.toISOString().split('T')[0]

  return { startOfMonth, endOfMonth }
}
