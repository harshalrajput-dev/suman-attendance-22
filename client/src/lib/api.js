import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  setDoc,
  updateDoc,
  writeBatch,
  serverTimestamp,
} from "firebase/firestore";
import { db, auth } from "../firebase.js";
import { canMarkClass, isAttendanceWindowOpen, sortClasses, sortRolls } from "./authRules.js";

const ALLOWED_ROLES = new Set(["principal", "operator", "teacher"]);

const CLASS_ROSTERS = Object.freeze({
  "9A": Object.freeze({
    1: "AADARSH RAVINDRAKUMAR SINGH",
    2: "AANANDKUMAR RAJKUMAR CHOUDHARI",
    3: "ADITYACHARAN MADHU KETAM",
    4: "AKHIL SAMBARAJU VADICHERLA",
    5: "ANKIT ANIL SAHANI",
    6: "ANKUR GANESH MISHRA",
    7: "ARYAN GOVINDKUMAR RAJAK",
    8: "ASHISH NANDANBHAI THAKOR",
    9: "AYUSH RAKESH PAL",
    10: "LEFT",
    11: "DIPAK SUNILBHAI BOKDE",
    12: "DRAVYA RAMESHBHAI KIKANI",
    13: "HARDIK NARAYAN PRAJAPAT",
    14: "HARISH RAJU ANDE",
    15: "JIGNESH DURGESH MISHRA",
    16: "KRISH SANTOSH YADAV",
    17: "KULDIP CHANDANSINGH CHAUHAN",
    18: "NIHAL VINOD PAUNIKAR",
    19: "RAVIKISHAN DHARMENDRABHAI PANDEY",
    20: "RITESH SAGAR CHEPURI",
    21: "RUDRA NITIN CHAUDHARI",
    22: "SAMANT SHESHADRI SANDUPATLA",
    23: "SARTHAK YOGESH MISHRA",
    24: "SHIVAMKUMAR ARVIND RAY",
    25: "SHIVAMKUMAR JITENDRAPRASAD GUPTA",
    26: "SHUBHAMKUMAR SUBHASHKUMAR SINGH",
    27: "SHYAMSUNDAR JOGENDAR SINGH",
    28: "LEFT",
    29: "SUMANTKUMAR SUNILKUMAR KUSHWAHA",
    30: "SUMIT KUMAR JAYESHBHAI JADHAV",
    31: "TARUN GUDDUBHAI KANOJIYA",
    32: "VANSH HIMMATBHAI PARMAR",
    33: "VIGNESH SHANKAR KOMPELLI",
    34: "VIVEK HRISHIKESH TIWARI",
    35: "AVANTHIKA SRINU PENDAM",
    36: "LEFT",
    37: "BHUMI NANDANBHAI THAKUR",
    38: "BHUMIKA PRADIPSINH DAYMA",
    39: "DEVANSHI VINODBHAI IGE",
    40: "DHRUVIKA SURESHKUMAR PRAJAPATI",
    41: "GUNGUN SANJAY PANDEY",
    42: "JANVI LAXMANBHAI CHAUDHARI",
    43: "JARINA ISTAKARALAM ANSARI",
    44: "JYOTHSANA SATISH GOURI",
    45: "KHUSHITAKUNWAR ISWARSINGH RANAWAT",
    46: "KIRTI PRABHAKAR ENAGANDULA",
    47: "KRUTIKA ARUNKUMAR GUMADAVELLI",
    48: "LEFT",
    49: "NEELAM PANNELAL YADAV",
    50: "POOJA ALOK THAKUR",
    51: "PRIYANSHI MUKESHBHAI MAKWANA",
    52: "PURVI MOHNISH ANBHORE",
    53: "RIMZIM SANJAYBHAI PANDEY",
    54: "RISHIKA SATYAPRAKASH GUPTA",
    55: "RIYA MUKESHBHAI PRAJAPATI",
    56: "RIYA RAJENDRAPRASAD PAL",
    57: "SANGITA MANGUSINH KHARWAD",
    58: "SANJANA SHAILESH CHAURASIYA",
    59: "SAPANA BHOORDAS VAISHNAV",
    60: "SEJAL DASHRATH PAL",
    61: "SHAGUN RAHUL PANDEY",
    62: "SHREYA RAMESH ADIGOPPULA",
    63: "SHRUTI ASHOK KUSMA",
    64: "SINDHU VIJAYKUMAR GONE",
    65: "SONAKSHI SAMADHAN GAWAI",
    66: "SUPRIYAKUMARI MANISHKUMAR PANDEY",
    67: "TAPASVI SANJAYBHAI ASODARIYA",
    68: "VARSHINI NAGRAJ KODAM",
    69: "LEFT",
    70: "YAMUNA BABU GIRIGEL",
  }),
  "9B": Object.freeze({
    1: "ADITYA KALAKHRAJ KORI",
    2: "ADITYA YOGENDRA PRASAD YADAV",
    3: "AKASH RAJARAM PRAJAPATI",
    4: "ANIL HARJIRAM KALAL",
    5: "ARNAV MANISH PITHAWE",
    6: "ATHARVA SHAILESHKUMAR BAVISKAR",
    7: "AYUSH TRIPURARI KAUSHAL",
    8: "CHETAN SANDEEPKUMAR PUROHIT",
    9: "DENEEL MUKESHBHAI PATEL",
    10: "LEFT",
    11: "DHARMESH BHATU ZALASE",
    12: "DHAWAL KAILASHBHAI KHATIK",
    13: "DHRUV HEMANT JADAV",
    14: "DISHANT SANDEEP BAGUL",
    15: "KUNJ NITESH DUNGRANI",
    16: "GAGAN MAHESH PRAJAPATI",
    17: "HARIOM RAJ DUBEY",
    18: "HIMANSHU SURESH KHATIK",
    19: "JENISH ALPESHBHAI AHIR",
    20: "JIGAR RAKESHBHAI JAIN",
    21: "KHUSHAL GAJENDRA SINGH",
    22: "KRISHNARAJ YASHPAL SINGH JADAV",
    23: "MANTHAN SUNIL CHAUDHARI",
    24: "MEET VIJAY PRAJAPATI",
    25: "NIKET BRIJESH TIWARI",
    26: "OM DIPAK SALI",
    27: "PRIYANSHU ANANDSINGH YADAV",
    28: "RAKESH PRAKASH SAW",
    29: "RISHABH JAYPRAKASH TIWARI",
    30: "RUDRA DIGAMBAR SHINDE",
    31: "SASHWAT GHANSHYAM BHAI CHAVDA",
    32: "SHASHIKANT CHANDAN NAVIK",
    33: "SHIWANK RAMBAHADU CHAUHAN",
    34: "VASHUDEV DHARMENDRA MISHRA",
    35: "ANUSHKA RAKESH SINGH",
    36: "ASWITA SHRINIVAS AADEPU",
    37: "BHAVYA MANISHBHAI TAILOR",
    38: "BLESSY SRINIVAS GAJULA",
    39: "DAKSHA DNYANESHWAR BAGLE",
    40: "JIYA DHIRAJKUMAR MALI",
    41: "KANWAR KHUSBOO GAJENDRA RAJPUT",
    42: "KHUSHBU RAVINDRASINGH SINGH",
    43: "KHUSHIKUMARI PRADEEP CHAUDHARY",
    44: "KRUTIKA DEVIDAS MAHAJAN",
    45: "LAVINA DINESHKUMAR JOSHI",
    46: "MAHESHWARI SANJAYBHAI TALSANIYA",
    47: "MONIKA PRAKASH SAW",
    48: "NAVNEETA DASHRATH YELE",
    49: "NEHA RAVI JAKKULA",
    50: "NEHA SANJAYBHAI PANDEY",
    51: "PALAK VINODBHAI RATHOD",
    52: "PRAGYA JITENDRA GUPTA",
    53: "PRATIGYA MUKESHKUMAR PANDEY",
    54: "PRAVALIKA BALAJI ANABATTULA",
    55: "PRINCYKUMARI SUDHIR SAV",
    56: "PRIYANSHIKUMARI ANIL KUSHWAHA",
    57: "LEFT",
    58: "RIYA ANIL SAHANI",
    59: "SAKSHIKUMARI RABBU YADAV",
    60: "SAVAYANTIKA ARUNBHAI BISWAS",
    61: "SHAKSHI DEVIPRASAD JAISWAL",
    62: "SHRADDHA JAYPRAKASH TIWARI",
    63: "SHRIJA RAJU THUMMA",
    64: "SIDHI MUNA SWAIN",
    65: "SIMARAN UMESH BHAGAT",
    66: "SONAL DEVNARAYAN SAHU",
    67: "TEERZA SHARDULBHAI MOR",
    68: "VAIDIKA DASHARATSINGH RAJPUROHIT",
    69: "VAISHNAVI PRANEETH MANIKONDA",
    70: "YASHI GOVINDBHAI PAL",
  }),
  "10A": Object.freeze({
    1: "AAYUSH DEVIDAS MAHAJAN",
    2: "ADITYAKUMAR SANTOSH CHOUDHARI",
    3: "ANISHKUMAR RAVIKUMAR PRAJAPATI",
    4: "ANSHKUMAR ASHOKKUMAR RAJPUT",
    5: "ARYAN DIPAKBHAI MAHTO",
    6: "DHRUVANSINGH PRADIPSINGH DAYMA",
    7: "DIVYESH JENTIBHAI RUDAKIYA",
    8: "DIVYESH RAMJIBHAI SAVLIYA",
    9: "GANESHKUMAR RAJU ANDE",
    10: "HARISH PANDU GUNDU",
    11: "HARSHA SHESHADRI SANDUPATLA",
    12: "HARSHVARDHAN NARAYAN DASARI",
    13: "KARTIK NILESH PATIL",
    14: "KHUSHAL SHAILESHBHAI JOTANIYA",
    15: "KRUPAL KHUSHALSINGH RAJPUROHIT",
    16: "MANISH BHOORDAS VAISHNAV",
    17: "PIYUSH AMBUJKUMAR YADAV",
    18: "PRINCE VIJAY GUPTA",
    19: "RAJ RAJKUMAR VISHWAKARMA",
    20: "RAZI RASHID MOHAMMAD",
    21: "SHIVA LAXMAN PAMU",
    22: "SHRAVAN RAMESH KARAMPURI",
    23: "SRAVANKUMAR KRISHNAMURTHI VATNALA",
    24: "SUDEEP RAMASHANKAR CHAURASIYA",
    25: "SUSHANT ARUN GUMADAVALI",
    26: "TUSHAR DIPAK SAINDANE",
    27: "AKSHAYA BALRAJ GAJAM",
    28: "ANKITA ANIL MAHTO",
    29: "DHARNI RAVIBHAI AELLE",
    30: "DIVYA ASHISHKUMAR GUPTA",
    31: "DIVYA SATISH GOURI",
    32: "FALGUNI SANJAYBHAI VEKARIYA",
    33: "GARIMA SHRINAVEENKUMAR VERMA",
    34: "KALYANI RAVI EPPALAPALLI",
    35: "KHUSHI RAJENDRABHAI PAL",
    36: "KIRAN BHIMRAM HARIJAN",
    37: "MUSKANKUMARI JITENDER CHOUDHARY",
    38: "NANDANIKUMARI JITENDER CHOUDHARY",
    39: "NIKITA ARVINDBHAI BALDANIYA",
    40: "PAVANI YAKANNA ADEPU",
    41: "PRIYANKA ANILRAM RAM",
    42: "PURVA KANAKBHAI KANANI",
    43: "RENCY KALPESHBHAI VAGHASIYA",
    44: "SAHITHYA RAJU PASHIKANTI",
    45: "SAKSHI UPENDAR DEVARASHETTY",
    46: "SAKSHIKUMARI PANKAJBHAI RAI",
    47: "SHRISTIKUMARI SUDHIR MANDAL",
    48: "SHRUTI SANDIP KAKADE",
    49: "SIDDHI AMITSINGH SINGH",
    50: "TULSI ASHOK KUSUMA",
    51: "VAIBHAVI VIPULKUMAR DARJI",
    52: "VAISHNAVI PRAVIN VADDEPALLI",
    53: "VISHVA MANOJBHAI GADHIYA",
  }),
  "10B": Object.freeze({
    1: "AADARSHKUMAR JAYKUMAR SAW",
    2: "AASHISH YOGESHBHAI PATIL",
    3: "AAYUSH VINOD YADAV",
    4: "ARJUN SANTOSH MODI",
    5: "BHARATKUMAR RAMESHBHAI CHAWDA",
    6: "BHAVANTEJA BALARAJU VANNAM",
    7: "DIWANSHU DAYASHANKAR GUPTA",
    8: "HARSHAL HIRALAL SONAR",
    9: "HARSHIT DEVNARAYAN SEN",
    10: "HET MAHESHBHAI SATODIYA",
    11: "JATIN SURAJ PATIL",
    12: "KRANTHIKUMAR VEERANNA CHELLA",
    13: "KRISHNAKUMAR ANIL MANDAL",
    14: "MAYANK SANJAY KUMBHARE",
    15: "MITESH MALIKARJUN ENNAM",
    16: "NAVEENKUMAR SANTOSH BASAN",
    17: "PRANAV HEMRAJ KHALANE",
    18: "PRIYANSHU GULAB KANOJIYA",
    19: "PRUTHVI GOPALBHAI CHAUHAN",
    20: "RAHUL RAVI EPPALAPALLI",
    21: "RAHUL VINODBHAI EEGE",
    22: "ROHIT SANTHOSHBHAI SIRIGADDE",
    23: "SACHIN TRIYOGI PANDEY",
    24: "SATYAM PHOOLCHANDRA SAROJ",
    25: "SHANI RAMVEER BAGHEL",
    26: "SHIVAM KAMLESHKUMAR KANNAUJIYA",
    27: "SIDDHARTH KAMLESH PASUNURI",
    28: "SIDDHESHSINGH AMITSINGH SINGH",
    29: "SOHAM GOPALBHAI CHOUDHARY",
    30: "SHUBHAM RAJESH CHAUDHARI",
    31: "SUNNY CHANDRABHUSHAN GAUD",
    32: "TANMAY DEEPAK JADAV",
    33: "YASH SANJAY SONI",
    34: "AKSHAYA SUNIL KONDLE",
    35: "ANSHIKA BADRIVISHAL TIWARI",
    36: "ASMITAKUMARI AJAY CHAUDHARI",
    37: "BHOOMI RAMESH TIWARI",
    38: "DHYANI HIREN TAILOR",
    39: "DIKSHITA SURESHBHAI PUROHIT",
    40: "JANAVI PRASAD PAGADALA",
    41: "JYOTI SANJU PASWAN",
    42: "KAJAL RANJIT BHAGAT",
    43: "KOMAL MAHENDRA PRAJAPATI",
    44: "LAXMI RAJU CHAUHAN",
    45: "MAHEK KRISHNA PAL",
    46: "NANDANI DHARMENDRA MISHRA",
    47: "NENSI MAHESHBHAI JAVARE",
    48: "LEFT",
    49: "PRANAVI NAGESH PITTA",
    50: "PRATIGYA MANISH PANDEY",
    51: "PUSHPA PRAKASH MITTA",
    52: "REEMA DAYASHANKAR CHAUDHARI",
    53: "RIYA KESHRIPRASAD YADAV",
    54: "ROSHANI NARAYAN KUMBHARE",
    55: "SHRUTI ARVINDJI PASVAN",
    56: "SMITHA SAMPATH KONGA",
    57: "USHASRI JANARDHAN CHINDAM",
    58: "YASHIKA RAHULBHAI CHAUDHARI",
    59: "ZENSI PRAFULBHAI KHUNT",
  }),
});

