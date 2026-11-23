# Rookie Ball Competition Tracker

Player-facing weekly hitting competition leaderboard for academy Hitting Ops.

Practice results matter. Players compete across four pillars — **Damage**, **Decisions**, **Launch Quality**, and **Bat to Ball**. One successful rep equals one point. Every Sunday the roster is regrouped into **Group One**, **Group Two**, and **Group Three** from that week’s totals. The Group One champion is called out on the board.

## What’s in v1

- Home complex toggle: **Dominican Academy** vs **Saint Lucie Complex**
- Player leaderboard with three competitive groups (scoped to the selected complex)
- Pillar breakdown and weekly week selector
- Promotion / relegation indicators and a short Sunday trail per player
- **Launch Quality** pillar: cinematic 3D Line Drive Window (regulation diamond, five screens, 8°–32° success volume, green/red flights) plus soccer-style % leaderboard with promotion / relegation zones
- Cafeteria presentation mode at `/pillars/launchQuality/present`, still + WebM loop export from the pillar controls
- Seeded sample roster and three weeks of results (coach entry comes next)

Complex selection is app-wide. Future coach-entered rosters, points, and Sunday
group assignments must store a `complex` / `complexId` and follow the active toggle.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3847](http://localhost:3847).

## Stack

Next.js (App Router), TypeScript, Tailwind CSS.

## Next

Coach hand-chart input, then wire into the DSL Hitting Schedule.
