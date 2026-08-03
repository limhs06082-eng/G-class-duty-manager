/**
 * Utility module for Korean Standard Time (KST, UTC+9) date operations
 * and date string formatting to ensure consistent date calculations.
 */

export function getTodayKSTString(): string {
  const now = new Date();
  // Offset KST is UTC+9
  const utc = now.getTime() + now.getTimezoneOffset() * 60000;
  const kst = new Date(utc + 9 * 3600000);
  const year = kst.getFullYear();
  const month = String(kst.getMonth() + 1).padStart(2, '0');
  const day = String(kst.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getKSTDateTimeString(date?: Date | string): string {
  const d = date ? new Date(date) : new Date();
  const utc = d.getTime() + d.getTimezoneOffset() * 60000;
  const kst = new Date(utc + 9 * 3600000);
  const year = kst.getFullYear();
  const month = String(kst.getMonth() + 1).padStart(2, '0');
  const day = String(kst.getDate()).padStart(2, '0');
  const hours = String(kst.getHours()).padStart(2, '0');
  const minutes = String(kst.getMinutes()).padStart(2, '0');
  const seconds = String(kst.getSeconds()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

export function parseKSTDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

export function formatDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const WEEKDAYS_KO = ['일', '월', '화', '수', '목', '금', '토'];

export function getKoreanDayOfWeek(dateStrOrObj: string | Date): string {
  const d = typeof dateStrOrObj === 'string' ? parseKSTDate(dateStrOrObj) : dateStrOrObj;
  return WEEKDAYS_KO[d.getDay()] || '월';
}

export function formatKoreanDate(dateStr: string): string {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return dateStr;
  const d = new Date(year, month - 1, day);
  const dayOfWeek = WEEKDAYS_KO[d.getDay()] || '';
  return `${year}년 ${month}월 ${day}일 (${dayOfWeek})`;
}

export function formatKoreanDateTime(isoOrDateStr: string): string {
  if (!isoOrDateStr) return '';
  const d = new Date(isoOrDateStr);
  if (isNaN(d.getTime())) return isoOrDateStr;
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  const day = d.getDate();
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${year}년 ${month}월 ${day}일 ${hours}:${minutes}`;
}

export function getStartOfWeek(date: Date = new Date(), startDay = 1): Date {
  const d = new Date(date);
  const day = d.getDay(); // 0=일, 1=월, ...
  const diff = (day < startDay ? day + 7 : day) - startDay;
  d.setDate(d.getDate() - diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function getWeekPeriodLabel(startDateStr: string): string {
  if (!startDateStr) return '1주차';
  const [year, month, day] = startDateStr.split('-').map(Number);
  if (!year || !month || !day) return startDateStr;
  const firstDayOfMonth = new Date(year, month - 1, 1);
  const weekNum = Math.ceil((day + firstDayOfMonth.getDay()) / 7);
  return `${year}년 ${month}월 ${weekNum}주차`;
}

export function isDateInRange(targetDateStr: string, startDateStr: string, endDateStr: string): boolean {
  if (!targetDateStr || !startDateStr || !endDateStr) return false;
  return targetDateStr >= startDateStr && targetDateStr <= endDateStr;
}

export function isSameKSTDate(d1Str: string, d2Str: string): boolean {
  if (!d1Str || !d2Str) return false;
  return d1Str.slice(0, 10) === d2Str.slice(0, 10);
}
