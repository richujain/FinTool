import {
  getBillingCycleRange,
  getPreviousBillingCycleRange,
  getYearRange,
  getAllTimeRange,
} from './dateUtils';

describe('getBillingCycleRange', () => {
  // --- Start day 29 ---

  test('startDay=29, currentDate=March 15 2023 (non-leap year, currentDay < startDay): startDate caps to Feb 28 2023 since Feb has only 28 days', () => {
    const { startDate } = getBillingCycleRange(29, new Date(2023, 2, 15));
    expect(startDate.getFullYear()).toBe(2023);
    expect(startDate.getMonth()).toBe(1); // February
    expect(startDate.getDate()).toBe(28); // capped, 2023 is not a leap year
  });

  test('startDay=29, currentDate=March 15 2024 (leap year, currentDay < startDay): startDate is exactly Feb 29 2024, no capping needed', () => {
    const { startDate } = getBillingCycleRange(29, new Date(2024, 2, 15));
    expect(startDate.getFullYear()).toBe(2024);
    expect(startDate.getMonth()).toBe(1); // February
    expect(startDate.getDate()).toBe(29); // Feb 29 exists in a leap year, no capping
  });

  // --- Start day 30 ---

  test('startDay=30, currentDate=April 30 2024 (currentDay >= startDay): cycle starts same-month on day 30', () => {
    const { startDate } = getBillingCycleRange(30, new Date(2024, 3, 30));
    expect(startDate.getFullYear()).toBe(2024);
    expect(startDate.getMonth()).toBe(3); // April
    expect(startDate.getDate()).toBe(30); // April has 30 days, no capping needed
  });

  test('startDay=30, currentDate=March 15 2023 (non-leap year, currentDay < startDay): cycle start caps to Feb 28 2023', () => {
    const { startDate } = getBillingCycleRange(30, new Date(2023, 2, 15));
    expect(startDate.getFullYear()).toBe(2023);
    expect(startDate.getMonth()).toBe(1); // February
    expect(startDate.getDate()).toBe(28); // Feb has no 30th day, capped to last day (non-leap)
  });

  test('startDay=30, currentDate=March 15 2024 (leap year, currentDay < startDay): cycle start caps to Feb 29 2024', () => {
    const { startDate } = getBillingCycleRange(30, new Date(2024, 2, 15));
    expect(startDate.getFullYear()).toBe(2024);
    expect(startDate.getMonth()).toBe(1); // February
    expect(startDate.getDate()).toBe(29); // Feb has no 30th day, capped to last day (leap)
  });

  // --- Start day 31 ---

  test('startDay=31, currentDate=May 15 2023 (30-day month before it, currentDay < startDay): startDate caps to April 30 2023', () => {
    const { startDate } = getBillingCycleRange(31, new Date(2023, 4, 15));
    expect(startDate.getFullYear()).toBe(2023);
    expect(startDate.getMonth()).toBe(3); // April
    expect(startDate.getDate()).toBe(30); // April has only 30 days, capped from 31
  });

  test('startDay=31, currentDate=Feb 15 2023 (non-leap year): startDate is Jan 31 (uncapped) and endDate caps to Feb 27 (Feb 31 -> capped to Feb 28, minus 1 day)', () => {
    const { startDate, endDate } = getBillingCycleRange(31, new Date(2023, 1, 15));
    expect(startDate.getFullYear()).toBe(2023);
    expect(startDate.getMonth()).toBe(0); // January
    expect(startDate.getDate()).toBe(31); // January has 31 days, no cap needed
    expect(endDate.getFullYear()).toBe(2023);
    expect(endDate.getMonth()).toBe(1); // February
    expect(endDate.getDate()).toBe(27); // Feb 31 doesn't exist -> capped to Feb 28 -> minus 1 day
  });

  test('startDay=31, currentDate=Feb 15 2024 (leap year): endDate caps to Feb 28 (Feb 29 minus 1 day)', () => {
    const { startDate, endDate } = getBillingCycleRange(31, new Date(2024, 1, 15));
    expect(startDate.getFullYear()).toBe(2024);
    expect(startDate.getMonth()).toBe(0); // January
    expect(startDate.getDate()).toBe(31); // January has 31 days, no cap needed
    expect(endDate.getFullYear()).toBe(2024);
    expect(endDate.getMonth()).toBe(1); // February
    expect(endDate.getDate()).toBe(28); // Feb 29 (leap) minus 1 day = Feb 28
  });

  // --- Year rollover ---

  test('startDay=15, currentDate=January 10 2024 (currentDay < startDay): cycleStartMonth wraps below 0, landing in December of the PREVIOUS year', () => {
    const { startDate } = getBillingCycleRange(15, new Date(2024, 0, 10));
    expect(startDate.getFullYear()).toBe(2023); // previous year, not 2024
    expect(startDate.getMonth()).toBe(11); // December
    expect(startDate.getDate()).toBe(15);
  });

  test('startDay=15, currentDate=December 20 2023 (currentDay >= startDay, cycle starts in December): cycleEndMonth wraps past 11, landing endDate in January of the NEXT year', () => {
    const { startDate, endDate } = getBillingCycleRange(15, new Date(2023, 11, 20));
    expect(startDate.getFullYear()).toBe(2023);
    expect(startDate.getMonth()).toBe(11); // December
    expect(startDate.getDate()).toBe(15);
    expect(endDate.getFullYear()).toBe(2024); // next year, not 2023
    expect(endDate.getMonth()).toBe(0); // January
    expect(endDate.getDate()).toBe(14); // one day before the 15th
  });

  // --- Time-of-day normalization ---

  test('currentDate with a non-midnight time component: returned startDate is normalized to 00:00:00.000 and endDate to 23:59:59.999, regardless of input time', () => {
    const { startDate, endDate } = getBillingCycleRange(15, new Date(2024, 5, 15, 14, 30, 0));

    expect(startDate.getHours()).toBe(0);
    expect(startDate.getMinutes()).toBe(0);
    expect(startDate.getSeconds()).toBe(0);
    expect(startDate.getMilliseconds()).toBe(0);

    expect(endDate.getHours()).toBe(23);
    expect(endDate.getMinutes()).toBe(59);
    expect(endDate.getSeconds()).toBe(59);
    expect(endDate.getMilliseconds()).toBe(999);
  });
});

