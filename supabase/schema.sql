-- Munshi Ji Relational Schema (PostgreSQL / Supabase)
-- Designed for strict separation of Official Credit Data vs Private Commitments,
-- zero card credential storage, explicit consent logging, and immutable agreement versions.

create extension if not exists "pgcrypto";

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique,
  full_name text not null,
  email text unique,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'hi', 'mr')),
  role_context text not null default 'borrower',
  created_at timestamptz not null default now()
);

create table if not exists public.consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  consent_type text not null check (consent_type in ('credit_report_analysis', 'voice_script_generation')),
  granted boolean not null default false,
  consent_version text not null default 'v1.0',
  granted_at timestamptz not null default now()
);

create table if not exists public.credit_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  source_type text not null check (source_type in ('sample_demo', 'user_entered', 'verified_external')),
  official_score integer check (official_score is null or (official_score >= 300 and official_score <= 900)),
  utilisation_pct numeric(5,2),
  active_accounts_count integer not null default 0,
  on_time_payment_status text not null default 'Unknown',
  outstanding_dues_inr numeric(12,2) not null default 0,
  summary_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.credit_report_uploads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  consent_id uuid not null references public.consent_records(id),
  file_name text not null,
  source_label text not null check (source_label in ('sample_demo', 'user_entered')),
  findings_json jsonb not null default '[]'::jsonb,
  discrepancies_json jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- NOTE: Intentionally contains ZERO columns for card number, CVV, PIN, or OTP.
create table if not exists public.purchase_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.users(id),
  sponsor_id uuid not null references public.users(id),
  item_name text not null,
  merchant text not null,
  amount_inr numeric(12,2) not null check (amount_inr > 0),
  proposed_tenure_months integer not null check (proposed_tenure_months > 0),
  proposed_note text,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'simulated_purchased', 'completed')),
  created_at timestamptz not null default now()
);

create table if not exists public.purchase_sponsors (
  id uuid primary key default gen_random_uuid(),
  purchase_request_id uuid not null references public.purchase_requests(id) on delete cascade,
  sponsor_id uuid not null references public.users(id),
  decision text not null check (decision in ('accepted', 'rejected')),
  simulated_purchase_confirmed boolean not null default false,
  confirmed_at timestamptz,
  disclaimer_acknowledged boolean not null default false
);

create table if not exists public.private_agreements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  agreement_type text not null check (agreement_type in ('private_loan', 'purchase_reimbursement')),
  lender_or_sponsor_id uuid not null references public.users(id),
  borrower_id uuid not null references public.users(id),
  purchase_request_id uuid references public.purchase_requests(id),
  current_version_id uuid,
  status text not null default 'pending_acceptance' check (status in ('draft', 'pending_acceptance', 'active', 'disputed', 'settled')),
  created_at timestamptz not null default now()
);

create table if not exists public.agreement_versions (
  id uuid primary key default gen_random_uuid(),
  agreement_id uuid not null references public.private_agreements(id) on delete cascade,
  version_number integer not null default 1,
  principal_inr numeric(12,2) not null check (principal_inr > 0),
  interest_rate_pct numeric(5,2) not null default 0 check (interest_rate_pct >= 0),
  interest_type text not null check (interest_type in ('simple', 'compound')),
  duration_months integer not null check (duration_months > 0),
  repayment_frequency text not null check (repayment_frequency in ('monthly', 'biweekly', 'one_time')),
  installment_amount_inr numeric(12,2) not null,
  total_repayable_inr numeric(12,2) not null,
  late_fee_terms text not null default 'No late-payment fee specified.',
  borrower_obligations text not null,
  lender_or_sponsor_obligations text not null,
  other_material_terms text not null default '',
  lender_or_sponsor_accepted_at timestamptz,
  borrower_accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.agreement_audio (
  id uuid primary key default gen_random_uuid(),
  agreement_version_id uuid not null references public.agreement_versions(id) on delete cascade,
  language text not null check (language in ('en', 'hi', 'mr')),
  clause_key text not null,
  script_text text not null,
  audio_storage_path text,
  provider_mode text not null check (provider_mode in ('elevenlabs', 'demo_fallback')),
  created_at timestamptz not null default now(),
  unique (agreement_version_id, language, clause_key)
);

create table if not exists public.repayments (
  id uuid primary key default gen_random_uuid(),
  agreement_id uuid not null references public.private_agreements(id) on delete cascade,
  installment_number integer not null,
  due_date date not null,
  amount_due_inr numeric(12,2) not null,
  amount_paid_inr numeric(12,2) not null default 0,
  payment_reference text,
  receipt_note text,
  status text not null default 'upcoming' check (status in ('upcoming', 'paid', 'overdue')),
  recorded_by uuid references public.users(id),
  recorded_at timestamptz
);

create table if not exists public.credit_kundali (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references public.users(id) on delete cascade,
  share_official_summary boolean not null default false,
  share_private_summary boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.users(id),
  entity_type text not null,
  entity_id text not null,
  action text not null,
  summary text not null,
  metadata_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.disputes (
  id uuid primary key default gen_random_uuid(),
  agreement_id uuid not null references public.private_agreements(id) on delete cascade,
  raised_by uuid not null references public.users(id),
  category text not null,
  description text not null,
  status text not null default 'open' check (status in ('open', 'under_review', 'resolved')),
  created_at timestamptz not null default now()
);

-- Enable Row-Level Security (RLS) on all user tables
alter table public.users enable row level security;
alter table public.consent_records enable row level security;
alter table public.credit_profiles enable row level security;
alter table public.credit_report_uploads enable row level security;
alter table public.purchase_requests enable row level security;
alter table public.purchase_sponsors enable row level security;
alter table public.private_agreements enable row level security;
alter table public.agreement_versions enable row level security;
alter table public.agreement_audio enable row level security;
alter table public.repayments enable row level security;
alter table public.credit_kundali enable row level security;
alter table public.audit_logs enable row level security;
alter table public.disputes enable row level security;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  link_href text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.notifications enable row level security;
