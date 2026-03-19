# Neo CRM - AI & Automation Engineer Assignment

A production-quality, lightweight Sales CRM designed to manage WhatsApp leads from Google Sheets, run them through a smart assignment engine, and display them in real-time on a playful, Neo-Brutalist dashboard.

## 🚀 Setup Instructions

### 1. Supabase Initialization
1. Create a new project on [Supabase.com](https://supabase.com/).
2. Go to **SQL Editor** and run the contents of `supabase/migrations/20260226000000_schema.sql`. This sets up the tables, smart assignment PL/pgSQL function, the triggers, and configures `.leads`, `.lead_assignments`, and `.callers` for realtime updates.
3. Deploy the webhook function:
   ```bash
   npx supabase functions deploy webhook-leads
   ```

### 2. Frontend Initialization
1. Ensure Node.js is installed.
2. Under the `crm-app/` directory, create a `.env.local` file:
   ```env
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```
3. Install dependencies and start the dev server:
   ```bash
   npm install
   npm run dev
   ```

### 3. Automation Setup (n8n/Make/Zapier)
1. **Trigger Component**: Google Sheets (Watch for New Row).
2. **Action Component**: HTTP Request / Webhook.
   - **Method**: `POST`
   - **URL**: `https://[YOUR_SUPABASE_REF].supabase.co/functions/v1/webhook-leads`
   - **Authentication**: Bearer Token (Use the Supabase Service Role Key)
   - **Payload Content**:
     ```json
     {
       "name": "{{$json.Name}}",
       "phone": "{{$json.Phone}}",
       "timestamp": "{{$json.Timestamp}}",
       "lead_source": "{{$json.Source}}",
       "city": "{{$json.City}}",
       "state": "{{$json.State}}",
       "metadata": {}
     }
     ```

---

## 🏗️ Architecture Explanation

The architecture is designed to be purely serverless, eliminating the need for a persistent mid-tier Node/Python backend.

1. **Ingestion Layer**: Using automation platforms (Make/n8n) we listen to Google Sheets. The webhook hits a Supabase Edge Function to insert the lead safely.
2. **Logic Layer (Postgres Functions)**: Directly within the database, a Postgres SQL `TRIGGER` executes a `PL/pgSQL` function (`assign_lead_fn`) immediately *after* the lead is inserted. This ensures atomic operations and consistency.
3. **Frontend Layer**: A React + Vite SPA using Tailwind CSS (customized for Neo-Brutalism). It hooks into `Supabase Realtime`, allowing the UI to instantly update the moment the Postgres Trigger finishes inserting an assignment record.

---

## 🗄️ Database Design

The schema follows third normal form (3NF) principles:
- **`leads`**: Master table for incoming contacts.
- **`callers`**: The sales team. Stores their daily capacities and assigned regions (arrays).
- **`lead_assignments`**: Pivot table associating leads to callers, storing the timestamp and the exact rule that caused the match (`state_match` vs `global_fallback`).
- **`caller_daily_stats`**: Tracks how many leads each caller has received for a specific date, enforcing cap constraints. Used for fast `$lt` lookups.
- **`round_robin_pointer`**: Optimization table. Instead of calculating round-robin state via heavy aggregations, we track the *last assigned caller* for each state pool.

---

## 🧠 Smart Assignment Logic Explanation

The assignment logic fires directly via Postgres trigger:

1. **Rule 1 — State Match**: Find callers whose `assigned_states` array contains the incoming lead's state.
2. **Rule 2 — Daily Cap**: From that list, filter out any caller whose record in `caller_daily_stats` (for `current_date`) is `>= daily_lead_cap`.
3. If no callers match or all are capped, it falls back to a **GLOBAL** search (ignoring state array, but still respecting caps).
4. **Rule 3 — Round Robin Fairness**: Taking the eligible array of IDs, it checks `round_robin_pointer` to find who was last assigned in this pool. It locates their index in the array, selects the *next* index (+1), and loops back to zero if it reaches the end.
5. Finally, the function increments the caller's daily load, establishes the `lead_assignment` record, and updates the pointer. All in one atomic database transaction.

---

## 📈 Scalability Discussion

**What if we scale to 100k+ leads/day or beyond?**

- **Database Locks**: When multiple webhook requests hit Supabase at exactly the same millisecond, Postgres triggers handle rows sequentially. At extreme loads (1M+ rows/day), row-level locks on `caller_daily_stats` and `round_robin_pointer` might cause lock contention.
- **Queue/Worker Architecture**: To solve lock contention, we would decouple the assignment engine from the DB `TRIGGER`. We would dump the lead into a Redis Queue or Kafka stream, and spin up isolated workers (e.g., in Go or Rust) to process assignments sequentially.
- **Multi-sheet Ingestion**: The webhook is generic. Multiple sheets can hit the same `/webhook-leads` endpoint as long as the automation tool normalizes the keys (`name`, `phone`, etc.).
- **AI Lead Scoring / Predictive Matching**: Before inserting into Postgres, the webhook could forward the lead to an LLM (e.g., OpenAI/Gemini) to generate a Lead Score, then write the score to the `leads.metadata` column. The SQL assignment query could then be updated to prioritize callers with the highest historical close-rates for high-scoring leads.
- **Daily Cap Resets across Timezones**: Currently, constraints default to UTC `current_date`. At scale, we would store the caller's localized timezone, and use an edge computing cron job to securely "reset" stats based on localized midnight intervals.

---

## 🛠 Improvements with more time
- Adding robust `RSL` (Row Level Security) policies to Supabase.
- Full context-provider for the Supabase Realtime socket inside React.
- Expanding the frontend dashboard to display full chart visualizations for Caller Workloads.
