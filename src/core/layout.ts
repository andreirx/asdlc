/**
 * The process layout (brief §5): where each kind of record lives, relative to
 * the repository root. One place for the paths every tool and the viewer use,
 * so a moved folder is one edit.
 *
 * @module core
 * @maturity PROTOTYPE
 */

export const PROCESS_DIR = 'process';
/** Gitignored: raw provider logs, activity streams, condensed transcripts, locks, candidates. */
export const LOCAL_DIR = `${PROCESS_DIR}/.local`;
export const LOGS_DIR = `${LOCAL_DIR}/logs`;
export const ACTIVITY_DIR = `${LOCAL_DIR}/activity`;
export const TRANSCRIPTS_DIR = `${LOCAL_DIR}/transcripts`;
export const LOCKS_DIR = `${LOCAL_DIR}/locks`;
export const CANDIDATES_DIR = `${LOCAL_DIR}/candidates`;
export const INPUT_DIR = `${PROCESS_DIR}/input`;
export const OUTPUT_DIR = `${PROCESS_DIR}/output`;
export const TASKS_DIR = `${OUTPUT_DIR}/tasks`;
export const VERIFICATION_DIR = `${PROCESS_DIR}/verification`;
export const REVIEWS_DIR = `${VERIFICATION_DIR}/reviews`;
export const PROMPTS_DIR = `${PROCESS_DIR}/prompts`;

/** A run id made safe for a file name. */
export function fileSafe(id: string): string {
  return id.replace(/[^A-Za-z0-9._-]/g, '_');
}

export function taskDir(taskId: string): string {
  return `${TASKS_DIR}/${taskId}`;
}

/** `process/.local/transcripts/<runId>.md` — the condensed transcript of one run. */
export function transcriptRelPath(runId: string): string {
  return `${TRANSCRIPTS_DIR}/${fileSafe(runId)}.md`;
}

/** `process/.local/activity/<runId>.ndjson` — the live event stream of one run. */
export function activityRelPath(runId: string): string {
  return `${ACTIVITY_DIR}/${fileSafe(runId)}.ndjson`;
}

/**
 * The derived trail the viewer indexes as class `session` (PROCESS.md §1): what
 * agents wrote and the tools produced. Never `input/` (human text, class doc) and
 * never the raw logs or activity streams.
 */
/**
 * What a reviewer must never receive, even as a hint or inside a diff (PROCESS.md §2, §3): the bookkeeper's
 * run summaries and everything local (transcripts, logs, activity). As directories for a git pathspec and as
 * a path test; both from the one list.
 */
export const REVIEWER_EXCLUDED_DIRS = [`${OUTPUT_DIR}/sessions`, LOCAL_DIR] as const;
export const REVIEWER_EXCLUDED = new RegExp(`^(${REVIEWER_EXCLUDED_DIRS.map((d) => d.replace(/[.\\]/g, '\\$&')).join('|')})/`);

export const TRAIL_PATH = /^process\/(output|verification|\.local\/transcripts)\//;
