import type {
  StoredUser,
  Competition,
  Team,
  Region,
  PaymentOption,
} from '@/types';
import { hashPassword } from './security';

export const DEFAULT_USERS: StoredUser[] = [
  {
    id: 'usr-101',
    name: 'Hendra Wijaya',
    email: 'hendra.paskib@gmail.com',
    role: 'USER',
    avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&q=80',
    createdAt: '2026-10-01',
    passwordHash: hashPassword('password-demo-123'),
  },
  {
    id: 'adm-001',
    name: 'Kapten Aris Munandar',
    email: 'admin.operasional@quickcountpaskib.id',
    role: 'ADMIN',
    createdAt: '2026-09-15',
    passwordHash: hashPassword('password-demo-123'),
  },
];

export const DEFAULT_REGIONS: Region[] = [
  { id: 'reg-01', name: 'DKI Jakarta', scope: 'PROVINCE', code: 'DKI' },
  { id: 'reg-02', name: 'Jawa Barat', scope: 'PROVINCE', code: 'JBR' },
  { id: 'reg-03', name: 'DI Yogyakarta', scope: 'PROVINCE', code: 'DIY' },
  { id: 'reg-04', name: 'Jawa Tengah', scope: 'PROVINCE', code: 'JTG' },
  { id: 'reg-05', name: 'Jawa Timur', scope: 'PROVINCE', code: 'JTM' },
  { id: 'reg-06', name: 'Banten', scope: 'PROVINCE', code: 'BTN' },
  { id: 'reg-07', name: 'Bali', scope: 'PROVINCE', code: 'BAL' },
  { id: 'reg-08', name: 'Sumatera Utara', scope: 'PROVINCE', code: 'SMU' },
];

export const DEFAULT_COMPETITIONS: Competition[] = [
  {
    id: 'comp-nasional-2026',
    slug: 'kejuaraan-paskibra-nasional-2026',
    name: 'Kejuaraan Ketangkasan Baris Berbaris Paskibra Nasional 2026',
    scope: 'NATIONAL',
    region: 'Seluruh Indonesia',
    status: 'OPEN',
    startsAt: '2026-10-10T08:00:00Z',
    endsAt: '2026-10-28T23:59:00Z',
    description: 'Ajang bergengsi pemilihan pleton baris-berbaris Paskibra terfavorit tingkat nasional.',
    totalVotes: 234140,
    totalTeams: 8,
    demoState: 'DEMO',
  },
  {
    id: 'comp-jabar-2026',
    slug: 'piala-gubernur-jawa-barat-2026',
    name: 'Piala Gubernur Paskibra Pelajar Jawa Barat 2026',
    scope: 'PROVINCE',
    region: 'Jawa Barat',
    status: 'OPEN',
    startsAt: '2026-10-15T08:00:00Z',
    endsAt: '2026-11-05T23:59:00Z',
    description: 'Seleksi kontingen favorit tingkat regional Jawa Barat menuju tingkat nasional.',
    totalVotes: 89400,
    totalTeams: 6,
    demoState: 'DEMO',
  },
];

export const DEFAULT_PAYMENT_OPTIONS: PaymentOption[] = [
  { id: 'qris', name: 'QRIS (Semua E-Wallet & Mobile Banking)', category: 'QRIS', feeRupiah: 0, description: 'Bebas biaya admin.' },
  { id: 'bca_va', name: 'BCA Virtual Account', category: 'VIRTUAL_ACCOUNT', feeRupiah: 1000, description: 'Konfirmasi otomatis 24 jam.' },
  { id: 'mandiri_va', name: 'Mandiri Virtual Account', category: 'VIRTUAL_ACCOUNT', feeRupiah: 1000, description: 'Konfirmasi instan via Livin.' },
  { id: 'gopay', name: 'GoPay / ShopeePay', category: 'E_WALLET', feeRupiah: 500, description: 'Pembayaran cepat via push notification.' },
];

