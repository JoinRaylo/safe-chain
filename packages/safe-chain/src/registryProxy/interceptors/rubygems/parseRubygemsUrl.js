/**
 * Known platform CPU identifiers that appear in gem filenames.
 * These are stripped when parsing gem URLs to extract the true version.
 */
const PLATFORM_CPUS = [
  "x86_64", "x64", "aarch64", "arm64", "arm", "i386", "i686",
  "universal", "java", "mswin32", "mswin64", "mingw32", "mingw",
  "ucrt",
];

/**
 * Regex that matches a platform suffix at the end of a gem filename (without .gem).
 * Platform suffixes look like: -x86_64-linux, -java, -x64-mingw-ucrt, etc.
 */
const PLATFORM_SUFFIX_RE = new RegExp(
  "-(" + PLATFORM_CPUS.join("|") + ")(-[a-z0-9_.-]+)*$"
);

/**
 * Parses a RubyGems gem download URL to extract the package name and version.
 *
 * Handles patterns like:
 * - /gems/rails-7.1.3.gem
 * - /gems/nokogiri-1.14.0-x86_64-linux.gem
 * - /gems/grpc-1.62.0-aarch64-linux.gem
 *
 * @param {string} url
 * @param {string} registry
 * @returns {{packageName: string | undefined, version: string | undefined}}
 */
export function parseRubygemsPackageUrl(url, registry) {
  if (!registry || typeof url !== "string") {
    return { packageName: undefined, version: undefined };
  }

  let urlObj;
  try {
    urlObj = new URL(url);
  } catch {
    return { packageName: undefined, version: undefined };
  }

  const pathname = urlObj.pathname;

  if (!pathname.endsWith(".gem")) {
    return { packageName: undefined, version: undefined };
  }

  // Find the /gems/ prefix in the path
  const gemsIdx = pathname.indexOf("/gems/");
  if (gemsIdx === -1) {
    return { packageName: undefined, version: undefined };
  }

  // Extract filename between /gems/ and .gem
  const filename = decodeURIComponent(
    pathname.substring(gemsIdx + "/gems/".length, pathname.length - 4)
  );

  return parseGemFilename(filename);
}

/**
 * Parse a gem filename like "rails-7.1.3" or "nokogiri-1.14.0-x86_64-linux"
 * into { packageName, version }.
 *
 * Strategy: strip any trailing platform suffix, then split at the last dash
 * where the right side starts with a digit (gem versions always start with a digit).
 *
 * @param {string} filename
 * @returns {{packageName: string | undefined, version: string | undefined}}
 */
export function parseGemFilename(filename) {
  // Strip platform suffix if present
  const cleaned = filename.replace(PLATFORM_SUFFIX_RE, "");

  // Find the version: walk backwards through dashes to find the split point
  // where the right side starts with a digit
  const lastDashIdx = cleaned.lastIndexOf("-");
  if (lastDashIdx <= 0) {
    return { packageName: undefined, version: undefined };
  }

  const possibleVersion = cleaned.substring(lastDashIdx + 1);
  const possibleName = cleaned.substring(0, lastDashIdx);

  // Ruby gem versions always start with a digit
  if (!/^\d/.test(possibleVersion)) {
    return { packageName: undefined, version: undefined };
  }

  return { packageName: possibleName, version: possibleVersion };
}

/**
 * Parses a Compact Index /info/<gem_name> URL and returns the gem name.
 *
 * @param {string} url
 * @returns {{ packageName: string | undefined }}
 */
export function parseCompactIndexInfoUrl(url) {
  if (typeof url !== "string") {
    return { packageName: undefined };
  }

  let urlObj;
  try {
    urlObj = new URL(url);
  } catch {
    return { packageName: undefined };
  }

  const segments = urlObj.pathname.split("/").filter(Boolean);
  if (segments.length === 2 && segments[0] === "info") {
    return { packageName: decodeURIComponent(segments[1]) };
  }

  return { packageName: undefined };
}