export const CLASS_DEFS = [
  { className: "9A", teacherName: "Jayshree Ma'am", boys: 32, girls: 33, total: 70, order: 1 },
  { className: "9B", teacherName: "Sejal Ma'am", boys: 33, girls: 35, total: 70, order: 2 },
  { className: "10A", teacherName: "Shailesh Sir", boys: 25, girls: 27, total: 53, order: 3 },
  { className: "10B", teacherName: "Praful Sir", boys: 33, girls: 25, total: 59, order: 4 },
];

export function isLeftRoll(className, rollNumber) {
  return CLASS_ROSTERS[className]?.[Number(rollNumber)] === "LEFT";
}

export function getRosterName(className, rollNumber) {
  const name = CLASS_ROSTERS[className]?.[Number(rollNumber)];
  return name && name !== "LEFT" ? name : "";
}

export function isLeftStudent(student) {
  return Boolean(
    student?.left ||
      student?.isLeft ||
      student?.status === "left" ||
      isLeftRoll(student?.className, student?.rollNumber)
  );
}

export function getLeftRolls(classInfo) {
  if (!classInfo) return [];
  const left = [];
  for (let roll = 1; roll <= Number(classInfo.total || 0); roll++) {
    if (isLeftRoll(classInfo.className, roll)) left.push(roll);
  }
  return left;
}

