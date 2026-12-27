export interface CVProfile {
  schemaVersion: 1;
  fullName: string;
  headline: string;
  targetRole: string;
  email: string;
  phone: string;
  city: string;
  summary: string;
  skills: string[];
  experience: string;
  education: string;
}

export function createEmptyCVProfile(): CVProfile {
  return {
    schemaVersion: 1,
    fullName: '',
    headline: '',
    targetRole: '',
    email: '',
    phone: '',
    city: '',
    summary: '',
    skills: [],
    experience: '',
    education: ''
  };
}

export function serializeCVBackup(profile: CVProfile): string {
  const checked = parseCVBackup(profile);
  return JSON.stringify(checked);
}

export function parseCVBackup(raw: unknown): CVProfile {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new TypeError('Invalid CV backup.');
  }
  const value = raw as Record<string, unknown>;
  const fields: (keyof Omit<CVProfile, 'schemaVersion' | 'skills'>)[] = [
    'fullName', 'headline', 'targetRole', 'email', 'phone', 'city', 'summary', 'experience', 'education'
  ];
  if (value.schemaVersion !== 1 || !Array.isArray(value.skills) ||
      !value.skills.every((item) => typeof item === 'string' && item.length <= 120) ||
      fields.some((field) => typeof value[field] !== 'string' || value[field].length > 5000)) {
    throw new TypeError('Invalid CV backup.');
  }
  return {
    schemaVersion: 1,
    fullName: value.fullName as string,
    headline: value.headline as string,
    targetRole: value.targetRole as string,
    email: value.email as string,
    phone: value.phone as string,
    city: value.city as string,
    summary: value.summary as string,
    skills: [...value.skills] as string[],
    experience: value.experience as string,
    education: value.education as string
  };
}