export const DEFAULT_TEAMS: Team[] = [
  { id: 'team-01', competitionId: 'comp-nasional-2026', contingentNumber: 'PLT-01', name: 'Paskibra Garuda Taruna', school: 'SMAN 8 Jakarta', region: 'Jakarta Selatan', province: 'DKI Jakarta', rank: 1, verifiedVotes: 48920, tagline: 'Disiplin, Tangguh, Berintegritas', leaderName: 'Muhammad Rizky Pratama', coachName: 'Bambang Sugiarto, S.Pd', demoState: 'DEMO' },
  { id: 'team-02', competitionId: 'comp-nasional-2026', contingentNumber: 'PLT-04', name: 'Ksatria Dwi Warna', school: 'SMAN 3 Bandung', region: 'Kota Bandung', province: 'Jawa Barat', rank: 2, verifiedVotes: 43150, tagline: 'Langkah Tegap Mengukir Prestasi', leaderName: 'Ananda Putri Dewi', coachName: 'Dedi Kusnadi', demoState: 'DEMO' },
  { id: 'team-03', competitionId: 'comp-nasional-2026', contingentNumber: 'PLT-09', name: 'Bhayangkara Muda Padmanaba', school: 'SMAN 3 Yogyakarta', region: 'Kota Yogyakarta', province: 'DI Yogyakarta', rank: 3, verifiedVotes: 37880, tagline: 'Kesetiaan pada Merah Putih', leaderName: 'Satria Wicaksono', coachName: 'Agus Priyono', demoState: 'DEMO' },
  { id: 'team-04', competitionId: 'comp-nasional-2026', contingentNumber: 'PLT-02', name: 'Gita Patria Semesta', school: 'SMAN 1 Semarang', region: 'Kota Semarang', province: 'Jawa Tengah', rank: 4, verifiedVotes: 29400, tagline: 'Semangat Pantang Menyerah', leaderName: 'Bagus Setiawan', coachName: 'Sri Hartini, M.Pd', demoState: 'DEMO' },
  { id: 'team-05', competitionId: 'comp-nasional-2026', contingentNumber: 'PLT-07', name: 'Prajurit Wijaya Kusuma', school: 'SMAN 5 Surabaya', region: 'Kota Surabaya', province: 'Jawa Timur', rank: 5, verifiedVotes: 25190, tagline: 'Kebersamaan Paskibra Jawa Timur', leaderName: 'Dimas Anggara', coachName: 'Hadi Purwanto', demoState: 'DEMO' },
  { id: 'team-06', competitionId: 'comp-nasional-2026', contingentNumber: 'PLT-11', name: 'Wira Satya Banten', school: 'SMAN 1 Tangerang', region: 'Kota Tangerang', province: 'Banten', rank: 6, verifiedVotes: 19800, tagline: 'Kobarkan Semangat Nasionalisme', leaderName: 'Rian Firmansyah', coachName: 'Hendra Gunawan', demoState: 'DEMO' },
  { id: 'team-07', competitionId: 'comp-nasional-2026', contingentNumber: 'PLT-03', name: 'Cakra Buana Denpasar', school: 'SMAN 1 Denpasar', region: 'Kota Denpasar', province: 'Bali', rank: 7, verifiedVotes: 16540, tagline: 'Kearifan Nusantara dalam Formasi', leaderName: 'I Wayan Gede Aditya', coachName: 'Made Sudarma', demoState: 'DEMO' },
  { id: 'team-08', competitionId: 'comp-nasional-2026', contingentNumber: 'PLT-08', name: 'Andalas Muda Sakti', school: 'SMAN 1 Medan', region: 'Kota Medan', province: 'Sumatera Utara', rank: 8, verifiedVotes: 13260, tagline: 'Tegas, Sigap, Tangkas', leaderName: 'Zulham Efendi', coachName: 'Tengku Iskandar', demoState: 'DEMO' },
];