export function getActiveTotal(classInfo) {
  if (!classInfo) return 0;
  const total = Number(classInfo.total || 0);
  return total - getLeftRolls(classInfo).length;
}

export function getActiveRolls(classInfo) {
  if (!classInfo) return [];
  const rolls = [];
  for (let roll = 1; roll <= Number(classInfo.total || 0); roll++) {
    if (!isLeftRoll(classInfo.className, roll)) rolls.push(roll);
  }
  return rolls;
}

export function formatStudentLabel(className, rollNumber, name) {
  const roll = Number(rollNumber);
  if (isLeftRoll(className, roll)) return `${roll} - LEFT`;
  const savedName = String(name || getRosterName(className, roll) || "").trim();
  return savedName ? `${roll} - ${savedName}` : `${roll}`;
}

export function formatAbsentRolls(className, rolls = [], students = []) {
  const nameByRoll = new Map(
    (Array.isArray(students) ? students : []).map((s) => [Number(s.rollNumber), s.name])
  );
  const formatted = sortRolls(rolls).map((roll) => formatStudentLabel(className, roll, nameByRoll.get(roll)));
  return formatted.length ? formatted.join(", ") : "None";
}

export function formatLeftRolls(classInfo) {
  return getLeftRolls(classInfo).map((roll) => formatStudentLabel(classInfo.className, roll)).join(", ");
}

