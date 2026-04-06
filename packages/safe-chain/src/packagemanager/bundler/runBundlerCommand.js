import { ui } from "../../environment/userInteraction.js";
import { safeSpawn } from "../../utils/safeSpawn.js";
import { mergeSafeChainProxyEnvironmentVariables } from "../../registryProxy/registryProxy.js";
import { getCombinedCaBundlePath } from "../../registryProxy/certBundle.js";
import { reportCommandExecutionFailure } from "../_shared/commandErrors.js";

/**
 * Sets CA bundle environment variables for Ruby/Bundler.
 * Bundler and the `gem` CLI use Ruby's OpenSSL, which respects SSL_CERT_FILE.
 * BUNDLE_SSL_CA_CERT is Bundler's own env var for CA certs.
 *
 * @param {NodeJS.ProcessEnv} env - Env object
 * @param {string} combinedCaPath - Path to the combined CA bundle
 */
function setBundlerCaBundleEnvironmentVariables(env, combinedCaPath) {
  if (env.SSL_CERT_FILE) {
    ui.writeWarning("Safe-chain: User defined SSL_CERT_FILE found in environment. It will be overwritten.");
  }
  env.SSL_CERT_FILE = combinedCaPath;

  if (env.BUNDLE_SSL_CA_CERT) {
    ui.writeWarning("Safe-chain: User defined BUNDLE_SSL_CA_CERT found in environment. It will be overwritten.");
  }
  env.BUNDLE_SSL_CA_CERT = combinedCaPath;
}

/**
 * Runs a Bundler or gem command with safe-chain's certificate bundle and proxy configuration.
 *
 * Bundler and the gem CLI respect standard HTTP_PROXY/HTTPS_PROXY environment variables.
 * SSL_CERT_FILE is used by Ruby's OpenSSL for TLS verification.
 *
 * @param {string} command - The command to execute ('bundle', 'bundler', or 'gem')
 * @param {string[]} args - Command line arguments
 * @returns {Promise<{status: number}>} Exit status
 */
export async function runBundlerCommand(command, args) {
  try {
    const env = mergeSafeChainProxyEnvironmentVariables(process.env);

    const combinedCaPath = getCombinedCaBundlePath();
    setBundlerCaBundleEnvironmentVariables(env, combinedCaPath);

    const result = await safeSpawn(command, args, {
      stdio: "inherit",
      env,
    });

    return { status: result.status };
  } catch (/** @type any */ error) {
    return reportCommandExecutionFailure(error, command);
  }
}
