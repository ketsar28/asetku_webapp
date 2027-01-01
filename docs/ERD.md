# Rancangan Database

AsetKu memakai 22 tabel MySQL. Sumber aslinya ada di `prisma/schema.prisma`; diagram di bawah memuat kolom yang paling penting untuk memahami hubungan antartabel. Diagram tampil langsung di GitHub, atau di VS Code dengan ekstensi *Markdown Preview Mermaid Support*.

```mermaid
erDiagram
  departments ||--o{ users : memiliki
  employees |o--o| users : "punya akun"
  categories ||--o{ assets : mengelompokkan
  users ||--o{ loan_requests : menyewa
  users ||--o{ purchases : membeli
  users ||--o{ asset_logs : mencatat
  users ||--o{ wallet_transactions : "mutasi dompet"
  users ||--o{ notifications : menerima
  users ||--o{ password_resets : meminta
  assets ||--o{ loan_requests : disewa
  assets ||--o{ purchases : dijual
  assets ||--o{ asset_logs : riwayat
  assets ||--o{ maintenance_records : dirawat
  assets ||--o{ stock_opname_items : diperiksa
  assets |o..o{ transactions : "dicatat (tanpa FK)"
  stock_opnames ||--o{ stock_opname_items : berisi
  employees ||--o{ payrolls : digaji
  employees ||--o{ overtime_requests : lembur
  employees ||--o{ reimbursements : mengklaim
  payrolls |o..o{ overtime_requests : "memuat (tanpa FK)"

  departments { int id PK string name string code UK }
  users { int id PK string email UK string password_hash enum role boolean is_active int token_version boolean must_change_password decimal wallet_balance string pin_hash int employee_id FK }
  categories { int id PK string name UK }
  assets { int id PK string asset_code UK string name int category_id FK enum condition enum status decimal purchase_cost decimal rental_rate string rental_unit decimal sale_price text specs }
  asset_logs { int id PK int asset_id FK enum action_type text description int performed_by FK }
  loan_requests { int id PK string request_number UK string group_no int user_id FK int asset_id FK date start_date date expected_return_date enum status decimal rental_fee decimal insurance_fee decimal vat_amount decimal total_amount string payment_status decimal fine_amount decimal damage_fee string extension_of }
  purchases { int id PK string order_number UK string group_no int user_id FK int asset_id FK enum status decimal price decimal insurance_fee decimal vat_amount decimal total_amount string payment_status datetime handed_over_at }
  maintenance_records { int id PK int asset_id FK date maintenance_date decimal cost string vendor enum status }
  stock_opnames { int id PK string name string status datetime closed_at }
  stock_opname_items { int id PK int opname_id FK int asset_id FK string status string checked_by }
  transactions { int id PK enum type string category decimal amount datetime tx_date string source int asset_id string ref_no string payment_method string approval datetime voided_at }
  wallet_transactions { int id PK int user_id FK string type decimal amount decimal balance_after string status }
  period_closes { int id PK string period UK string closed_by_name }
  budgets { int id PK string period string category decimal amount }
  reconciliations { int id PK string channel string bank decimal book_balance decimal actual_balance decimal diff }
  audit_logs { int id PK string action string entity text detail string user_name }
  employees { int id PK string employee_no UK string name string position decimal base_salary decimal allowance int kpi_score string status }
  payrolls { int id PK string slip_no UK int employee_id FK string period decimal kpi_bonus decimal overtime decimal bpjs decimal net string status }
  overtime_requests { int id PK int employee_id FK date work_date decimal hours string day_type decimal amount string status int payroll_id }
  reimbursements { int id PK string claim_no UK int employee_id FK string category decimal amount string receipt_url string status }
  notifications { int id PK int user_id FK string title string ref UK datetime read_at }
  password_resets { int id PK int user_id FK string token_hash UK datetime expires_at datetime used_at }
```

## Keputusan yang melandasi rancangan

| Keputusan | Alasan |
|---|---|
| Nilai uang memakai `DECIMAL(14,2)` | Tidak ada selisih pembulatan seperti pada bilangan pecahan biasa |
| `transactions` mengacu ke aset (`asset_id`) dan nomor pesanan (`ref_no`) tanpa foreign key | Riwayat keuangan tetap utuh walau data operasional berubah |
| Transaksi yang batal ditandai `voided_at` beserta alasannya | Buku kas tidak pernah kehilangan jejak |
| `source` pada transaksi membedakan asal uang, misalnya `rental`, `rental_vat`, `sale`, `capital`, `tax_vat` | Setoran modal dan PPN tidak tercampur dengan pendapatan atau beban |
| Satu baris pesanan untuk satu aset, diikat oleh `group_no` | Tiap aset dalam satu keranjang bisa disetujui atau ditolak sendiri |
| `token_version` pada pengguna | Mengganti password langsung mengakhiri sesi di perangkat lain |
| Unik `(employee_id, period)` pada gaji, `(period, category)` pada anggaran, dan `(opname_id, asset_id)` pada opname | Data ganda ditolak oleh database, bukan hanya oleh aplikasi |