export function formatLeftRollNumbers(classInfo) {
  return getLeftRolls(classInfo).join(", ");
}

export function buildWhatsAppReport({ date, classes = [], attendanceByClass = {}, rosters = {}, school = "Suman High School - 22 (English Medium)", principal = "Shivkumar Siddappa Biradar", academicYear = "2026-27" }) {
  const lines = [];
  lines.push(`*${school}*`);
  lines.push(`Principal: ${principal}`);
  lines.push(`Date: ${formatDateLong(date)}`);
  lines.push(`Academic Year: ${academicYear}`);
  lines.push("");
  lines.push("*Daily Attendance Report*");
  lines.push("--------------------------------");
  let totalPresent = 0;
  let totalAbsent = 0;
  let totalStudents = 0;
  let markedCount = 0;
  for (const c of sortClasses(classes)) {
    const rec = attendanceByClass[c.className];
    const activeTotal = getActiveTotal(c);
    lines.push("");
    lines.push(`*${c.className}* (${c.teacherName})`);
    if (rec) {
      markedCount++;
      totalPresent += rec.presentCount || 0;
      totalAbsent += rec.absentCount || 0;
      totalStudents += rec.totalStudents ?? activeTotal;
      lines.push(`Present: ${rec.presentCount}/${rec.totalStudents} | Absent: ${rec.absentCount}`);
      lines.push("Absent Roll No & Name:");
      const absent = sortRolls(rec.absentRollNumbers || []);
      if (absent.length > 0) {
        for (const roll of absent) {
          const name = (rosters[c.className] || []).find((s) => Number(s.rollNumber) === Number(roll))?.name;
          lines.push(`• ${formatStudentLabel(c.className, roll, name)}`);
        }
      } else {
        lines.push("None");
      }
    } else {
      totalStudents += activeTotal;
      lines.push(`Present: -/${activeTotal} | Absent: -`);
      lines.push("Absent Roll No & Name:");
      lines.push("Attendance not marked yet");
    }
    const leftNums = formatLeftRollNumbers(getClassDef(c.className) || c);
    if (leftNums) lines.push(`Left (not counted): ${leftNums}`);
  }
  lines.push("");
  lines.push("--------------------------------");
  lines.push("*Grand Summary*");
  lines.push(`Classes Marked: ${markedCount}/${classes.length || 4}`);
  lines.push(`Present: ${totalPresent}/${totalStudents}`);
  lines.push(`Absent: ${totalAbsent}`);
  lines.push("");
  lines.push("_Sent via Smart Attendance System_");
  return lines.join("\n");
}

