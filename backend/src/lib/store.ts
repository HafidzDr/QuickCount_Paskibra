import crypto from 'node:crypto';
import type {
  Role,
  StoredUser,
  Competition,
  Team,
  WalletSummary,
  Transaction,
  VoteRecord,
  AuditLogItem,
  Region,
  PaymentOption,
} from '@/types';
import {
  DEFAULT_USERS,
  DEFAULT_COMPETITIONS,
  DEFAULT_TEAMS,
  DEFAULT_REGIONS,
  DEFAULT_PAYMENT_OPTIONS,
} from './fixtures';
import { RUPIAH_PER_VOTE } from './security';
import { withUserLock } from './mutex';
import { storageManager } from './storageManager';

export class InMemoryStore {
  private users: StoredUser[] = [];
  private competitions: Competition[] = [];
  private teams: Team[] = [];
  private wallets: Map<string, WalletSummary> = new Map();
  private transactions: Transaction[] = [];
  private votes: VoteRecord[] = [];
  private auditLogs: AuditLogItem[] = [];
  private regions: Region[] = [];
  private paymentOptions: PaymentOption[] = [];

  constructor() {
    this.reset();
  }

  private persistAuth() {
    storageManager.writeJson('auth', 'users.json', this.users);
  }
  private persistCompetitions() {
    storageManager.writeJson('competitions', 'competitions.json', this.competitions);
  }
  private persistTeams() {
    storageManager.writeJson('teams', 'teams.json', this.teams);
  }
  private persistFinance() {
    storageManager.writeJson('finance', 'wallets.json', Object.fromEntries(this.wallets));
    storageManager.writeJson('finance', 'transactions.json', this.transactions);
  }
  private persistVotes() {
    storageManager.writeJson('votes', 'votes.json', this.votes);
  }
  private persistAudit() {
    storageManager.writeJson('audit', 'audit_logs.json', this.auditLogs);
  }
  persistAll() {
    this.persistAuth();
    this.persistCompetitions();
    this.persistTeams();
    this.persistFinance();
    this.persistVotes();
    this.persistAudit();
  }

  reset() {
    this.users = DEFAULT_USERS.map((u) => ({ ...u }));
    this.competitions = DEFAULT_COMPETITIONS.map((c) => ({ ...c }));
    this.teams = DEFAULT_TEAMS.map((t) => ({ ...t }));
    this.wallets.clear();
    this.wallets.set('usr-101', { userId: 'usr-101', balanceRupiah: 75000, estimatedVotes: 75, demoState: 'DEMO' });
    this.transactions = [
      {
        id: 'trx-demo-01',
        userId: 'usr-101',
        kind: 'TOP_UP',
        title: 'Top Up Saldo E-Wallet',
        subtitle: 'Metode: QRIS Instant (Simulasi Demo)',
        amountRupiah: 50000,
        feeRupiah: 0,
        totalPaidRupiah: 50000,
        paymentMethod: 'QRIS (Semua E-Wallet)',
        date: '22 Okt 2026, 14:15 WIB',
        status: 'SUCCESS',
        referenceNumber: 'QC-TOPUP-992014',
        demoState: 'DEMO',
      },
    ];
    this.votes = [];
    this.auditLogs = [
      {
        id: 'aud-01',
        actorName: 'Kapten Aris Munandar',
        actorRole: 'ADMIN',
        action: 'VERIFIKASI_DATA',
        entity: 'COMPETITION',
        details: 'Membuka periode voting Kejuaraan Paskibra Nasional 2026',
        timestamp: '22 Okt 2026, 08:00 WIB',
      },
    ];
    this.regions = DEFAULT_REGIONS.map((r) => ({ ...r }));
    this.paymentOptions = DEFAULT_PAYMENT_OPTIONS.map((p) => ({ ...p }));
    this.persistAll();
  }

  findUserByEmail(email: string): StoredUser | null {
    const norm = email.trim().toLowerCase();
    return this.users.find((u) => u.email.toLowerCase() === norm) || null;
  }

  findUserById(id: string): StoredUser | null {
    return this.users.find((u) => u.id === id) || null;
  }

