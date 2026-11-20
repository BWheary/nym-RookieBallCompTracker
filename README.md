# Rookie Ball Competition Tracker

Player-facing weekly hitting competition leaderboard for academy Hitting Ops.

Practice results matter. Players compete across four pillars — **Damage**, **Decisions**, **Launch Quality**, and **Bat to Ball**. One successful rep equals one point. Every Sunday the roster is regrouped into **Group One**, **Group Two**, and **Group Three** from that week’s totals. The Group One champion is called out on the board.

## What’s in v1

- Player leaderboard with three competitive groups
- Pillar breakdown and weekly week selector
- Promotion / relegation indicators and a short Sunday trail per player
- Seeded sample roster and three weeks of results (coach entry comes next)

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