export function getClassDef(className) {
  return CLASS_DEFS.find((c) => c.className === className) || null;
}

function studentDocId(className, rollNumber) {
  return `${className}_${rollNumber}`;
}

function attendanceDocId(date, className) {
  return `${date}_${className}`;
}

function expectedStudentData(className, rollNumber, includeGender = false) {
  const data = {
    className,
    rollNumber,
    name: getRosterName(className, rollNumber),
  };
  if (includeGender) data.gender = "";
  const left = isLeftRoll(className, rollNumber);
  data.left = left;
  data.isLeft = left;
  data.status = left ? "left" : "active";
  if (left) data.name = "";
  return data;
}

function needsStudentSync(className, data) {
  if (!data) return true;
  const expected = expectedStudentData(className, Number(data.rollNumber));
  if (data.className !== className || Number(data.rollNumber) !== expected.rollNumber) return true;
  return (
    (data.name || "") !== expected.name ||
    Boolean(data.left) !== expected.left ||
    Boolean(data.isLeft) !== expected.isLeft ||
    (data.status || "") !== expected.status
  );
}

async function syncStudents(className) {
  const classInfo = getClassDef(className);
  const snap = await getDocs(query(collection(db, "students"), where("className", "==", className)));
  const existing = new Map(snap.docs.map((d) => [d.id, d.data()]));
  const batch = writeBatch(db);
  let changed = 0;
  for (let roll = 1; roll <= Number(classInfo.total); roll++) {
    const id = studentDocId(className, roll);
    const current = existing.get(id);
    if (!needsStudentSync(className, current)) continue;
    batch.set(doc(db, "students", id), expectedStudentData(className, roll, !current), { merge: true });
    changed++;
  }
  if (changed) await batch.commit();
  return { changed, existing };
}

