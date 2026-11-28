# Vistula Task Manager Extended

Practical Assignment – Advanced Task Manager & Team Collaboration, Team Project – IT, Vistula University.

An extended Task Manager built with plain HTML, CSS and JavaScript. Data is stored in Supabase (PostgreSQL) and accessed through the Supabase REST API. The site is hosted on GitHub Pages. There is no separate backend server.

- **Student ID:** 73180
- **Live application:** https://mohamedayad-73180.github.io/vistula-task-manager-extended/
- **Statistics page:** https://mohamedayad-73180.github.io/vistula-task-manager-extended/statistics.html
- **Application info:** https://mohamedayad-73180.github.io/vistula-task-manager-extended/info.json
- **Repository:** https://github.com/mohamedayad-73180/vistula-task-manager-extended

## Features

- Display, create, edit and delete tasks
- Mark tasks as completed or incomplete
- Display categories and create new categories
- Assign a category to a task and change the category of an existing task
- Category name shown next to each task
- Filter tasks by category and by completion status (both filters can be combined, e.g. only incomplete tasks in *University*)
- REST API Demo section that runs each required request and shows the real response
- Statistics page (added by my partner through a Pull Request)
- All data is stored in Supabase and stays after refreshing the page

## Database structure

The database is a separate demonstration Supabase project, so the Assignment 1 database is not changed. The SQL is in [`database.sql`](database.sql).

**`categories`**

| Column | Type | Rules |
|--------|------|-------|
| id | BIGINT | Primary key, generated automatically |
| name | TEXT | Required |

**`tasks`**

| Column | Type | Rules |
|--------|------|-------|
| id | BIGINT | Primary key, generated automatically |
| title | TEXT | Required |
| description | TEXT | Optional |
| completed | BOOLEAN | Default `false` |
| category_id | BIGINT | Foreign key referencing `categories.id` |

Row Level Security is enabled on both tables. Policies allow the public `anon` role to read and add categories, and to read, add, update and delete tasks. Only the public publishable key is used in `config.json`; no secret keys, service role keys or passwords are published.

## Relationship between tasks and categories

This is a **one-to-many** relationship. `tasks.category_id` is a foreign key that points to `categories.id`:

- each task belongs to **one** category,
- one category can contain **many** tasks.

The database rejects a task whose `category_id` does not exist in `categories`. Because of the foreign key, Supabase can return the related category name in the same request with `select=*,categories(name)`.

## Example REST API requests

Base URL: `https://PROJECT_ID.supabase.co/rest/v1`
Every request sends the header `apikey: <publishable key>`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/categories?select=*` | Retrieve all categories |
| POST | `/categories` | Create a category, body: `{"name": "Sport"}` |
| GET | `/tasks?select=*,categories(name)` | Retrieve tasks together with category names |
| GET | `/tasks?category_id=eq.1` | Retrieve tasks from category 1 (University) |
| GET | `/tasks?completed=eq.false` | Retrieve incomplete tasks |
| PATCH | `/tasks?id=eq.1` | Update a task, e.g. body: `{"category_id": 2}` |
| POST | `/tasks` | Create a task, body: `{"title": "...", "category_id": 1}` |
| DELETE | `/tasks?id=eq.1` | Delete a task |

Filters can be combined, for example incomplete University tasks:

```
GET /tasks?select=*,categories(name)&category_id=eq.1&completed=eq.false
```

## Team Collaboration (Pull Requests)

- **My partner's Pull Request to my repository (statistics page):** PR_LINK_IN_MY_REPO
- **My Pull Request to my partner's repository (statistics page):** PR_LINK_IN_PARTNER_REPO

## Files

- `index.html` – main page
- `app.js` – application logic (fetch + Supabase REST API)
- `style.css` – styling
- `config.json` – public Supabase configuration
- `info.json` – application information
- `statistics.html` – statistics page (added by my partner via Pull Request)
- `database.sql` – SQL to create the tables, relationship, RLS policies and example data
- `README.md` – this file
