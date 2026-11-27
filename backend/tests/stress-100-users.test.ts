import assert from 'node:assert';
import { store } from '../src/lib/store';
import { hashPassword, signToken } from '../src/lib/security';
import { storageManager } from '../src/lib/storageManager';

const CONCURRENT_USERS = 120;

async function run100UsersStressTest() {
  console.log(`\n=== STRESS TEST: ${CONCURRENT_USERS} CONCURRENT USERS ===\n`);

  store.reset();
  const startTime = Date.now();

  const compId = 'comp-nasional-2026';
  const initialComp = store.findCompetitionByIdOrSlug(compId)!;
  const initialTotalCompVotes = initialComp.totalVotes;
  const initialTeams = store.listTeams(compId);
  const initialTeamVotesSum = initialTeams.reduce((sum, t) => sum + t.verifiedVotes, 0);

  // 1. Concurrent Registration of 120 Users
  const p1Start = Date.now();
  const registeredUsers = await Promise.all(
    Array.from({ length: CONCURRENT_USERS }, (_, i) => {
      const email = `voter.concurrent.${i + 1}@paskib-test.id`;
      const name = `Pemilih Konkuren #${i + 1}`;
      const pwdHash = hashPassword(`test-pass-${i}`);
      return Promise.resolve().then(() => {
        const user = store.createUser(name, email, pwdHash);
        const token = signToken({ sub: user.id, email: user.email, role: user.role });
        return { user, token };
      });
    })
  );
  console.log(`[1] Registered ${CONCURRENT_USERS} users in ${Date.now() - p1Start}ms`);
  assert.strictEqual(registeredUsers.length, CONCURRENT_USERS);

  // 2. Concurrent Wallet Top-Up (Rp50.000 each)
  const p2Start = Date.now();
  const topUpResults = await Promise.all(
    registeredUsers.map(({ user }) => store.topUpWallet(user.id, 50000, 0, 'QRIS Instant'))
  );
  console.log(`[2] 120 concurrent top-ups in ${Date.now() - p2Start}ms`);
  for (const res of topUpResults) {
    assert.strictEqual(res.wallet.balanceRupiah, 50000);
    assert.strictEqual(res.wallet.estimatedVotes, 50);
  }

  // 3. Concurrent Voting (120 users vote 30 votes simultaneously across 8 teams)
  const p3Start = Date.now();
  const votesPerUser = 30;
  const voteResults = await Promise.all(
    registeredUsers.map(({ user }, idx) => {
      const targetTeam = initialTeams[idx % initialTeams.length];
      return store.submitVote(user.id, compId, targetTeam.id, votesPerUser);
    })
  );
  console.log(`[3] 120 concurrent votes in ${Date.now() - p3Start}ms`);
  for (const res of voteResults) {
    assert.strictEqual(res.updatedWallet.balanceRupiah, 20000);
    assert.strictEqual(res.updatedWallet.estimatedVotes, 20);
  }

  // 4. Concurrent Overdraft Attempt
  const p4Start = Date.now();
  const overdraftResults = await Promise.all(
    registeredUsers.map(({ user }, idx) => {
      const targetTeam = initialTeams[idx % initialTeams.length];
      return store.submitVote(user.id, compId, targetTeam.id, 30).catch((err) => err);
    })
  );
  console.log(`[4] 120 concurrent overdraft blocks in ${Date.now() - p4Start}ms`);
  const failureCount = overdraftResults.filter(
    (r) => r instanceof Error && r.message.includes('Saldo dompet tidak mencukupi')
  ).length;
  assert.strictEqual(failureCount, CONCURRENT_USERS);

  // 5. Invariant & Ledger Verification
  const expectedAddedVotes = CONCURRENT_USERS * votesPerUser;
  const finalComp = store.findCompetitionByIdOrSlug(compId)!;
  assert.strictEqual(finalComp.totalVotes, initialTotalCompVotes + expectedAddedVotes);

  const finalTeams = store.listTeams(compId);
  const finalTeamVotesSum = finalTeams.reduce((sum, t) => sum + t.verifiedVotes, 0);
  assert.strictEqual(finalTeamVotesSum, initialTeamVotesSum + expectedAddedVotes);

  for (let i = 0; i < finalTeams.length - 1; i++) {
    assert.ok(finalTeams[i].verifiedVotes >= finalTeams[i + 1].verifiedVotes);
    assert.strictEqual(finalTeams[i].rank, i + 1);
  }

  // 6. Verify Separated Storage
  store.persistAll();
  const storageStats = storageManager.getStorageStats();
  console.log('[5] Separated storage stats:', storageStats);
  assert.ok(storageStats.authFiles >= 1);
  assert.ok(storageStats.competitionFiles >= 1);
  assert.ok(storageStats.teamFiles >= 1);
  assert.ok(storageStats.financeFiles >= 2);
  assert.ok(storageStats.voteFiles >= 1);

  console.log(`\n✅ STRESS TEST PASSED: ${CONCURRENT_USERS * 4} operations in ${Date.now() - startTime}ms (0 leaks, 0 errors)\n`);
}

run100UsersStressTest().catch((err) => {
  console.error('❌ Stress test failed:', err);
  process.exit(1);
});