function normalizeStudent(d, className) {
  const data = d.data ? d.data() : d;
  const rollNumber = Number(data.rollNumber) || Number(String(d.id || "").split("_").pop()) || 0;
  const left = isLeftStudent({
    ...data,
    className: data.className || className,
    rollNumber,
  });
  const rosterName = getRosterName(className, rollNumber);
  return {
    id: d.id || data.id || studentDocId(className, rollNumber),
    ...data,
    _id: d.id || data.id || studentDocId(className, rollNumber),
    className: data.className || className,
    rollNumber,
    name: left ? "" : rosterName || data.name || "",
    gender: data.gender || "",
    left,
    isLeft: left,
    status: left ? "left" : "active",
  };
}

function completeRoster(className, students) {
  const classInfo = getClassDef(className);
  if (!classInfo) return students;
  const byRoll = new Map(students.map((s) => [Number(s.rollNumber), s]));
  const completed = [];
  for (let roll = 1; roll <= Number(classInfo.total); roll++) {
    const student = byRoll.get(roll);
    if (student) {
      completed.push(student);
      continue;
    }
    const data = expectedStudentData(className, roll, true);
    completed.push(normalizeStudent({ id: studentDocId(className, roll), ...data }, className));
  }
  return completed;
}

function normalizeAttendanceRecord(data) {
  const classInfo = getClassDef(data.className);
  const absentRollNumbers = sortRolls(data.absentRollNumbers || []).filter(
    (roll) => !isLeftRoll(data.className, roll)
  );
  const totalStudents = classInfo ? getActiveTotal(classInfo) : Number(data.totalStudents || 0);
  return {
    ...data,
    absentRollNumbers,
    totalStudents,
    presentCount: Math.max(totalStudents - absentRollNumbers.length, 0),
    absentCount: absentRollNumbers.length,
  };
}

