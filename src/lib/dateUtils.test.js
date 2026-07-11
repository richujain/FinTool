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
