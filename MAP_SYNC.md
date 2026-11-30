# Map Sync Setup

The map tab works locally without cloud sync. It only shows the current device location.

To let two people see each other in real time, enable Supabase in `config/client.config.ts` and create this table:

```sql
create table if not exists public.couple_locations (
  room_code text not null,
  device_id text not null,
  label text not null,
  latitude double precision not null,
  longitude double precision not null,
  updated_at timestamptz not null default now(),
  primary key (room_code, device_id)
);
```

For a production customer, add Row Level Security policies before enabling this. A plain room code is convenient for tests, but not strong privacy protection.

