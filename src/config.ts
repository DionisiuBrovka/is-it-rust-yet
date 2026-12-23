export const SITE_NAME = 'Is It Rust Yet?';
export const SITE_TAGLINE = "Tracking humanity's progress towards rewriting everything in Rust.";

/**
 * TODO(before publishing): point this at the repository that hosts this
 * site. It powers the GitHub link in the header and the "edit this entry"
 * links on project pages.
 */
export const REPO_URL = 'https://github.com/DionisiuBrovka/is-it-rust-yet';
export const REPO_BRANCH = 'main';

/** GitHub "edit" URL for a catalog entry (one YAML file per project). */
export function editEntryUrl(id: string): string {
  return `${REPO_URL}/edit/${REPO_BRANCH}/src/content/projects/${encodeURIComponent(id)}.yaml`;
}
