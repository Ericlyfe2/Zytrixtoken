/* Lets an administrator view the member's current password (encrypted at rest). */
alter table members add column if not exists password_cipher text;
