import { runBundlerCommand } from "./runBundlerCommand.js";

/**
 * @returns {import("../currentPackageManager.js").PackageManager}
 */
export function createBundlerPackageManager() {
  return {
    runCommand: (args) => runBundlerCommand("bundle", args),
    // For Bundler, rely solely on MITM proxy for security checks
    isSupportedCommand: () => false,
    getDependencyUpdatesForCommand: () => [],
  };
}

/**
 * @returns {import("../currentPackageManager.js").PackageManager}
 */
export function createGemPackageManager() {
  return {
    runCommand: (args) => runBundlerCommand("gem", args),
    // For gem CLI, rely solely on MITM proxy for security checks
    isSupportedCommand: () => false,
    getDependencyUpdatesForCommand: () => [],
  };
}
