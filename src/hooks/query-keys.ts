/**
 * Query key factory for raidr TanStack Query hooks.
 *
 * All keys start with `["raidr"]`, then branch by resource; list keys carry
 * their filter object so distinct filters cache separately.
 */
import type {
  CrawlJobListQueryParams,
  ListQueryParams,
  SiteListQueryParams,
} from "@sudobility/raidr_types";

const raidrBase = () => ["raidr"] as const;

/**
 * Hooks always pass a filter object (`params ?? {}`), so a list is cached as
 * `["raidr", "apiManifests", {...}]`. Calling a list key with no argument gives the
 * two-element prefix, which mutations use to invalidate every filtered page.
 * Detail keys use the singular (`manifest`, `skill`, `site`) so they never match a
 * list prefix.
 */
export const queryKeys = {
  raidr: {
    /** Root key for every raidr query. Use for bulk invalidation. */
    all: raidrBase,
    /** `useRaidrHealth`. */
    health: () => [...raidrBase(), "health"] as const,
    /** API manifest list; omit `filters` for the prefix that matches every page. */
    apiManifests: (filters?: ListQueryParams) =>
      filters
        ? ([...raidrBase(), "apiManifests", filters] as const)
        : ([...raidrBase(), "apiManifests"] as const),
    /** One API manifest by API host. */
    manifest: (apiHost: string) =>
      [...raidrBase(), "manifest", apiHost] as const,
    /** Public summary of one API manifest; a separate key so auth changes never mix it with the full row. */
    manifestSummary: (apiHost: string) =>
      [...raidrBase(), "manifest-summary", apiHost] as const,
    /** Skill list; omit `filters` for the prefix that matches every page. */
    skills: (filters?: ListQueryParams) =>
      filters
        ? ([...raidrBase(), "skills", filters] as const)
        : ([...raidrBase(), "skills"] as const),
    /** One skill by API host. */
    skill: (apiHost: string) => [...raidrBase(), "skill", apiHost] as const,
    /** Site list (filters include `apiHost`); omit `filters` for the prefix. */
    sites: (filters?: SiteListQueryParams) =>
      filters
        ? ([...raidrBase(), "sites", filters] as const)
        : ([...raidrBase(), "sites"] as const),
    /** One site by origin (unencoded). */
    site: (origin: string) => [...raidrBase(), "site", origin] as const,
    /** API doc list; omit `filters` for the prefix. */
    apis: (filters?: ListQueryParams) =>
      filters
        ? ([...raidrBase(), "apis", filters] as const)
        : ([...raidrBase(), "apis"] as const),
    /** Full endpoint docs for one API host (needs auth). */
    apiDoc: (apiHost: string) => [...raidrBase(), "api-doc", apiHost] as const,
    /** Flow links touching one API host (needs auth). */
    apiFlow: (apiHost: string) =>
      [...raidrBase(), "api-flow", apiHost] as const,
    /** Public summary of one API host's docs. */
    apiSummary: (apiHost: string) =>
      [...raidrBase(), "api-summary", apiHost] as const,
    /** One skill by slug. */
    skillByName: (name: string) =>
      [...raidrBase(), "skill-by-name", name] as const,
    /** API manifests made from one site. */
    siteManifests: (origin: string) =>
      [...raidrBase(), "site-apiManifests", origin] as const,
    /** Skills made from one site. */
    siteSkills: (origin: string) =>
      [...raidrBase(), "site-skills", origin] as const,
    /** Crawl queue; omit `filters` for the prefix that matches every page. */
    crawlJobs: (filters?: CrawlJobListQueryParams) =>
      filters
        ? ([...raidrBase(), "crawl-jobs", filters] as const)
        : ([...raidrBase(), "crawl-jobs"] as const),
  },
} as const;
