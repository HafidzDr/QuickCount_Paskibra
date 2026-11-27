import {
  AuthService as MockAuth,
  CompetitionService as MockComp,
  TeamService as MockTeam,
  WalletService as MockWallet,
  VotingService as MockVote,
  AdminService as MockAdmin,
} from '../mocks/mockServices';
import {
  ApiAuthService,
  ApiCompetitionService,
  ApiTeamService,
  ApiWalletService,
  ApiVotingService,
  ApiAdminService,
} from './apiServices';
import type {
  IAuthService,
  ICompetitionService,
  ITeamService,
  IWalletService,
  IVotingService,
  IAdminService,
} from '../mocks/mockServices';

let backendAvailable: boolean | null = null;

export async function checkBackendConnection(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1200);
    const res = await fetch('/api/health', { signal: controller.signal });
    clearTimeout(timeout);
    backendAvailable = res.ok;
    return res.ok;
  } catch {
    backendAvailable = false;
    return false;
  }
}

async function withBackend<T>(apiFn: () => Promise<T>, mockFn: () => Promise<T>, bubbleError = false): Promise<T> {
  const isOnline = backendAvailable ?? (await checkBackendConnection());
  if (isOnline) {
    try {
      return await apiFn();
    } catch (e) {
      if (bubbleError && e instanceof Error && !e.message.includes('Failed to fetch')) {
        throw e;
      }
    }
  }
  return mockFn();
}

export const AuthService: IAuthService & { fetchCurrentUser(): Promise<ReturnType<IAuthService['getCurrentUser']>> } = {
  getCurrentUser: () => MockAuth.getCurrentUser(),
  fetchCurrentUser: () => withBackend(() => ApiAuthService.fetchCurrentUser(), async () => MockAuth.getCurrentUser()),
  login: (email, password) => withBackend(() => ApiAuthService.login(email, password), () => MockAuth.login(email, password), true),
  loginWithGoogle: (credential) => withBackend(() => ApiAuthService.loginWithGoogle(credential), () => MockAuth.loginWithGoogle(credential), true),
  logout: () => withBackend(() => ApiAuthService.logout(), () => MockAuth.logout()),
  register: (name, email) => withBackend(() => ApiAuthService.register(name, email), () => MockAuth.register(name, email), true),
};

export const CompetitionService: ICompetitionService = {
  list: () => withBackend(() => ApiCompetitionService.list(), () => MockComp.list()),
  getById: (id) => withBackend(() => ApiCompetitionService.getById(id), () => MockComp.getById(id)),
  create: (data) => withBackend(() => ApiCompetitionService.create(data), () => MockComp.create(data), true),
  updateStatus: (id, status) => withBackend(() => ApiCompetitionService.updateStatus(id, status), () => MockComp.updateStatus(id, status), true),
};

export const TeamService: ITeamService = {
  listByCompetition: (compId) => withBackend(() => ApiTeamService.listByCompetition(compId), () => MockTeam.listByCompetition(compId)),
  getById: (id) => withBackend(() => ApiTeamService.getById(id), () => MockTeam.getById(id)),
  create: (data) => withBackend(() => ApiTeamService.create(data), () => MockTeam.create(data), true),
};

export const WalletService: IWalletService = {
  getSummary: (userId) => withBackend(() => ApiWalletService.getSummary(userId), () => MockWallet.getSummary(userId)),
  topUp: (userId, amount, fee, method) => withBackend(() => ApiWalletService.topUp(userId, amount, fee, method), () => MockWallet.topUp(userId, amount, fee, method), true),
  getTransactions: (userId) => withBackend(() => ApiWalletService.getTransactions(userId), () => MockWallet.getTransactions(userId)),
};

export const VotingService: IVotingService = {
  previewCost: (votesCount) => MockVote.previewCost(votesCount),
  submitVote: (userId, compId, teamId, votesCount) =>
    withBackend(() => ApiVotingService.submitVote(userId, compId, teamId, votesCount), () => MockVote.submitVote(userId, compId, teamId, votesCount), true),
  listVotes: (userId) => withBackend(() => ApiVotingService.listVotes(userId), () => MockVote.listVotes(userId)),
};

export const AdminService: IAdminService = {
  getAuditLogs: () => withBackend(() => ApiAdminService.getAuditLogs(), () => MockAdmin.getAuditLogs()),
  getRegions: () => withBackend(() => ApiAdminService.getRegions(), () => MockAdmin.getRegions()),
  getPaymentOptions: () => withBackend(() => ApiAdminService.getPaymentOptions(), () => MockAdmin.getPaymentOptions()),
};
