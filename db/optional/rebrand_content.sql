-- OPTIONAL. Not part of db/migrations, so db-migrate.mjs never runs it. The public pages already show the
-- new name (src/lib/server/content.ts). Run this by hand (for example in the Neon SQL editor) only if you
-- also want the stored rows renamed, so the admin editor shows the new name too.
-- Rename the old brand in text stored in the database: the public FAQ and the editable website text.
-- Data only: no table, column, constraint or function changes. Safe to run more than once.
-- The match is case-sensitive, so lowercase addresses such as email addresses and web links are left
-- as they are. Change those in the admin console once the new addresses exist.

update faqs
   set question = replace(replace(replace(question, 'Veltrixtoken', 'Zytrixtoken'), 'VeltrixToken', 'Zytrixtoken'), 'VELTRIXTOKEN', 'ZYTRIXTOKEN'),
       answer = replace(replace(replace(answer, 'Veltrixtoken', 'Zytrixtoken'), 'VeltrixToken', 'Zytrixtoken'), 'VELTRIXTOKEN', 'ZYTRIXTOKEN'),
       updated_at = now()
 where question ~ 'Veltrixtoken|VeltrixToken|VELTRIXTOKEN' or answer ~ 'Veltrixtoken|VeltrixToken|VELTRIXTOKEN';

update site_content
   set value = replace(replace(replace(value, 'Veltrixtoken', 'Zytrixtoken'), 'VeltrixToken', 'Zytrixtoken'), 'VELTRIXTOKEN', 'ZYTRIXTOKEN'),
       updated_at = now()
 where value ~ 'Veltrixtoken|VeltrixToken|VELTRIXTOKEN';
