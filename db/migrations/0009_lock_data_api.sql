-- Keep the Neon Data API away from the app's own functions.
--
-- Postgres lets everyone (PUBLIC) run a new function, and the Data API turns any
-- function a role may run into POST /rest/v1/rpc/<name>. The Data API roles
-- (anonymous, authenticated) have no table grants, so calls fail today, but
-- approve_request, adjust_wallet and the rest move money and must not be reachable
-- at all. The app connects as the owner, which keeps its rights.
--
-- Privileges only: no table, column, data or function body changes.
-- Functions that belong to extensions (pgcrypto) are left as they are.

do $$
declare
  fn regprocedure;
  api_role text;
begin
  for fn in
    select p.oid::regprocedure
      from pg_proc p
     where p.pronamespace = 'public'::regnamespace
       and not exists (
         select 1 from pg_depend d
          where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e'
       )
  loop
    execute format('revoke execute on function %s from public', fn);
    foreach api_role in array array['anonymous', 'authenticated'] loop
      if exists (select 1 from pg_roles where rolname = api_role) then
        execute format('revoke execute on function %s from %I', fn, api_role);
      end if;
    end loop;
  end loop;
end
$$;

-- Functions added later by this role start closed too.
alter default privileges in schema public revoke execute on functions from public;
