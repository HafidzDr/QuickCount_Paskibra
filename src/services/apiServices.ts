import type {
  User,
  Competition,
  Team,
  Transaction,
  VoteRecord,
  WalletSummary,
  AuditLogItem,
  PaymentOption,
  Region,
} from '../types';
import type {
  ICompetitionService,
  ITeamService,
  IWalletService,
  IVotingService,
  IAuthService,
  IAdminService,
} from '../mocks/mockServices';

const TOKEN_STORAGE_KEY = 'qc_auth_token';

function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function setStoredToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    ...init,
    headers,
    credentials: 'include',
  });

  const payload = await res.json().catch(() => null);
  if (!res.ok || !payload?.ok) {
    throw new Error(payload?.error || `HTTP ${res.status}: Permintaan gagal.`);
  }
  return payload.data as T;
}

export const ApiAuthService: IAuthService & { fetchCurrentUser(): Promise<User | null> } = {
  getCurrentUser() {
    return null;
  },
  async fetchCurrentUser() {
    try {
      const data = await apiRequest<{ user: User }>('/api/auth/me');
      return data.user;
    } catch {
      setStoredToken(null);
      return null;
    }
  },
  async login(email: string, password = '') {
    const data = await apiRequest<{ user: User; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(data.token);
    return data.user;
  },
  async loginWithGoogle(credential: string) {
    const data = await apiRequest<{ user: User; token: string }>('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    });
    setStoredToken(data.token);
    return data.user;
  },
  async logout() {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } finally {
      setStoredToken(null);
    }
  },
  async register(name: string, email: string, password = 'password-demo-123') {
    const data = await apiRequest<{ user: User; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    setStoredToken(data.token);
    return data.user;
  },
};

export const ApiCompetitionService: ICompetitionService = {
  async list() {
    return apiRequest<Competition[]>('/api/competitions');
  },
  async getById(id: string) {
    try {
      return await apiRequest<Competition>(`/api/competitions/${encodeURIComponent(id)}`);
    } catch {
      return null;
    }
  },
  async create(data) {
    return apiRequest<Competition>('/api/competitions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  async updateStatus(id, status) {
    return apiRequest<Competition>(`/api/competitions/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },
};

export const ApiTeamService: ITeamService = {
  async listByCompetition(competitionId?: string) {
    const q = competitionId ? `?competitionId=${encodeURIComponent(competitionId)}` : '';
    return apiRequest<Team[]>(`/api/teams${q}`);
  },
  async getById(id: string) {
    try {
      return await apiRequest<Team>(`/api/teams/${encodeURIComponent(id)}`);
    } catch {
      return null;
    }
  },
  async create(data) {
    return apiRequest<Team>('/api/teams', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};

export const ApiWalletService: IWalletService = {
  async getSummary(_userId: string) {
    return apiRequest<WalletSummary>('/api/wallet');
  },
  async topUp(_userId: string, amount: number, _fee: number, method: string) {
    return apiRequest<{ wallet: WalletSummary; transaction: Transaction }>('/api/wallet/top-up', {
      method: 'POST',
      body: JSON.stringify({
        amountRupiah: amount,
        paymentMethodId: method,
        nonRefundableAccepted: true,
      }),
    });
  },
  async getTransactions(_userId?: string) {
    return apiRequest<Transaction[]>('/api/transactions');
  },
};

export const ApiVotingService: IVotingService = {
  previewCost(votesCount: number) {
    const safeCount = Math.max(0, Math.floor(votesCount));
    return { costRupiah: safeCount * 1000, valid: safeCount > 0 };
  },
  async submitVote(_userId: string, competitionId: string, teamId: string, votesCount: number) {
    return apiRequest<{
      voteRecord: VoteRecord;
      updatedTeam: Team;
      updatedWallet: WalletSummary;
      transaction: Transaction;
    }>('/api/votes', {
      method: 'POST',
      body: JSON.stringify({ competitionId, teamId, votesCount }),
    });
  },
  async listVotes(_userId?: string) {
    return apiRequest<VoteRecord[]>('/api/votes');
  },
};

export const ApiAdminService: IAdminService = {
  async getAuditLogs() {
    const data = await apiRequest<{ auditLogs: AuditLogItem[] }>('/api/admin/overview');
    return data.auditLogs;
  },
  async getRegions() {
    const data = await apiRequest<{ regions: Region[] }>('/api/admin/overview');
    return data.regions;
  },
  async getPaymentOptions() {
    const data = await apiRequest<{ paymentOptions: PaymentOption[] }>('/api/admin/overview');
    return data.paymentOptions;
  },
};
