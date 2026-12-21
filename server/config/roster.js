export const CLASS_DEFS = [
  { className: "9A", teacherName: "Jayshree Ma'am", boys: 32, girls: 33, total: 71, order: 1 },
  { className: "9B", teacherName: "Sejal Ma'am", boys: 33, girls: 35, total: 70, order: 2 },
  { className: "10A", teacherName: "Shailesh Sir", boys: 25, girls: 27, total: 53, order: 3 },
  { className: "10B", teacherName: "Praful Sir", boys: 33, girls: 25, total: 59, order: 4 },
];

const LEFT_ROLLS = Object.freeze({
  "9A": new Set([10, 28, 36, 46, 48, 69]),
  "9B": new Set([10, 57]),
  "10A": new Set([14]),
  "10B": new Set([48]),
});

const ROSTER_NAMES = Object.freeze({
  "9A": Object.freeze({
    71: "HITESHWARI VASANT JAGTAP",
  }),
});

export function isLeftRoll(className, rollNumber) {
  return Boolean(LEFT_ROLLS[className]?.has(Number(rollNumber)));
}

export function getRosterName(className, rollNumber) {
  if (isLeftRoll(className, rollNumber)) return "";
  return ROSTER_NAMES[className]?.[Number(rollNumber)] || "";
}

export function getActiveTotal(className, total) {
  const leftCount = LEFT_ROLLS[className]?.size || 0;
  return Math.max(Number(total || 0) - leftCount, 0);
}

export function getClassDef(className) {
  return CLASS_DEFS.find((c) => c.className === className) || null;
}
