const crypto = require('crypto');
const fs = require('fs');

function base64Url(buf) {
  return Buffer.from(buf)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function generateAppleSecret(p8FilePath, teamId, keyId, clientId) {
  if (!fs.existsSync(p8FilePath)) {
    console.error(`\n❌ Error: .p8 key file not found at: ${p8FilePath}`);
    console.error(`Please verify that the file exists at this path.\n`);
    process.exit(1);
  }

  const privateKey = fs.readFileSync(p8FilePath, 'utf8');

  const header = JSON.stringify({
    alg: 'ES256',
    kid: keyId,
    typ: 'JWT'
  });

  const now = Math.floor(Date.now() / 1000);
  const payload = JSON.stringify({
    iss: teamId,
    iat: now,
    exp: now + 180 * 86400, // Valid for 180 days (Apple maximum)
    aud: 'https://appleid.apple.com',
    sub: clientId
  });

  const data = base64Url(header) + '.' + base64Url(payload);

  const signature = crypto.sign('sha256', Buffer.from(data), {
    key: privateKey,
    dsaEncoding: 'ieee-p1363'
  });

  return data + '.' + base64Url(signature);
}

// Pre-configured with your exact Apple Developer credentials:
const args = process.argv.slice(2);
const firstLooksLikeServiceId = args.length === 1 && !args[0].endsWith('.p8') && args[0].includes('.');
const p8File = (!firstLooksLikeServiceId && args[0]) || '/Users/neelalohithrkashyap/Downloads/AuthKey_6T4T9K3YFW.p8';
const teamId = (!firstLooksLikeServiceId && args[1]) || '7A8XRA2NLB';
const keyId = (!firstLooksLikeServiceId && args[2]) || '6T4T9K3YFW';
const serviceId = (firstLooksLikeServiceId ? args[0] : args[3]) || 'app.embargomedia.obligeai.service';

console.log('\n==========================================================');
console.log('Generating Apple OAuth Secret Keys for your configuration:');
console.log('• Team ID:    ' + teamId);
console.log('• Key ID:     ' + keyId);
console.log('• Services ID:' + serviceId);
console.log('• Key File:   ' + p8File);
console.log('==========================================================\n');

try {
  // 1. Web / Android OAuth Services ID (MUST be first in Supabase Client IDs)
  const tokenService = generateAppleSecret(p8File, teamId, keyId, serviceId);
  console.log(`🔹 SECRET KEY FOR SUPABASE (Services ID: ${serviceId}):`);
  console.log('----------------------------------------------------------');
  console.log(tokenService);
  console.log('----------------------------------------------------------\n');

  // 2. Primary Native iOS Bundle ID (app.embargomedia.obligeai)
  const tokenApp = generateAppleSecret(p8File, teamId, keyId, 'app.embargomedia.obligeai');
  console.log('🔹 OPTIONAL (Bundle ID only: app.embargomedia.obligeai):');
  console.log('----------------------------------------------------------');
  console.log(tokenApp);
  console.log('----------------------------------------------------------\n');

  console.log(`👉 In Supabase Client IDs, put Services ID FIRST (no spaces):`);
  console.log(`   ${serviceId},app.embargomedia.obligeai\n`);
  console.log('👉 Paste the SECRET KEY above into "Secret Key (for OAuth)" (valid 180 days).\n');
} catch (err) {
  console.error('\n❌ Failed to generate Apple secret:', err.message);
  process.exit(1);
}
