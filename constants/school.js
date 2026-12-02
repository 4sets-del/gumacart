// GumaCart is only for the SLSU community: accounts must use an institutional
// email. (Keep in sync with isSlsuEmail() in firestore.rules.)
export const SCHOOL_DOMAIN = 'slsu.edu.ph';

export function isSchoolEmail(email) {
  return typeof email === 'string' && email.trim().toLowerCase().endsWith(`@${SCHOOL_DOMAIN}`);
}

// No exceptions, admins included.
export function hasSchoolAccess(user) {
  return isSchoolEmail(user?.email);
}

// Courses (with majors) offered at SLSU Gumaca. The short code is what shows
// on profiles, listings and chats; edit this list if the offerings change.
export const COURSES = [
  { code: 'BSBA-HRM', name: 'BS Business Administration', major: 'Human Resource Management' },
  { code: 'BSN', name: 'BS Nursing' },
  { code: 'BIT-CPT', name: 'Bachelor in Industrial Technology', major: 'Computer Technology' },
  { code: 'BSED-SS', name: 'Bachelor of Secondary Education', major: 'Social Studies' },
  { code: 'BSED-MATH', name: 'Bachelor of Secondary Education', major: 'Mathematics' },
  { code: 'Other', name: 'Other / Not listed' },
];

// Codes that were renamed; profiles saved before keep the old code and are
// read as the new one.
const RENAMED_COURSES = {
  'BSBA-HR': 'BSBA-HRM', 'BSIT-CT': 'BIT-CPT', 'BSIT-CPT': 'BIT-CPT', 'BIT': 'BIT-CPT',
  'BSEd-SS': 'BSED-SS', 'BSEd-Math': 'BSED-MATH',
};

export function normalizeCourse(code) {
  return RENAMED_COURSES[code] || code || null;
}

// Year level: 1st–4th year, or "faculty" for teachers and staff. Everyone is
// the same kind of account; faculty just pick "Faculty" here.
export const YEAR_LEVELS = [1, 2, 3, 4, 'faculty'];
export const isFacultyYear = (year) => year === 'faculty';
// Graduates: after 4th year the new school year makes them "alumni" (see
// startSchoolYear in functions/index.js). They keep their account for one
// school year but can't post new listings.
export const isAlumni = (profile) => profile?.yearLevel === 'alumni';

// "2026-2027" for dates from June 2026 to May 2027 (same rule as the server).
export function schoolYearOf(date = new Date()) {
  const start = date.getMonth() >= 5 ? date.getFullYear() : date.getFullYear() - 1;
  return `${start}-${start + 1}`;
}

export function yearLabel(year) {
  if (isFacultyYear(year)) return 'Faculty';
  if (year === 'alumni') return 'Alumni';
  const n = Number(year);
  if (!n) return '';
  const suffix = n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th';
  return `${n}${suffix} Year`;
}

// Full name, e.g. "BS Industrial Technology, major in Computer Technology".
export function courseName(code) {
  const c = COURSES.find((x) => x.code === normalizeCourse(code));
  if (!c) return '';
  return c.major ? `${c.name}, major in ${c.major}` : c.name;
}

// One line describing someone, e.g. "BIT-CPT · 3rd Year", "BSN · Faculty",
// or "SLSU Member" for accounts that haven't filled these in yet.
export function academicLabel(profile) {
  // Older faculty accounts have role "faculty"; new ones pick "Faculty" as year.
  const isFaculty = profile?.role === 'faculty' || isFacultyYear(profile?.yearLevel);
  const code = normalizeCourse(profile?.course);
  const course = code && code !== 'Other' ? code : '';
  const second = isFaculty ? 'Faculty' : yearLabel(profile?.yearLevel);
  const parts = [course, second].filter(Boolean);
  if (!course) return isFaculty ? 'SLSU Faculty' : parts.length ? `SLSU · ${parts.join(' · ')}` : 'SLSU Member';
  return parts.join(' · ');
}

// Campus meet-up spots, used for a listing's meet-up place.
export const MEETUP_SPOTS = ['Library', 'Main Gate', 'Admin Office', 'Dormitory', 'Other'];

// Posting rules: anyone may post "Looking For" (a request; nobody receives
// anything from it). Selling, bartering and donating hand items to other
// students, so they need a verified SLSU ID. Admin accounts don't post.
export const OPEN_POST_TYPES = ['buy'];

export function isVerifiedPoster(profile) {
  return profile?.verificationStatus === 'verified';
}

export function canPostType(profile, type) {
  if (isAlumni(profile) || profile?.role === 'admin') return false; // graduates and admin accounts don't post
  return OPEN_POST_TYPES.includes(type) || isVerifiedPoster(profile);
}

// Passwords: at least 8 characters with a letter and a number. Returns what's
// missing, or null when it's fine. (Firebase stores only a hashed version.)
export const MIN_PASSWORD = 8;
export function passwordProblem(pw) {
  if (!pw || pw.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters.`;
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return 'Use both letters and numbers.';
  return null;
}
