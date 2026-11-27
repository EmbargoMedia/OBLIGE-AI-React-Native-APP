#!/usr/bin/env node

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const SERVER_SECRET_KEYS = [
  'SMTP_HOST',
  'SMTP_PORT',
  'SMTP_USER',
  'SMTP_PASS',
  'SMTP_FROM_EMAIL',
];
const rootDir = path.resolve(path.dirname(process.argv[1] || process.cwd()), '..');
const envPath = path.join(rootDir, '.env');
const isDryRun = process.argv.includes('--dry-run') || process.argv.includes('--check');

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error('.env file not found at repository root.');
  }
  const values = {};
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let val = line.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"') && val.length >= 2) ||
      (val.startsWith("'") && val.endsWith("'") && val.length >= 2)
    ) {
      val = val.slice(1, -1).trim();
    }
    values[key] = val;
  }
  return values;
}

function isValidFromAddress(value) {
  return (
    /^[^<>\s@]+@[^<>\s@]+\.[^<>\s@]+$/.test(value) ||
    /^[^<>]+<[^<>\s@]+@[^<>\s@]+\.[^<>\s@]+>$/.test(value)
  );
}

function escapeEnvValue(value) {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function main() {
  const env = parseEnvFile(envPath);

  for (const dangerous of [
    'EXPO_PUBLIC_SMTP_HOST',
    'EXPO_PUBLIC_SMTP_PORT',
    'EXPO_PUBLIC_SMTP_USER',
    'EXPO_PUBLIC_SMTP_PASS',
    'EXPO_PUBLIC_SMTP_FROM_EMAIL',
    'EXPO_PUBLIC_GMAIL_APP_PASSWORD',
  ]) {
    if (env[dangerous]) {
      throw new Error(
        `Security violation: ${dangerous} must NEVER use EXPO_PUBLIC_ prefix (it would leak into client JS bundles). Use non-prefixed server keys only.`,
      );
    }
  }

  const missing = SERVER_SECRET_KEYS.filter((k) => !env[k]);
  if (missing.length > 0) {
    throw new Error(
      `Missing value(s) in .env: ${missing.join(', ')}. Fill them in root .env (never in terminal arguments) and retry.`,
    );
  }

  const host = env.SMTP_HOST.trim();
  const portNum = Number(env.SMTP_PORT.trim());
  if (!host || /\s/.test(host)) {
    throw new Error('SMTP_HOST in .env must be a valid hostname (e.g. smtp.gmail.com).');
  }
  if (!Number.isInteger(portNum) || portNum <= 0 || portNum > 65535) {
    throw new Error('SMTP_PORT in .env must be a valid port number (recommended: 465).');
  }
  if (host.toLowerCase().includes('gmail.com') && portNum !== 465) {
    console.warn(
      'Warning: Gmail SMTP works most reliably on port 465 (implicit TLS) in Supabase Edge Functions.',
    );
  }

  const smtpUser = env.SMTP_USER.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(smtpUser)) {
    throw new Error('SMTP_USER in .env must be a valid email address (e.g. maisonoblige@gmail.com).');
  }

  // Strip optional spaces in Google 16-char App Passwords (e.g. "abcd efgh ijkl mnop").
  const normalizedPass = env.SMTP_PASS.replace(/\s+/g, '');
  if (normalizedPass.length < 8 || normalizedPass.includes('your_')) {
    throw new Error('SMTP_PASS in .env does not look like a valid SMTP password or Google App Password.');
  }

  const fromEmail = env.SMTP_FROM_EMAIL.trim();
  if (!isValidFromAddress(fromEmail)) {
    throw new Error(
      'SMTP_FROM_EMAIL in .env must be an email or "OBLIGE AI <maisonoblige@gmail.com>".',
    );
  }

  if (isDryRun) {
    console.log(`Verified .env server-only SMTP configuration for ${smtpUser} via ${host}:${portNum} (password redacted).`);
    return;
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oblige-secrets-'));
  const tmpEnv = path.join(tmpDir, 'secrets.env');
  try {
    const syncedValues = {
      SMTP_HOST: host,
      SMTP_PORT: String(portNum),
      SMTP_USER: smtpUser,
      SMTP_PASS: normalizedPass,
      SMTP_FROM_EMAIL: fromEmail,
    };
    const content = SERVER_SECRET_KEYS.map((key) => `${key}=${escapeEnvValue(syncedValues[key])}`).join('\n') + '\n';
    fs.writeFileSync(tmpEnv, content, { mode: 0o600 });

    const result = spawnSync('supabase', ['secrets', 'set', '--env-file', tmpEnv], {
      cwd: rootDir,
      stdio: 'inherit',
    });

    if (result.error) {
      throw result.error;
    }
    if (result.status !== 0) {
      process.exit(result.status ?? 1);
    }

    console.log('Synced SMTP_* secrets from .env to Supabase Edge Function secrets.');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

try {
  main();
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}
