import { getMinimumPackageAgeHours } from "../../../config/settings.js";
import { ui } from "../../../environment/userInteraction.js";
import { clearCachingHeaders } from "../../http-utils.js";
import { recordSuppressedVersion } from "../suppressedVersionsState.js";

/**
 * Modifies a Compact Index /info/<gem> response body to remove versions
 * that are newer than the minimum package age threshold.
 *
 * The Compact Index format has lines like:
 *   ---
 *   1.0.0 dependency1:>= 1.0|checksum:sha256=abc123
 *   1.1.0 |checksum:sha256=def456
 *
 * Each line after "---" starts with a version string, followed by a space
 * and dependency/requirement info.
 *
 * @param {Buffer} body
 * @param {NodeJS.Dict<string | string[]> | undefined} headers
 * @param {string} packageName
 * @param {(packageName: string | undefined, version: string | undefined) => boolean} isNewlyReleasedPackage
 * @returns {Buffer}
 */
export function modifyRubygemsCompactIndexResponse(
  body,
  headers,
  packageName,
  isNewlyReleasedPackage
) {
  try {
    const text = body.toString("utf8");
    const lines = text.split("\n");
    let modified = false;
    const filteredLines = [];

    for (const line of lines) {
      // The header line "---" and empty lines pass through
      if (line === "---" || line.trim() === "") {
        filteredLines.push(line);
        continue;
      }

      // Parse version from the line: "VERSION ..." or "VERSION|..."
      const spaceIdx = line.indexOf(" ");
      const pipeIdx = line.indexOf("|");
      let endOfVersion;
      if (spaceIdx > 0 && pipeIdx > 0) {
        endOfVersion = Math.min(spaceIdx, pipeIdx);
      } else if (spaceIdx > 0) {
        endOfVersion = spaceIdx;
      } else if (pipeIdx > 0) {
        endOfVersion = pipeIdx;
      } else {
        endOfVersion = line.length;
      }

      const version = line.substring(0, endOfVersion).trim();

      if (version && isNewlyReleasedPackage(packageName, version)) {
        recordSuppressedVersion();
        ui.writeVerbose(
          `Safe-chain: ${packageName}@${version} is newer than ${getMinimumPackageAgeHours()} hours and was removed (minimumPackageAgeInHours setting).`
        );
        modified = true;
        continue; // Skip this line
      }

      filteredLines.push(line);
    }

    if (!modified) return body;

    clearCachingHeaders(headers);
    return Buffer.from(filteredLines.join("\n"));
  } catch (/** @type {any} */ err) {
    ui.writeVerbose(
      `Safe-chain: RubyGems Compact Index response not in expected format - bypassing modification. Error: ${err.message}`
    );
    return body;
  }
}
