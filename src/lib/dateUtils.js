/**
 * Calculates the start and end dates for a billing cycle based on the user's preferred start day.
 * 
 * @param {number} startDay - The user's preferred start day (1-31)
 * @param {Date} currentDate - The current date to calculate the cycle for (defaults to today)
 * @returns {{ startDate: Date, endDate: Date }} The start and end dates of the current cycle.
 */
export function getBillingCycleRange(startDay, currentDate = new Date()) {
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth(); // 0-indexed (Jan = 0, Dec = 11)
  const currentDay = currentDate.getDate();

  let cycleStartMonth = currentMonth;
  let cycleStartYear = currentYear;

  // If the current day is before the start day, we are in the cycle that started last month
  if (currentDay < startDay) {
    cycleStartMonth -= 1;
    if (cycleStartMonth < 0) {
      cycleStartMonth = 11;
      cycleStartYear -= 1;
    }
  }

  // Calculate Start Date (handling shorter months for the start day)
  let startDate = new Date(cycleStartYear, cycleStartMonth, startDay);
  
  // If the start day was 31, but the month only has 30 days (or 28/29 for Feb), 
  // JS Date will wrap around to the next month (e.g. Feb 31 -> Mar 3).
  // We need to cap it to the last day of the intended month.
  if (startDate.getMonth() !== cycleStartMonth) {
    startDate = new Date(cycleStartYear, cycleStartMonth + 1, 0); // 0th day of next month = last day of this month
  }

  // Calculate End Date
  let cycleEndMonth = cycleStartMonth + 1;
  let cycleEndYear = cycleStartYear;
  
  if (cycleEndMonth > 11) {
    cycleEndMonth = 0;
    cycleEndYear += 1;
  }

  // End date is one day before the start day of the next month
  let endDate = new Date(cycleEndYear, cycleEndMonth, startDay);
  
  if (endDate.getMonth() !== cycleEndMonth) {
     endDate = new Date(cycleEndYear, cycleEndMonth + 1, 0);
  }
  
  // Subtract one day to get the end of the cycle
  endDate.setDate(endDate.getDate() - 1);
  
  // Set times to absolute start and end of day
  startDate.setHours(0, 0, 0, 0);
  endDate.setHours(23, 59, 59, 999);

  return { startDate, endDate };
}

/**
 * Calculates the start and end dates for the PREVIOUS billing cycle.
 */
export function getPreviousBillingCycleRange(startDay, currentDate = new Date()) {
  const currentCycle = getBillingCycleRange(startDay, currentDate);
  // Subtract one day from the start of the current cycle to land in the previous cycle
  const previousCycleDate = new Date(currentCycle.startDate);
  previousCycleDate.setDate(previousCycleDate.getDate() - 1);
  return getBillingCycleRange(startDay, previousCycleDate);
}

/**
 * Calculates the start and end dates for the current calendar year.
 */
export function getYearRange(currentDate = new Date()) {
  const year = currentDate.getFullYear();
  const startDate = new Date(year, 0, 1);
  startDate.setHours(0, 0, 0, 0);
  
  const endDate = new Date(year, 11, 31);
  endDate.setHours(23, 59, 59, 999);
  
  return { startDate, endDate };
}

/**
 * Returns a very wide range to represent "All Time"
 */
export function getAllTimeRange() {
  const startDate = new Date(1970, 0, 1);
  const endDate = new Date(2100, 11, 31);
  return { startDate, endDate };
}
