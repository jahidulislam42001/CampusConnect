/**
 * Reference lists (universities, skills…) and sample records.
 * They live in the frontend's own data files, so the browser and the server
 * always agree. Those files are classic scripts that fill a global `CC`,
 * so they are run in a small sandbox here.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const jsDir = path.join(import.meta.dirname, '..', 'public', 'js');

function load(files) {
  const sandbox = vm.createContext({ URLSearchParams });
  sandbox.window = sandbox;
  files.forEach((f) => vm.runInContext(fs.readFileSync(path.join(jsDir, f), 'utf8'), sandbox, { filename: f }));
  return sandbox.CC.data;
}

const data = load(['core/utils.js', 'data/constants.js']);
const plain = (v) => JSON.parse(JSON.stringify(v));

export const UNIVERSITIES = plain(data.UNIVERSITIES);
export const DEPARTMENTS = plain(data.DEPARTMENTS);
export const ACADEMIC_YEARS = plain(data.ACADEMIC_YEARS);
export const GENDERS = plain(data.GENDERS);
export const EXPERIENCE_LEVELS = plain(data.EXPERIENCE_LEVELS);
export const COLLAB_METHODS = plain(data.COLLAB_METHODS);
export const CATEGORY_IDS = plain(data.CATEGORIES.map((c) => c.id));
export const PROJECT_TYPE_IDS = plain(data.PROJECT_TYPES.map((t) => t.id));
export const AVAILABILITY_IDS = plain(data.AVAILABILITY.map((a) => a.id));

/** Sample records, with dates relative to now. */
export function sampleData() {
  const d = load(['core/utils.js', 'data/constants.js', 'data/students.js', 'data/projects.js', 'data/activity.js']);
  return plain({ students: d.students, projects: d.projects, applications: d.applications, activity: d.teamActivity });
}

let genders = null;
/** The gender of a sample student. Read from the file, because databases seeded before the question existed don't have it. */
export function sampleGender(id) {
  genders ||= new Map(sampleData().students.map((s) => [s.id, s.gender]));
  return genders.get(id) || null;
}
