"use strict";

const { execFileSync } = require("node:child_process");

// The runner exposes inputs as INPUT_<NAME> with the name upper-cased and hyphens kept.
function input(name, env = process.env) {
  return (env[`INPUT_${name.toUpperCase()}`] || "").trim();
}

function packageUrl(version, nodeArch) {
  const arch = { x64: "amd64", arm64: "arm64" }[nodeArch];
  if (!arch) {
    throw new Error(`Netleap's Linux client is built for x64 and arm64 runners, not ${nodeArch}`);
  }
  if (!version || version === "latest") {
    return `https://downloads.netleap.org/netleap/latest/netleap-latest_${arch}.deb`;
  }
  const plain = version.replace(/^v/, "");
  if (!/^\d+\.\d+\.\d+$/.test(plain)) {
    throw new Error(`version must look like 0.3.0 or latest, got ${version}`);
  }
  return `https://downloads.netleap.org/netleap/v${plain}/netleap_${plain}_${arch}.deb`;
}

function defaultHostname(env = process.env) {
  return `gha-${env.GITHUB_RUN_ID}-${env.GITHUB_RUN_ATTEMPT}`;
}

function run(command, args, options = {}) {
  console.log(`> ${[command, ...args].join(" ")}`);
  return execFileSync(command, args, { stdio: ["pipe", "inherit", "inherit"], ...options });
}

function sleep(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function fail(message) {
  console.log(`::error::${message}`);
  process.exit(1);
}

module.exports = { input, packageUrl, defaultHostname, run, sleep, fail };
