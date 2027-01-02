-- A 4-digit code the user enters with each deposit as proof of identity.
alter table requests add column secret_code text;