export function todayISO() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function formatDateLong(iso) {
  if (!iso) return "";
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function formatDateShort(iso) {
  if (!iso) return "";
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

async function waitForAuthUser() {
  if (auth.currentUser) return auth.currentUser;
  if (typeof auth.authStateReady === "function") {
    await auth.authStateReady();
    return auth.currentUser;
  }
  // Fallback for older SDKs: poll briefly while auth initializes.
  for (let i = 0; i < 20; i++) {
    if (auth.currentUser) return auth.currentUser;
    await new Promise((r) => setTimeout(r, 100));
  }
  return auth.currentUser;
}

async function requireAuthContext(profile) {
  const user = await waitForAuthUser();
  if (!user) throw new Error("Not authenticated. Please log in again.");
  const token = await user.getIdToken();
  let resolvedProfile = profile;
  if (!resolvedProfile) {
    const snap = await getDoc(doc(db, "users", user.uid));
    if (snap.exists()) {
      const data = snap.data() || {};
      resolvedProfile = {
        uid: user.uid,
        email: user.email || data.email || "",
        role: data.role || "",
        assignedClass: data.assignedClass || null,
        name: data.name || "",
      };
    }
  }
  if (!resolvedProfile) throw new Error("Not authenticated. Please log in again.");
  if (!ALLOWED_ROLES.has(resolvedProfile.role)) throw new Error("Not authorized for this account.");
  return { user, token, profile: resolvedProfile };
}

export async function getAuthHeaders() {
  const user = await waitForAuthUser();
  if (!user) throw new Error("Not authenticated. Please log in again.");
  const token = await user.getIdToken();
  return { Authorization: `Bearer ${token}` };
}

export async function seedDatabase({ force = false, profile = null } = {}) {
  const { profile: activeProfile } = await requireAuthContext(profile);
  if (activeProfile.role !== "principal" && activeProfile.role !== "operator") {
    throw new Error("Only Principal/Computer Operator can seed data.");
  }
  let changed = 0;
  for (const cls of CLASS_DEFS) {
    const result = await syncStudents(cls.className);
    changed += result.changed;
  }
  if (!changed) {
    return { seeded: false, message: "Database already seeded and up to date." };
  }
  return { seeded: true, message: `Seeded/updated ${changed} student records across ${CLASS_DEFS.length} classes.` };
}

export async function ensureSeeded(profile = null) {
  return seedDatabase({ force: false, profile });
}

export const api = {
  getClasses: async () => {
    return sortClasses(CLASS_DEFS.map((c) => ({ ...c })));
  },

  getStudents: async (className) => {
    await requireAuthContext();
    const classInfo = getClassDef(className);
    if (!classInfo) throw new Error("Class not found");

    let students = [];
    try {
      await syncStudents(className);
      const snap = await getDocs(query(collection(db, "students"), where("className", "==", className)));
      students = snap.docs.map((d) => normalizeStudent(d, className));
    } catch (err) {
      console.warn("Auto-seed blocked by rules (view-only access):", err?.message || err);
      const snap = await getDocs(query(collection(db, "students"), where("className", "==", className)));
      students = snap.docs.map((d) => normalizeStudent(d, className));
    }

    students = completeRoster(className, students);
    students.sort((a, b) => Number(a.rollNumber) - Number(b.rollNumber));
    return { classInfo, students };
  },

  getAllStudents: async () => {
    await requireAuthContext();
    const byClass = {};
    const snap = (await getDocs(collection(db, "students"))).docs;
    const grouped = new Map(CLASS_DEFS.map((cls) => [cls.className, []]));
    for (const d of snap) {
      const data = d.data();
      const className = data.className || String(d.id).split("_")[0];
      if (!grouped.has(className)) continue;
      grouped.get(className).push(normalizeStudent(d, className));
    }
    for (const cls of CLASS_DEFS) {
      byClass[cls.className] = completeRoster(cls.className, grouped.get(cls.className));
      byClass[cls.className].sort((a, b) => Number(a.rollNumber) - Number(b.rollNumber));
    }
    return byClass;
  },

  updateStudent: async (id, payload, profile) => {
    const { profile: activeProfile } = await requireAuthContext(profile);
    const ref = doc(db, "students", id);
    const className = id.split("_")[0];
    const rollNumber = Number(id.split("_")[1]);
    if (isLeftRoll(className, rollNumber)) {
      throw new Error(`Roll ${rollNumber} is LEFT and cannot be edited.`);
    }
    const update = {};
    if (payload.name !== undefined) update.name = String(payload.name).trim();
    if (payload.gender !== undefined) {
      const g = payload.gender;
      update.gender = ["Boy", "Girl", ""].includes(g) ? g : "";
    }
    // Client-side guard for clearer UX; Firestore rules enforce server-side.
    if (!canMarkClass(activeProfile, className, new Date())) {
      if (activeProfile.role === "teacher" && activeProfile.assignedClass !== className) {
        throw new Error("You can edit names only for your assigned class.");
      }
      if (activeProfile.role !== "principal" && !isAttendanceWindowOpen(new Date())) {
        throw new Error("Student name editing opens at 12:15 PM IST.");
      }
      throw new Error("You are not allowed to edit this class.");
    }
    await updateDoc(ref, update);
    const snap = await getDoc(ref);
    return { id: snap.id, _id: snap.id, ...snap.data() };
  },

  getAttendance: async (date, className) => {
    await requireAuthContext();
    if (date && className) {
      const ref = doc(db, "attendance", attendanceDocId(date, className));
      const snap = await getDoc(ref);
      if (!snap.exists()) return [];
      return [normalizeAttendanceRecord({ id: snap.id, ...snap.data() })];
    }

    if (date) {
      const snap = await getDocs(query(collection(db, "attendance"), where("date", "==", date)));
      const records = snap.docs.map((d) => normalizeAttendanceRecord({ id: d.id, ...d.data() }));
      return sortClasses(records);
    }

    // fallback: recent records (limited client-side)
    const snap = await getDocs(collection(db, "attendance"));
    const records = snap.docs.map((d) => normalizeAttendanceRecord({ id: d.id, ...d.data() }));
    records.sort((a, b) => (b.date || "").localeCompare(a.date || "") || (a.className || "").localeCompare(b.className || ""));
    return records.slice(0, 200);
  },

  getAttendanceHistory: async (className) => {
    await requireAuthContext();
    let records = [];
    if (className) {
      const snap = await getDocs(query(collection(db, "attendance"), where("className", "==", className)));
      records = snap.docs.map((d) => normalizeAttendanceRecord({ id: d.id, ...d.data() }));
    } else {
      const snap = await getDocs(collection(db, "attendance"));
      records = snap.docs.map((d) => normalizeAttendanceRecord({ id: d.id, ...d.data() }));
    }
    records.sort((a, b) => (b.date || "").localeCompare(a.date || "") || (["9A","9B","10A","10B"].indexOf(a.className) - ["9A","9B","10A","10B"].indexOf(b.className)));
    return records.slice(0, 200);
  },

  saveAttendance: async (payload, profile) => {
    const { profile: activeProfile, user } = await requireAuthContext(profile);
    const { date, className, absentRollNumbers } = payload;
    if (!canMarkClass(activeProfile, className, new Date())) {
      const windowOpen = isAttendanceWindowOpen(new Date());
      if (activeProfile.role === "teacher" && activeProfile.assignedClass !== className) {
        throw new Error("You can mark attendance only for your assigned class.");
      }
      if (!windowOpen && activeProfile.role !== "principal") {
        throw new Error("Attendance marking opens at 12:15 PM IST.");
      }
      throw new Error("You are not allowed to mark this class attendance.");
    }
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Valid date (YYYY-MM-DD) is required");
    const classInfo = getClassDef(className);
    if (!classInfo) throw new Error("Class not found");

    const cleaned = Array.isArray(absentRollNumbers) ? absentRollNumbers : [];
    const unique = sortRolls([...new Set(cleaned.map((n) => Number(n)))].filter(
      (n) => Number.isInteger(n) && n >= 1 && n <= classInfo.total && !isLeftRoll(className, n)
    ));
    const totalStudents = getActiveTotal(classInfo);

    const record = {
      date,
      className,
      teacherName: classInfo.teacherName,
      absentRollNumbers: unique,
      presentCount: totalStudents - unique.length,
      absentCount: unique.length,
      totalStudents,
      markedAt: new Date().toISOString(),
      markedByUid: activeProfile.uid || user.uid || "",
      markedByRole: activeProfile.role || "",
      markedByName: activeProfile.name || "",
    };

    const ref = doc(db, "attendance", attendanceDocId(date, className));
    await setDoc(ref, record, { merge: true });
    return { message: "Attendance saved successfully", record: { id: ref.id, ...record } };
  },
};
