import {
  ECOSYSTEM_RUBY,
  getRubygemsCustomRegistries,
  skipMinimumPackageAge,
} from "../../../config/settings.js";
import { isMalwarePackage } from "../../../scanning/audit/index.js";
import { getEquivalentPackageNames } from "../../../scanning/packageNameVariants.js";
import { openNewPackagesDatabase } from "../../../scanning/newPackagesListCache.js";
import { interceptRequests } from "../interceptorBuilder.js";
import { isExcludedFromMinimumPackageAge } from "../minimumPackageAgeExclusions.js";
import {
  parseRubygemsPackageUrl,
  parseCompactIndexInfoUrl,
} from "./parseRubygemsUrl.js";
import { modifyRubygemsCompactIndexResponse } from "./modifyRubygemsInfo.js";

const knownRubygemsRegistries = [
  "rubygems.org",
  "index.rubygems.org",
];

/**
 * @param {string} url
 * @returns {import("../interceptorBuilder.js").Interceptor | undefined}
 */
export function rubygemsInterceptorForUrl(url) {
  const customRegistries = getRubygemsCustomRegistries();
  const registries = [...knownRubygemsRegistries, ...customRegistries];
  const registry = registries.find((reg) => url.includes(reg));

  if (registry) {
    return buildRubygemsInterceptor(registry);
  }

  return undefined;
}

/**
 * @param {string} registry
 * @returns {import("../interceptorBuilder.js").Interceptor}
 */
function buildRubygemsInterceptor(registry) {
  return interceptRequests(createRubygemsRequestHandler(registry));
}

/**
 * @param {string} registry
 * @returns {(reqContext: import("../interceptorBuilder.js").RequestInterceptionContext) => Promise<void>}
 */
function createRubygemsRequestHandler(registry) {
  return async (reqContext) => {
    const minimumAgeChecksEnabled = !skipMinimumPackageAge();

    // Check if this is a Compact Index /info/<gem> URL for minimum age enforcement
    const compactIndexInfo = parseCompactIndexInfoUrl(reqContext.targetUrl);
    const metadataPackageName = compactIndexInfo.packageName;

    if (
      minimumAgeChecksEnabled &&
      metadataPackageName &&
      !isExcludedFromMinimumPackageAge(metadataPackageName)
    ) {
      const newPackagesDatabase = await openNewPackagesDatabase();
      reqContext.modifyBody((body, headers) =>
        modifyRubygemsCompactIndexResponse(
          body,
          headers,
          metadataPackageName,
          newPackagesDatabase.isNewlyReleasedPackage
        )
      );
      return;
    }

    // Check gem download URLs for malware and minimum age
    const { packageName, version } = parseRubygemsPackageUrl(
      reqContext.targetUrl,
      registry
    );

    if (!packageName) {
      return;
    }

    // Check all equivalent names for malware
    const equivalentPackageNames = getEquivalentPackageNames(
      packageName,
      ECOSYSTEM_RUBY
    );
    let isMalicious = false;
    for (const equivalentPackageName of equivalentPackageNames) {
      if (await isMalwarePackage(equivalentPackageName, version)) {
        isMalicious = true;
        break;
      }
    }

    if (isMalicious) {
      reqContext.blockMalware(packageName, version);
      return;
    }

    // Direct download minimum age check
    if (
      version &&
      minimumAgeChecksEnabled &&
      !isExcludedFromMinimumPackageAge(packageName)
    ) {
      const newPackagesDatabase = await openNewPackagesDatabase();
      const isNewlyReleased = newPackagesDatabase.isNewlyReleasedPackage(
        packageName,
        version
      );

      if (isNewlyReleased) {
        reqContext.blockMinimumAgeRequest(
          packageName,
          version,
          `Forbidden - blocked by safe-chain direct download minimum package age (${packageName}@${version})`
        );
      }
    }
  };
}
