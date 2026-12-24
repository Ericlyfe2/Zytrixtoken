-- Stage-gated withdrawal system.
-- stage: null = neutral (no withdrawals), 0-4 progression.
-- blocked: admin-controlled flag; stage 3 auto-blocks until admin unblocks.
-- total_deposited: running total of approved deposit amounts (pesewas), powers the 10% gate.

alter table members add column if not exists stage smallint check (stage is null or stage between 0 and 4);
alter table members add column if not exists blocked boolean not null default false;
alter table members add column if not exists total_deposited bigint not null default 0 check (total_deposited >= 0);

-- Backfill total_deposited from existing approved deposits.
update members m
   set total_deposited = coalesce((
     select sum(r.amount) from requests r
      where r.member_id = m.id and r.type = 'deposit' and r.status = 'approved'
   ), 0);

-- Update approve_request to increment total_deposited on deposit approval
-- and auto-promote stage when cumulative deposits reach the threshold.
create or replace function approve_request(p_request uuid, p_admin uuid, p_note text default null)
returns requests
language plpgsql
as $$
declare r requests; new_total bigint; current_stage smallint;
begin
  select * into r from requests where id = p_request for update;
  if not found then raise exception 'request_not_found'; end if;
  if r.status <> 'pending' then raise exception 'already_decided'; end if;

  if r.type = 'deposit' then
    -- Credit the paid amount to withdrawable balance and promo part separately.
    update members
       set balance = balance + r.amount,
           promo_balance = promo_balance + r.promo_credit,
           total_deposited = total_deposited + r.amount
     where id = r.member_id
     returning total_deposited, stage into new_total, current_stage;

    -- Auto-promote: neutral (null) -> stage 0 when cumulative deposits reach 100000 (GHS 1000).
    if current_stage is null and new_total >= 100000 then
      update members set stage = 0 where id = r.member_id;
    end if;
  end if;
  -- A withdrawal was already deducted by create_withdrawal, so nothing moves here.

  update requests
     set status = 'approved', decided_at = now(), decided_by = p_admin,
         note = coalesce(nullif(trim(coalesce(p_note, '')), ''), note)
   where id = p_request
   returning * into r;

  insert into audit_log (actor_id, action, target_id, detail)
  values (p_admin, 'approve_request', p_request,
          jsonb_build_object('type', r.type, 'amount', r.amount, 'credit', r.credit, 'promo_credit', r.promo_credit));

  return r;
end $$;