  createUser(name: string, email: string, passwordHash: string, role: Role = 'USER'): StoredUser {
    const trimmed = email.trim().toLowerCase();
    const newUser: StoredUser = {
      id: `usr-${crypto.randomUUID()}`,
      name: name.trim(),
      email: trimmed,
      role, // Security fix: Role is strictly USER by default on registration; cannot be spoofed via email name
      passwordHash,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    this.users.push(newUser);
    this.getWallet(newUser.id);
    return newUser;
  }

  listCompetitions(scope?: string, status?: string): Competition[] {
    return this.competitions.filter((c) => {
      if (scope && c.scope !== scope) return false;
      if (status && c.status !== status) return false;
      return true;
    });
  }

  findCompetitionByIdOrSlug(id: string): Competition | null {
    return this.competitions.find((c) => c.id === id || c.slug === id) || null;
  }

  createCompetition(comp: Omit<Competition, 'id' | 'totalVotes' | 'totalTeams' | 'demoState'>, actor: StoredUser): Competition {
    const newComp: Competition = { ...comp, id: `comp-${crypto.randomUUID()}`, totalVotes: 0, totalTeams: 0, demoState: 'DEMO' };
    this.competitions.push(newComp);
    this.addAuditLog(actor, 'BUAT_KOMPETISI', 'COMPETITION', `Menambahkan kompetisi: ${newComp.name}`);
    return newComp;
  }

  updateCompetitionStatus(id: string, status: Competition['status'], actor: StoredUser): Competition | null {
    const comp = this.competitions.find((c) => c.id === id);
    if (!comp) return null;
    comp.status = status;
    this.addAuditLog(actor, 'UBAH_STATUS_KOMPETISI', 'COMPETITION', `Status kompetisi ${comp.name} diubah ke ${status}`);
    return { ...comp };
  }

  listTeams(competitionId?: string): Team[] {
    const list = competitionId ? this.teams.filter((t) => t.competitionId === competitionId) : this.teams;
    return [...list].sort((a, b) => b.verifiedVotes - a.verifiedVotes);
  }

  findTeamById(id: string): Team | null {
    return this.teams.find((t) => t.id === id) || null;
  }

  createTeam(data: Omit<Team, 'id' | 'rank' | 'verifiedVotes' | 'demoState'>, actor: StoredUser): Team {
    const nextRank = this.teams.filter((t) => t.competitionId === data.competitionId).length + 1;
    const newTeam: Team = { ...data, id: `team-${crypto.randomUUID()}`, rank: nextRank, verifiedVotes: 0, demoState: 'DEMO' };
    this.teams.push(newTeam);
    const comp = this.competitions.find((c) => c.id === data.competitionId);
    if (comp) comp.totalTeams += 1;
    this.addAuditLog(actor, 'REGISTRASI_TIM', 'TEAM', `Pendaftaran tim: ${newTeam.name} (${newTeam.contingentNumber})`);
    return newTeam;
  }

  private recalcRanks(competitionId: string) {
    const compTeams = this.teams.filter((t) => t.competitionId === competitionId);
    compTeams.sort((a, b) => b.verifiedVotes - a.verifiedVotes);
    compTeams.forEach((t, idx) => { t.rank = idx + 1; });
  }
  getWallet(userId: string): WalletSummary {
    let w = this.wallets.get(userId);
    if (!w) {
      w = { userId, balanceRupiah: 0, estimatedVotes: 0, demoState: 'DEMO' };
      this.wallets.set(userId, w);
    }
    return { ...w };
  }

  async topUpWallet(
    userId: string,
    amount: number,
    fee: number,
    paymentMethod: string
  ): Promise<{ wallet: WalletSummary; transaction: Transaction }> {
    return withUserLock(userId, () => {
      const current = this.getWallet(userId);
      const newBalance = current.balanceRupiah + amount;
      const updated: WalletSummary = {
        userId,
        balanceRupiah: newBalance,
        estimatedVotes: Math.floor(newBalance / RUPIAH_PER_VOTE),
        demoState: 'DEMO',
      };
      this.wallets.set(userId, updated);

      const now = new Date();
      const dateStr =
        now.toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }) + ' WIB';

      const tx: Transaction = {
        id: `trx-topup-${crypto.randomUUID()}`,
        userId,
        kind: 'TOP_UP',
        title: 'Top Up Saldo E-Wallet',
        subtitle: `Metode: ${paymentMethod}`,
        amountRupiah: amount,
        feeRupiah: fee,
        totalPaidRupiah: amount + fee,
        paymentMethod,
        status: 'SUCCESS',
        date: dateStr,
        referenceNumber: `QC-TOPUP-${Math.floor(100000 + Math.random() * 900000)}`,
        demoState: 'DEMO',
      };
      this.transactions.unshift(tx);
      return { wallet: updated, transaction: tx };
    });
  }

  async submitVote(
    userId: string,
    competitionId: string,
    teamId: string,
    votesCount: number
  ): Promise<{
    voteRecord: VoteRecord;
    updatedTeam: Team;
    updatedWallet: WalletSummary;
    transaction: Transaction;
  }> {
    return withUserLock(userId, () => {
      const team = this.teams.find((t) => t.id === teamId);
      if (!team) throw new Error('Kontingen tidak ditemukan.');

      const comp = this.competitions.find((c) => c.id === competitionId || c.id === team.competitionId);
      if (!comp) throw new Error('Kompetisi tidak ditemukan.');
      if (comp.status !== 'OPEN') {
        throw new Error(`Kompetisi berstatus ${comp.status}. Voting ditutup.`);
      }

      const costRupiah = votesCount * RUPIAH_PER_VOTE;
      const wallet = this.getWallet(userId);
      if (wallet.balanceRupiah < costRupiah) {
        throw new Error(`Saldo dompet tidak mencukupi (Perlu Rp${costRupiah.toLocaleString('id-ID')}).`);
      }

      wallet.balanceRupiah -= costRupiah;
      wallet.estimatedVotes = Math.floor(wallet.balanceRupiah / RUPIAH_PER_VOTE);
      this.wallets.set(userId, wallet);

      team.verifiedVotes += votesCount;
      this.recalcRanks(team.competitionId);
      comp.totalVotes += votesCount;

      const now = new Date();
      const dateStr =
        now.toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }) + ' WIB';

      const tx: Transaction = {
        id: `trx-vote-${crypto.randomUUID()}`,
        userId,
        kind: 'VOTE',
        title: `Dukungan: ${team.name}`,
        subtitle: `${team.school} (${votesCount} Suara)`,
        amountRupiah: costRupiah,
        feeRupiah: 0,
        totalPaidRupiah: costRupiah,
        votesCount,
        teamId: team.id,
        teamName: team.name,
        status: 'SUCCESS',
        date: dateStr,
        referenceNumber: `QC-VOTE-${Math.floor(100000 + Math.random() * 900000)}`,
        demoState: 'DEMO',
      };
      this.transactions.unshift(tx);

      const voteRecord: VoteRecord = {
        id: `vote-${crypto.randomUUID()}`,
        userId,
        competitionId: comp.id,
        teamId: team.id,
        teamName: team.name,
        contingentNumber: team.contingentNumber,
        votesCount,
        costRupiah,
        createdAt: dateStr,
        status: 'VERIFIED_DEMO',
      };
      this.votes.unshift(voteRecord);

      return {
        voteRecord,
        updatedTeam: { ...team },
        updatedWallet: { ...wallet },
        transaction: tx,
      };
    });
  }

  listTransactions(userId?: string): Transaction[] {
    if (!userId) return [...this.transactions];
    return this.transactions.filter((t) => t.userId === userId);
  }

  listVotes(userId?: string): VoteRecord[] {
    if (!userId) return [...this.votes];
    return this.votes.filter((v) => v.userId === userId);
  }

  addAuditLog(actor: StoredUser, action: string, entity: string, details: string) {
    const now = new Date();
    const timestamp =
      now.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }) + ' WIB';
    this.auditLogs.unshift({
      id: `aud-${crypto.randomUUID()}`,
      actorName: actor.name,
      actorRole: actor.role,
      action,
      entity,
      details,
      timestamp,
    });
  }

  listAuditLogs(): AuditLogItem[] {
    return [...this.auditLogs];
  }

  listRegions(): Region[] {
    return [...this.regions];
  }

  listPaymentOptions(): PaymentOption[] {
    return [...this.paymentOptions];
  }

  getAdminStats() {
    return {
      totalCompetitions: this.competitions.length,
      openCompetitions: this.competitions.filter((c) => c.status === 'OPEN').length,
      totalTeams: this.teams.length,
      totalVotes: this.competitions.reduce((acc, c) => acc + c.totalVotes, 0),
      totalRevenueRupiah: this.transactions
        .filter((t) => t.kind === 'TOP_UP' && t.status === 'SUCCESS')
        .reduce((acc, t) => acc + t.amountRupiah, 0),
    };
  }
}

export const store = new InMemoryStore();