describe('getPreviousBillingCycleRange', () => {
  test('previous cycle end date lands exactly one calendar day before the current cycle start date (composition correctness)', () => {
    const currentDate = new Date(2024, 5, 20); // June 20, 2024
    const startDay = 15;

    const currentCycle = getBillingCycleRange(startDay, currentDate);
    const previousCycle = getPreviousBillingCycleRange(startDay, currentDate);

    // Current cycle starts June 15, 2024
    expect(currentCycle.startDate.getFullYear()).toBe(2024);
    expect(currentCycle.startDate.getMonth()).toBe(5); // June
    expect(currentCycle.startDate.getDate()).toBe(15);

    // Previous cycle's endDate is the calendar day immediately before (June 14, 2024)
    expect(previousCycle.endDate.getFullYear()).toBe(currentCycle.startDate.getFullYear());
    expect(previousCycle.endDate.getMonth()).toBe(currentCycle.startDate.getMonth());
    expect(previousCycle.endDate.getDate()).toBe(currentCycle.startDate.getDate() - 1);
  });

  test('startDay=31, currentDate=March 15 2023: capping logic still holds correctly when composed through getPreviousBillingCycleRange\'s extra date-arithmetic step', () => {
    const previousCycle = getPreviousBillingCycleRange(31, new Date(2023, 2, 15));

    // Mirrors the startDay=31/Feb-2023 case: previous cycle starts Jan 31 (uncapped)
    // and ends Feb 27 (Feb 31 doesn't exist -> capped to Feb 28 -> minus 1 day)
    expect(previousCycle.startDate.getFullYear()).toBe(2023);
    expect(previousCycle.startDate.getMonth()).toBe(0); // January
    expect(previousCycle.startDate.getDate()).toBe(31);

    expect(previousCycle.endDate.getFullYear()).toBe(2023);
    expect(previousCycle.endDate.getMonth()).toBe(1); // February
    expect(previousCycle.endDate.getDate()).toBe(27);
  });
});

describe('getYearRange', () => {
  test('getYearRange with an explicit currentDate in 2024 returns Jan 1 00:00:00.000 through Dec 31 23:59:59.999 of that year', () => {
    const { startDate, endDate } = getYearRange(new Date(2024, 5, 15));

    expect(startDate.getFullYear()).toBe(2024);
    expect(startDate.getMonth()).toBe(0); // January
    expect(startDate.getDate()).toBe(1);
    expect(startDate.getHours()).toBe(0);
    expect(startDate.getMinutes()).toBe(0);
    expect(startDate.getSeconds()).toBe(0);
    expect(startDate.getMilliseconds()).toBe(0);

    expect(endDate.getFullYear()).toBe(2024);
    expect(endDate.getMonth()).toBe(11); // December
    expect(endDate.getDate()).toBe(31);
    expect(endDate.getHours()).toBe(23);
    expect(endDate.getMinutes()).toBe(59);
    expect(endDate.getSeconds()).toBe(59);
    expect(endDate.getMilliseconds()).toBe(999);
  });

  test('getYearRange with an explicit currentDate in 2023 returns the 2023 calendar year range, proving the year is derived from the argument, not hardcoded', () => {
    const { startDate, endDate } = getYearRange(new Date(2023, 0, 1));

    expect(startDate.getFullYear()).toBe(2023);
    expect(startDate.getMonth()).toBe(0);
    expect(startDate.getDate()).toBe(1);

    expect(endDate.getFullYear()).toBe(2023);
    expect(endDate.getMonth()).toBe(11);
    expect(endDate.getDate()).toBe(31);
  });
});

describe('getAllTimeRange', () => {
  test('getAllTimeRange returns a fixed range from Jan 1 1970 through Dec 31 2100, independent of any input', () => {
    const { startDate, endDate } = getAllTimeRange();

    expect(startDate).toEqual(new Date(1970, 0, 1));
    expect(endDate).toEqual(new Date(2100, 11, 31));
  });
});
