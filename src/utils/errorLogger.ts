/**
 * Local Privacy-Safe Error Logger.
 * Records runtime and storage errors without personal student data.
 * Keeps max 50 recent entries in LocalStorage.
 */

export interface ErrorLogEntry {
  id: string;
  timestamp: string;
  type: string;
  screen: string;
  action: string;
  message: string;
  appVersion: string;
  dataVersion: number;
}

const ERROR_LOGS_KEY = 'class_duty_manager_error_logs_v2';
const MAX_LOGS = 50;

/**
 * Sanitizes an error message to remove student/person names or private details.
 */
function sanitizeMessage(msg: string): string {
  if (!msg) return '알 수 없는 오류';
  // Strip potential student names or specific quotes
  return msg.replace(/['"]([^'"]+)['"]/g, "'***'");
}

export function logError(
  type: string,
  screen: string,
  action: string,
  error: any,
  dataVersion = 2
): void {
  try {
    const rawLogs = localStorage.getItem(ERROR_LOGS_KEY);
    const logs: ErrorLogEntry[] = rawLogs ? JSON.parse(rawLogs) : [];

    const rawMsg = typeof error === 'string' ? error : error?.message || String(error);
    const entry: ErrorLogEntry = {
      id: `err-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      timestamp: new Date().toISOString(),
      type,
      screen,
      action,
      message: sanitizeMessage(rawMsg),
      appVersion: '2.0.0',
      dataVersion,
    };

    const updatedLogs = [entry, ...logs].slice(0, MAX_LOGS);
    localStorage.setItem(ERROR_LOGS_KEY, JSON.stringify(updatedLogs));
  } catch (e) {
    console.error('Failed to write error log:', e);
  }
}

export function getErrorLogs(): ErrorLogEntry[] {
  try {
    const rawLogs = localStorage.getItem(ERROR_LOGS_KEY);
    return rawLogs ? JSON.parse(rawLogs) : [];
  } catch (e) {
    return [];
  }
}

export function clearErrorLogs(): void {
  try {
    localStorage.removeItem(ERROR_LOGS_KEY);
  } catch (e) {
    console.error('Failed to clear error logs:', e);
  }
}

export function copyErrorLogsToClipboard(): boolean {
  try {
    const logs = getErrorLogs();
    const formatted = JSON.stringify(logs, null, 2);
    navigator.clipboard.writeText(formatted);
    return true;
  } catch (e) {
    return false;
  }
}
