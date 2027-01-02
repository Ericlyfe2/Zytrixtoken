-- Make pin_hash optional so accounts can be created without a secret code.
alter table members alter column pin_hash drop not null;
