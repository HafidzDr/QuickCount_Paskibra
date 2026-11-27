-- QuickCount Paskib V2 - Initial Seed Data (from backend/src/lib/fixtures.ts & store.ts)

INSERT INTO regions (id, name, scope, code) VALUES
  ('reg-01', 'DKI Jakarta', 'PROVINCE', 'DKI'),
  ('reg-02', 'Jawa Barat', 'PROVINCE', 'JBR'),
  ('reg-03', 'DI Yogyakarta', 'PROVINCE', 'DIY'),
  ('reg-04', 'Jawa Tengah', 'PROVINCE', 'JTG'),
  ('reg-05', 'Jawa Timur', 'PROVINCE', 'JTM'),
  ('reg-06', 'Banten', 'PROVINCE', 'BTN'),
  ('reg-07', 'Bali', 'PROVINCE', 'BAL'),
  ('reg-08', 'Sumatera Utara', 'PROVINCE', 'SMU')
ON CONFLICT (id) DO NOTHING;

INSERT INTO payment_options (id, name, category, fee_rupiah, description) VALUES
  ('qris', 'QRIS (Semua E-Wallet & Mobile Banking)', 'QRIS', 0, 'Bebas biaya admin.'),
  ('bca_va', 'BCA Virtual Account', 'VIRTUAL_ACCOUNT', 1000, 'Konfirmasi otomatis 24 jam.'),
  ('mandiri_va', 'Mandiri Virtual Account', 'VIRTUAL_ACCOUNT', 1000, 'Konfirmasi instan via Livin.'),
  ('gopay', 'GoPay / ShopeePay', 'E_WALLET', 500, 'Pembayaran cepat via push notification.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO competitions (id, slug, name, scope, region, status, starts_at, ends_at, description, total_votes, total_teams, demo_state) VALUES
  ('comp-nasional-2026', 'kejuaraan-paskibra-nasional-2026', 'Kejuaraan Ketangkasan Baris Berbaris Paskibra Nasional 2026', 'NATIONAL', 'Seluruh Indonesia', 'OPEN', '2026-10-10T08:00:00Z', '2026-10-28T23:59:00Z', 'Ajang bergengsi pemilihan pleton baris-berbaris Paskibra terfavorit tingkat nasional.', 234140, 8, 'DEMO'),
  ('comp-jabar-2026', 'piala-gubernur-jawa-barat-2026', 'Piala Gubernur Paskibra Pelajar Jawa Barat 2026', 'PROVINCE', 'Jawa Barat', 'OPEN', '2026-10-15T08:00:00Z', '2026-11-05T23:59:00Z', 'Seleksi kontingen favorit tingkat regional Jawa Barat menuju tingkat nasional.', 89400, 6, 'DEMO')
ON CONFLICT (id) DO NOTHING;

INSERT INTO teams (id, competition_id, contingent_number, name, school, region, province, rank, verified_votes, tagline, leader_name, coach_name, demo_state) VALUES
  ('team-01', 'comp-nasional-2026', 'PLT-01', 'Paskibra Garuda Taruna', 'SMAN 8 Jakarta', 'Jakarta Selatan', 'DKI Jakarta', 1, 48920, 'Disiplin, Tangguh, Berintegritas', 'Muhammad Rizky Pratama', 'Bambang Sugiarto, S.Pd', 'DEMO'),
  ('team-02', 'comp-nasional-2026', 'PLT-04', 'Ksatria Dwi Warna', 'SMAN 3 Bandung', 'Kota Bandung', 'Jawa Barat', 2, 43150, 'Langkah Tegap Mengukir Prestasi', 'Ananda Putri Dewi', 'Dedi Kusnadi', 'DEMO'),
  ('team-03', 'comp-nasional-2026', 'PLT-09', 'Bhayangkara Muda Padmanaba', 'SMAN 3 Yogyakarta', 'Kota Yogyakarta', 'DI Yogyakarta', 3, 37880, 'Kesetiaan pada Merah Putih', 'Satria Wicaksono', 'Agus Priyono', 'DEMO'),
  ('team-04', 'comp-nasional-2026', 'PLT-02', 'Gita Patria Semesta', 'SMAN 1 Semarang', 'Kota Semarang', 'Jawa Tengah', 4, 29400, 'Semangat Pantang Menyerah', 'Bagus Setiawan', 'Sri Hartini, M.Pd', 'DEMO'),
  ('team-05', 'comp-nasional-2026', 'PLT-07', 'Prajurit Wijaya Kusuma', 'SMAN 5 Surabaya', 'Kota Surabaya', 'Jawa Timur', 5, 25190, 'Kebersamaan Paskibra Jawa Timur', 'Dimas Anggara', 'Hadi Purwanto', 'DEMO'),
  ('team-06', 'comp-nasional-2026', 'PLT-11', 'Wira Satya Banten', 'SMAN 1 Tangerang', 'Kota Tangerang', 'Banten', 6, 19800, 'Kobarkan Semangat Nasionalisme', 'Rian Firmansyah', 'Hendra Gunawan', 'DEMO'),
  ('team-07', 'comp-nasional-2026', 'PLT-03', 'Cakra Buana Denpasar', 'SMAN 1 Denpasar', 'Kota Denpasar', 'Bali', 7, 16540, 'Kearifan Nusantara dalam Formasi', 'I Wayan Gede Aditya', 'Made Sudarma', 'DEMO'),
  ('team-08', 'comp-nasional-2026', 'PLT-08', 'Andalas Muda Sakti', 'SMAN 1 Medan', 'Kota Medan', 'Sumatera Utara', 8, 13260, 'Tegas, Sigap, Tangkas', 'Zulham Efendi', 'Tengku Iskandar', 'DEMO')
ON CONFLICT (id) DO NOTHING;

INSERT INTO users (id, name, email, role, avatar_url, password_hash, created_at) VALUES
  ('usr-101', 'Hendra Wijaya', 'hendra.paskib@gmail.com', 'USER', 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&q=80', 'demo-scrypt-placeholder', '2026-10-01T00:00:00Z'),
  ('adm-001', 'Kapten Aris Munandar', 'admin.operasional@quickcountpaskib.id', 'ADMIN', NULL, 'demo-scrypt-placeholder', '2026-09-15T00:00:00Z')
ON CONFLICT (id) DO NOTHING;

INSERT INTO wallets (user_id, balance_rupiah, demo_state) VALUES
  ('usr-101', 75000, 'DEMO')
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO transactions (id, user_id, kind, title, subtitle, amount_rupiah, fee_rupiah, total_paid_rupiah, payment_method, status, reference_number, demo_state, created_at) VALUES
  ('trx-demo-01', 'usr-101', 'TOP_UP', 'Top Up Saldo E-Wallet', 'Metode: QRIS Instant (Simulasi Demo)', 50000, 0, 50000, 'QRIS (Semua E-Wallet)', 'SUCCESS', 'QC-TOPUP-992014', 'DEMO', '2026-10-22T07:15:00Z')
ON CONFLICT (id) DO NOTHING;

INSERT INTO audit_logs (id, actor_id, actor_name, actor_role, action, entity, details, created_at) VALUES
  ('aud-01', 'adm-001', 'Kapten Aris Munandar', 'ADMIN', 'VERIFIKASI_DATA', 'COMPETITION', 'Membuka periode voting Kejuaraan Paskibra Nasional 2026', '2026-10-22T01:00:00Z')
ON CONFLICT (id) DO NOTHING;
