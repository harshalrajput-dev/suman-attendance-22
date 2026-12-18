export const SCHOOL = 'Suman High School - 22 (English Medium)';
export const PRINCIPAL = 'Shivkumar Siddappa Biradar';

export const CLASS_ORDER = ['9A', '9B', '10A', '10B'];

export const ROLE_PRESETS = [
  { role: 'principal', label: 'Principal', email: 'principal.suman22@gmail.com', name: PRINCIPAL },
  { role: 'operator', label: 'Computer Operator', email: 'operator.suman22@gmail.com', name: 'Computer Operator' },
  { role: 'teacher', label: 'Teacher 9A', email: 'teacher9a.suman22@gmail.com', name: "Jayshree Ma'am", assignedClass: '9A' },
  { role: 'teacher', label: 'Teacher 9B', email: 'teacher9b.suman22@gmail.com', name: "Sejal Ma'am", assignedClass: '9B' },
  { role: 'teacher', label: 'Teacher 10A', email: 'teacher10a.suman22@gmail.com', name: "Shailesh Sir", assignedClass: '10A' },
  { role: 'teacher', label: 'Teacher 10B', email: 'teacher10b.suman22@gmail.com', name: 'Praful Sir', assignedClass: '10B' },
];

export function sortClasses(list = []) {
  return [...list].sort((a, b) => CLASS_ORDER.indexOf(a.className) - CLASS_ORDER.indexOf(b.className));
}

export function sortRolls(nums = []) {
  return [...nums].map(Number).filter((n) => Number.isInteger(n)).sort((a, b) => a - b);
}

// IST time helpers (Asia/Kolkata, UTC+5:30, no DST)
export function getISTNowParts(date = new Date()) {
  const utcMs = date.getTime() + date.getTimezoneOffset() * 60000;
  const ist = new Date(utcMs + 330 * 60000);
  return {
    hours: ist.getHours(),
    minutes: ist.getMinutes(),
    seconds: ist.getSeconds(),
    date: ist,
    isoDate: `${ist.getFullYear()}-${String(ist.getMonth() + 1).padStart(2, '0')}-${String(ist.getDate()).padStart(2, '0')}`,
  };
}

export function isAttendanceWindowOpen(now = new Date()) {
  const { hours, minutes } = getISTNowParts(now);
  return hours > 12 || (hours === 12 && minutes >= 15);
}

export function formatISTTime(now = new Date()) {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(now);
}

export function canView(profile) {
  return !!profile?.role;
}

export function canMarkClass(profile, className, now = new Date()) {
  if (!profile?.role) return false;
  if (profile.role === 'principal') return true;
  const open = isAttendanceWindowOpen(now);
  if (!open) return false;
  if (profile.role === 'operator') return CLASS_ORDER.includes(className);
  if (profile.role === 'teacher') return profile.assignedClass === className && CLASS_ORDER.includes(className);
  return false;
}

export function canSeed(profile, now = new Date()) {
  return profile?.role === 'principal' || (profile?.role === 'operator' && isAttendanceWindowOpen(now));
}

export function roleLabel(profile) {
  if (!profile) return '';
  if (profile.role === 'principal') return 'Principal';
  if (profile.role === 'operator') return 'Computer Operator';
  if (profile.role === 'teacher') return `Teacher ${profile.assignedClass || ''}`.trim();
  return profile.role;
}
