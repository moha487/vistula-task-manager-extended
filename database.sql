-- Vistula Task Manager Extended – database for Practical Assignment 2
-- Run once in a NEW Supabase project (SQL Editor -> New query -> Run).
-- This is a separate demonstration database, so the Assignment 1 database is not changed.

-- 1. Categories table (the "one" side of the relationship)
create table categories (
  id   bigint generated always as identity primary key,
  name text not null
);

-- 2. Tasks table (the "many" side of the relationship)
--    category_id is a FOREIGN KEY referencing categories.id:
--    each task belongs to one category, one category can have many tasks.
create table tasks (
  id          bigint generated always as identity primary key,
  title       text not null,
  description text,
  completed   boolean not null default false,
  category_id bigint not null references categories (id)
);

-- Index on the foreign key so filtering by category is fast
create index tasks_category_id_idx on tasks (category_id);

-- 3. Row Level Security (RLS)
--    RLS is switched on, then policies allow the public "anon" role
--    exactly the operations the demo app needs.
alter table categories enable row level security;
alter table tasks      enable row level security;

create policy "Anyone can read categories"   on categories for select to anon using (true);
create policy "Anyone can add categories"    on categories for insert to anon with check (true);

create policy "Anyone can read tasks"        on tasks for select to anon using (true);
create policy "Anyone can add tasks"         on tasks for insert to anon with check (true);
create policy "Anyone can update tasks"      on tasks for update to anon using (true) with check (true);
create policy "Anyone can delete tasks"      on tasks for delete to anon using (true);

-- Table privileges for the anon role (RLS policies above still apply)
grant select, insert on categories to anon;
grant select, insert, update, delete on tasks to anon;

-- 4. Example data
insert into categories (name) values ('University'), ('Work'), ('Personal');

insert into tasks (title, description, completed, category_id) values
  ('Finish Team Project assignment', 'Categories, filters and statistics page', false, 1),
  ('Study for Discrete Mathematics exam', 'Sets, relations and number theory', false, 1),
  ('Submit DCS lab report', 'Report and NetBeans project in one zip', true, 1),
  ('Update alumni LinkedIn page', 'Post this week''s news', false, 2),
  ('Reply to alumni emails', null, true, 2),
  ('Buy groceries', 'Milk, bread, eggs', false, 3),
  ('Call family', null, true, 3);
