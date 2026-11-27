import assert from 'node:assert';
import {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  sanitizeText,
  sanitizeRedirect,
  isValidEmail,
  isSafePositiveInt,
  RUPIAH_PER_VOTE,
  MIN_TOP_UP_RUPIAH,
} from '../src/lib/security';
import { checkRateLimit, resetRateLimits } from '../src/lib/rateLimit';
import { store } from '../src/lib/store';

async function runTestSuite() {
  console.log('--- STARTING QA & SECURITY TEST SUITE ---');

  // Test 1: Password Hashing & Verification
  console.log('1. Testing Password Security (scrypt & timing-safe equal)...');
  const plain = 'RahasiaPaskib#2026';
  const hashed = hashPassword(plain);
  assert.notStrictEqual(hashed, plain);
  assert.ok(verifyPassword(plain, hashed), 'Valid password verification failed');
  assert.ok(!verifyPassword('WrongPass', hashed), 'Invalid password was accepted');

  // Test 2: Token Signing & Expiration
  console.log('2. Testing JWT / Session Tokens...');
  const token = signToken({ sub: 'usr-101', email: 'hendra.paskib@gmail.com', role: 'USER' });
  const payload = verifyToken(token);
  assert.ok(payload, 'Token verification failed');
  assert.strictEqual(payload?.sub, 'usr-101');
  assert.strictEqual(payload?.role, 'USER');

  const tamperedToken = token.slice(0, -4) + 'abcd';
  assert.strictEqual(verifyToken(tamperedToken), null, 'Tampered token was accepted');

  // Test 3: XSS and Open Redirect Sanitization
  console.log('3. Testing Sanitization & Open Redirect Protection...');
  const maliciousInput = '<script>alert(1)</script> Kontingen Favorit';
  assert.strictEqual(sanitizeText(maliciousInput), 'alert(1) Kontingen Favorit');
  assert.strictEqual(sanitizeRedirect('https://evil.com/hack'), '/app');
  assert.strictEqual(sanitizeRedirect('//evil.com/hack'), '/app');
  assert.strictEqual(sanitizeRedirect('/app/vote/comp-01/team-01'), '/app/vote/comp-01/team-01');

  // Test 4: Type Guards & Integer Validations
  console.log('4. Testing Integer Money Invariant...');
  assert.ok(!isSafePositiveInt(-100));
  assert.ok(!isSafePositiveInt(0));
  assert.ok(!isSafePositiveInt(10.5));
  assert.ok(isSafePositiveInt(1000));
  assert.ok(isValidEmail('test@paskib.id'));
  assert.ok(!isValidEmail('invalid-email-string'));

  // Test 5: Rate Limiting
  console.log('5. Testing Rate Limiting...');
  resetRateLimits();
  for (let i = 0; i < 5; i++) {
    const res = checkRateLimit('test-ip', 5, 1000);
    assert.strictEqual(res.allowed, true);
  }
  const blocked = checkRateLimit('test-ip', 5, 1000);
  assert.strictEqual(blocked.allowed, false, 'Rate limit was not enforced');

  // Test 6: Invariant Rp1.000 = 1 Suara & Non-Refundable Top-Up
  console.log('6. Testing Business Invariants: Rp1.000 = 1 Suara & Top Up...');
  store.reset();
  const userId = 'usr-test-99';
  const initialWallet = store.getWallet(userId);
  assert.strictEqual(initialWallet.balanceRupiah, 0);

  // Top Up 50.000
  const topUpAmount = 50000;
  assert.ok(topUpAmount >= MIN_TOP_UP_RUPIAH, 'Top-up amount must meet minimum');
  const topUpRes = await store.topUpWallet(userId, topUpAmount, 0, 'QRIS Instant');
  assert.strictEqual(topUpRes.wallet.balanceRupiah, 50000);
  assert.strictEqual(topUpRes.wallet.estimatedVotes, 50); // 50.000 / 1.000 = 50 suara

  // Test 7: Atomic Voting & Balance Deduction
  console.log('7. Testing Atomic Voting Deduction & Leaderboard Sync...');
  const compId = 'comp-nasional-2026';
  const teamId = 'team-02';
  const teamBefore = store.findTeamById(teamId)!;
  const initialVotes = teamBefore.verifiedVotes;

  // Cast 20 votes (cost Rp20.000)
  const votesCount = 20;
  const voteRes = await store.submitVote(userId, compId, teamId, votesCount);
  assert.strictEqual(voteRes.updatedWallet.balanceRupiah, 30000);
  assert.strictEqual(voteRes.updatedWallet.estimatedVotes, 30);
  assert.strictEqual(voteRes.updatedTeam.verifiedVotes, initialVotes + 20);

  // Test 8: Insufficient Balance Protection (Negative Balance Prevention)
  console.log('8. Testing Insufficient Balance Protection...');
  await assert.rejects(
    async () => {
      // User only has Rp30.000 (30 votes), trying to cast 31 votes (Rp31.000)
      await store.submitVote(userId, compId, teamId, 31);
    },
    (err: Error) => {
      assert.ok(err.message.includes('Saldo dompet tidak mencukupi'));
      return true;
    }
  );

  // Test 9: Concurrency & Race Condition Defense
  console.log('9. Testing Concurrency / Race Condition on Double Spending...');
  // Current balance is 30.000. Send two simultaneous votes of 20 votes (Rp20.000 each).
  // Total cost would be 40.000, so exactly ONE must succeed, and ONE must fail.
  const results = await Promise.allSettled([
    store.submitVote(userId, compId, teamId, 20),
    store.submitVote(userId, compId, teamId, 20),
  ]);

  const fulfilled = results.filter((r) => r.status === 'fulfilled');
  const rejected = results.filter((r) => r.status === 'rejected');
  assert.strictEqual(fulfilled.length, 1, 'Exactly one parallel vote should succeed');
  assert.strictEqual(rejected.length, 1, 'Double spend parallel vote must fail');

  const finalWallet = store.getWallet(userId);
  assert.strictEqual(finalWallet.balanceRupiah, 10000, 'Balance must accurately reflect single deduction');

  // Test 10: Closed Competition Voting Guard
  console.log('10. Testing Closed Competition Guard...');
  const adminActor = store.findUserById('adm-001')!;
  store.updateCompetitionStatus(compId, 'CLOSED', adminActor);

  await assert.rejects(
    async () => {
      await store.submitVote(userId, compId, teamId, 5);
    },
    (err: Error) => {
      assert.ok(err.message.includes('Voting ditutup'));
      return true;
    }
  );

  // Test 11: SQL Injection & Payload Pattern Detection
  console.log('11. Testing SQL Injection (SQLi) defense...');
  const sqliPayloads = [
    "' OR '1'='1",
    "admin' --",
    "1; DROP TABLE users; --",
    "' UNION SELECT null, null, null--",
  ];
  for (const payload of sqliPayloads) {
    const user = store.findUserByEmail(payload);
    assert.strictEqual(user, null, `SQLi payload "${payload}" should not bypass authentication`);
    const comp = store.findCompetitionByIdOrSlug(payload);
    assert.strictEqual(comp, null, `SQLi payload "${payload}" should not find non-existent competition`);
  }

  // Test 12: Privilege Escalation Prevention
  console.log('12. Testing Privilege Escalation via Registration...');
  const attacker = store.createUser('Attacker Admin', 'fakeadmin@hacker.io', hashPassword('evil1234'));
  assert.strictEqual(attacker.role, 'USER', 'Public registration MUST NOT grant ADMIN role');

  // Test 13: Path Traversal Defense
  console.log('13. Testing Path Traversal Defense in Storage...');
  const { storageManager } = await import('../src/lib/storageManager');
  const validPngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const saved = storageManager.saveUpload('images', '../../../../etc/passwd.png', validPngBuffer, ['image/png'], 'image/png');
  assert.ok(!saved.fullPath.includes('..'), 'Path traversal must be stripped from path');
  assert.ok(saved.relativePath.startsWith('storage/uploads/images/'), 'Saved path must stay within designated subfolder');

  // Test 14: Spoofed MIME / Magic Byte Verification
  console.log('14. Testing File Magic-Byte & Spoofing Defense...');
  const fakePngBuffer = Buffer.from('MZ executable file masquerading as PNG');
  assert.throws(
    () => {
      storageManager.saveUpload('images', 'malware.png', fakePngBuffer, ['image/png'], 'image/png');
    },
    (err: Error) => {
      assert.ok(err.message.includes('Header file PNG tidak valid'));
      return true;
    }
  );

  console.log('✅ ALL 14 QA & SECURITY CHECKS PASSED PERFECTLY.');
}

runTestSuite().catch((err) => {
  console.error('❌ Test suite failed:', err);
  process.exit(1);
});
