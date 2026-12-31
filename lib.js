"use strict";

const { execFileSync } = require("node:child_process");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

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

function checksumsUrl(pkgUrl) {
  return new URL("SHA256SUMS", pkgUrl).href;
}

function packageFilename(pkgUrl) {
  return path.posix.basename(new URL(pkgUrl).pathname);
}

function curlArgs(outputPath, url) {
  return [
    "-fsSL",
    "--proto",
    "=https",
    "--tlsv1.2",
    "--connect-timeout",
    "15",
    "--max-time",
    "120",
    "--retry",
    "3",
    "--retry-delay",
    "2",
    "-o",
    outputPath,
    url,
  ];
}

function aptPurgeArgs(pkg = "netleap") {
  return ["apt-get", "purge", "-y", "-qq", "-o", "DPkg::Lock::Timeout=300", pkg];
}

function verifyChecksum(filePath, sumsText, expectedName) {
  let expected = null;
  for (const line of sumsText.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const match = /^([0-9a-fA-F]{64})\s+\*?(\S+)$/.exec(trimmed);
    if (match && match[2] === expectedName) {
      expected = match[1].toLowerCase();
      break;
    }
  }
  if (!expected) {
    fs.rmSync(filePath, { force: true });
    throw new Error(`SHA256SUMS has no entry for ${expectedName}`);
  }
  const actual = crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
  if (actual !== expected) {
    fs.rmSync(filePath, { force: true });
    throw new Error(`Checksum mismatch for ${expectedName}: expected ${expected}, got ${actual}`);
  }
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

module.exports = {
  input,
  packageUrl,
  checksumsUrl,
  packageFilename,
  curlArgs,
  aptPurgeArgs,
  verifyChecksum,
  defaultHostname,
  run,
  sleep,
  fail,
};
