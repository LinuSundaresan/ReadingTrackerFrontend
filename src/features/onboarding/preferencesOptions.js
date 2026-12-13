export const LANGUAGE_OPTIONS = [
  'English',
  'Malayalam',
  'Hindi',
  'Tamil',
  'Spanish',
  'French',
  'German',
  'Japanese',
  'Arabic',
  'Portuguese',
].map((label) => ({ label, value: label }));

export const GENRE_OPTIONS = [
  'Literary Fiction',
  'Malayalam Literature',
  'Mystery & Thriller',
  'Science Fiction',
  'Fantasy',
  'Historical Fiction',
  'Biography & Memoir',
  'History',
  'Philosophy',
  'Poetry',
  'Essays',
  'Non-Fiction',
].map((label) => ({ label, value: label }));

export function getDetectedTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function getTimeZoneOptions(currentTimeZone) {
  const baseZones = [
    'UTC',
    'Asia/Kolkata',
    'America/New_York',
    'America/Chicago',
    'America/Los_Angeles',
    'Europe/London',
    'Europe/Berlin',
    'Asia/Dubai',
    'Asia/Singapore',
    'Asia/Tokyo',
    'Australia/Sydney',
  ];

  const detected = getDetectedTimeZone();
  const combined = Array.from(
    new Set([currentTimeZone, detected, ...baseZones].filter(Boolean)),
  );

  return combined.map((tz) => ({ label: tz, value: tz }));
}
