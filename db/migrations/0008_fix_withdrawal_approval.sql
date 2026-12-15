-- Bug: approve_request adds the amount back to members.balance when it approves a withdrawal.
-- create_withdrawal already took the amount out, so the member is paid by hand and also keeps the money.
-- Fix: approving a withdrawal changes no balance. Deposits and rejections behave exactly as before.
--
-- It does not correct balances already affected. This read-only query lists the approved
-- withdrawals whose amounts were credited back. Correct each member with "Remove money" in the
-- admin console's Wallet management, after checking the member has not already been corrected:
--
--   select r.ref, r.amount / 100.0 as cedis, r.decided_at, m.username, m.balance / 100.0 as balance_now
--     from requests r join members m on m.id = r.member_id
--    where r.type = 'withdrawal' and r.status = 'approved'
--    order by r.decided_at;

create or replace function approve_request(p_request uuid, p_admin uuid, p_note text default null)
returns requests
language plpgsql
as $$
declare r requests;
begin
  select * into r from requests where id = p_request for update;
  if not found then raise exception 'request_not_found'; end if;
  if r.status <> 'pending' then raise exception 'already_decided'; end if;

  if r.type = 'deposit' then
    -- The money paid becomes withdrawable; the promotional part does not.
    update members
       set balance = balance + r.amount,
           promo_balance = promo_balance + r.promo_credit
     where id = r.member_id;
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
