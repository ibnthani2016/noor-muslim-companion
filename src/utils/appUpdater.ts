export const APP_VERSION = "1.1.0";
export const GITHUB_REPO_SLUG = "ibnthani2016/noor-muslim-companion";
export const GITHUB_RELEASES_API = `https://api.github.com/repos/${GITHUB_REPO_SLUG}/releases/latest`;
export const GITHUB_RELEASES_PAGE = `https://github.com/${GITHUB_REPO_SLUG}/releases/latest`;

export interface ParsedAppVersion {
  major: number;
  minor: number;
  patch: number;
  prerelease: string;
}

export interface GitHubReleaseAssetPayload {
  name?: string;
  browser_download_url?: string;
  size?: number;
  content_type?: string;
}

export interface GitHubReleasePayload {
  tag_name?: string;
  name?: string;
  body?: string;
  html_url?: string;
  published_at?: string;
  draft?: boolean;
  prerelease?: boolean;
  assets?: GitHubReleaseAssetPayload[];
}

export interface AppUpdateCheckResult {
  status: "update-available" | "up-to-date" | "error";
  currentVersion: string;
  latestVersion: string;
  releaseTitle: string;
  downloadUrl: string;
  releasePageUrl: string;
  apkName: string | null;
  apkSizeMb: string | null;
  publishedAt: string | null;
  notesPreview: string;
  errorMessage?: string;
}

export function parseAppVersion(raw: string): ParsedAppVersion | null {
  if (!raw || typeof raw !== "string") return null;
  const cleaned = raw.trim().replace(/^[vV]/, "");
  const match = cleaned.match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?/);
  if (!match) return null;
  return {
    major: parseInt(match[1], 10),
    minor: parseInt(match[2], 10),
    patch: parseInt(match[3], 10),
    prerelease: match[4] || "",
  };
}

/**
 * Returns 1 if `a > b`, -1 if `a < b`, 0 if equal.
 * Follows SemVer precedence: a normal release (1.0.0) is newer than a pre-release (1.0.0-debug.1).
 */
export function compareAppVersions(aRaw: string, bRaw: string): number {
  const a = parseAppVersion(aRaw);
  const b = parseAppVersion(bRaw);
  if (!a && !b) return 0;
  if (!a) return -1;
  if (!b) return 1;

  if (a.major !== b.major) return a.major > b.major ? 1 : -1;
  if (a.minor !== b.minor) return a.minor > b.minor ? 1 : -1;
  if (a.patch !== b.patch) return a.patch > b.patch ? 1 : -1;

  if (!a.prerelease && !b.prerelease) return 0;
  if (!a.prerelease && b.prerelease) return 1;
  if (a.prerelease && !b.prerelease) return -1;
  return a.prerelease.localeCompare(b.prerelease, undefined, { numeric: true });
}

export function formatBytesToMb(bytes?: number): string | null {
  if (typeof bytes !== "number" || !Number.isFinite(bytes) || bytes <= 0) return null;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function summarizeReleaseBody(body?: string): string {
  if (!body || typeof body !== "string") return "";
  const lines = body
    .split(/\r?\n/)
    .map((line) => line.replace(/^[#>*\-\s]+/, "").trim())
    .filter((line) => line.length > 0 && !line.toLowerCase().startsWith("sha-256") && !line.toLowerCase().startsWith("sha256"));
  const joined = lines.slice(0, 3).join(" • ");
  return joined.length > 220 ? `${joined.slice(0, 217)}...` : joined;
}

export function evaluateGitHubReleasePayload(
  payload: GitHubReleasePayload,
  currentVersion: string = APP_VERSION
): AppUpdateCheckResult {
  const rawTag = (payload?.tag_name || "").trim();
  const parsedTag = parseAppVersion(rawTag);
  if (!rawTag || !parsedTag) {
    return {
      status: "error",
      currentVersion,
      latestVersion: currentVersion,
      releaseTitle: "",
      downloadUrl: GITHUB_RELEASES_PAGE,
      releasePageUrl: GITHUB_RELEASES_PAGE,
      apkName: null,
      apkSizeMb: null,
      publishedAt: null,
      notesPreview: "",
      errorMessage: "Could not read release version from GitHub.",
    };
  }

  const latestClean = `${parsedTag.major}.${parsedTag.minor}.${parsedTag.patch}${
    parsedTag.prerelease ? `-${parsedTag.prerelease}` : ""
  }`;
  const isNewer = compareAppVersions(latestClean, currentVersion) > 0;
  const assets = Array.isArray(payload.assets) ? payload.assets : [];
  // Prefer release-signed APK if multiple APKs exist
  const apkAssets = assets.filter(
    (a) =>
      typeof a?.name === "string" &&
      a.name.toLowerCase().endsWith(".apk") &&
      typeof a?.browser_download_url === "string" &&
      a.browser_download_url.startsWith("https://")
  );
  const chosenApk =
    apkAssets.find((a) => a.name!.toLowerCase().includes("release")) || apkAssets[0] || null;

  const releasePageUrl =
    typeof payload.html_url === "string" && payload.html_url.startsWith("https://")
      ? payload.html_url
      : GITHUB_RELEASES_PAGE;

  return {
    status: isNewer ? "update-available" : "up-to-date",
    currentVersion,
    latestVersion: latestClean,
    releaseTitle: (payload.name || `Noor Companion v${latestClean}`).trim(),
    downloadUrl: chosenApk?.browser_download_url || releasePageUrl,
    releasePageUrl,
    apkName: chosenApk?.name || null,
    apkSizeMb: formatBytesToMb(chosenApk?.size),
    publishedAt: payload.published_at || null,
    notesPreview: summarizeReleaseBody(payload.body),
  };
}

export async function checkForNoorUpdate(
  currentVersion: string = APP_VERSION
): Promise<AppUpdateCheckResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(GITHUB_RELEASES_API, {
      method: "GET",
      headers: {
        Accept: "application/vnd.github+json",
      },
      signal: controller.signal,
      cache: "no-store",
    });

    if (!res.ok) {
      return {
        status: "error",
        currentVersion,
        latestVersion: currentVersion,
        releaseTitle: "",
        downloadUrl: GITHUB_RELEASES_PAGE,
        releasePageUrl: GITHUB_RELEASES_PAGE,
        apkName: null,
        apkSizeMb: null,
        publishedAt: null,
        notesPreview: "",
        errorMessage:
          res.status === 404
            ? "No public release has been published yet."
            : `GitHub Releases returned HTTP ${res.status}.`,
      };
    }

    const data = (await res.json()) as GitHubReleasePayload;
    return evaluateGitHubReleasePayload(data, currentVersion);
  } catch {
    return {
      status: "error",
      currentVersion,
      latestVersion: currentVersion,
      releaseTitle: "",
      downloadUrl: GITHUB_RELEASES_PAGE,
      releasePageUrl: GITHUB_RELEASES_PAGE,
      apkName: null,
      apkSizeMb: null,
      publishedAt: null,
      notesPreview: "",
      errorMessage: "Could not reach GitHub Releases. Check your internet connection.",
    };
  } finally {
    clearTimeout(timeout);
  }
}
