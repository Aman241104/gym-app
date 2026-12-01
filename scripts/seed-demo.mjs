// Seed the recruiter demo user ("demo") with INVENTED training data (a believable 8-week push/pull/legs block with
// progressive overload) so "Try demo" shows a real dashboard. Never copies the owner's data. Wipes previous demo rows
// first, so re-running also resets anything visitors logged.   node --env-file=.env.local scripts/seed-demo.mjs
import pg from "pg";
import dns from "node:dns/promises";

const DEMO = "demo";
const PLAN = {
  Push: [["Bench Press", 50], ["Overhead Press", 30], ["Incline Dumbbell Press", 18], ["Tricep Pushdown", 20]],
  Pull: [["Deadlift", 80], ["Lat Pulldown", 45], ["Barbell Row", 45], ["Bicep Curl", 12]],
  Legs: [["Squat", 70], ["Romanian Deadlift", 55], ["Leg Press", 120], ["Calf Raise", 40]],
};
const days = ["Push", "Pull", "Legs"];
const workouts = [];
for (let i = 0; i < 24; i++) { // 3 sessions a week for 8 weeks, newest last
  const week = Math.floor(i / 3), type = days[i % 3];
  const date = new Date(Date.now() - (56 - week * 7 - (i % 3) * 2) * 864e5);
  const exercises = PLAN[type].map(([name, start]) => ({
    name, sets: [0, 1, 2].map((s) => ({ reps: 8 + ((s + week) % 3), weight: Math.round((start * (1 + week * 0.025)) / 2.5) * 2.5 })),
  }));
  workouts.push({ date, exercises, clientId: `demo-${i}` });
}
// The local router's DNS sometimes can't resolve Neon: resolve via 1.1.1.1 and keep the hostname for TLS/SNI.
const url = new URL(process.env.DATABASE_URL);
const r = new dns.Resolver(); r.setServers(["1.1.1.1"]);
const [ip] = await r.resolve4(url.hostname);
const db = new pg.Client({ host: ip, port: Number(url.port || 5432), user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password), database: url.pathname.slice(1), ssl: { servername: url.hostname } });
await db.connect();
for (const t of ["workouts", "routines", "runs", "food_logs", "items", "user_settings"]) {
  await db.query(`delete from ${t} where user_id = $1`, [DEMO]);
}
for (const w of workouts) {
  await db.query("insert into workouts (user_id, client_id, date, exercises) values ($1, $2, $3, $4)",
    [DEMO, w.clientId, w.date, JSON.stringify(w.exercises)]);
}
for (const [name, ex] of Object.entries(PLAN)) {
  await db.query("insert into routines (user_id, name, exercises) values ($1, $2, $3)", [DEMO, `${name} day`, JSON.stringify(ex.map(([n]) => n))]);
}
console.log(`demo seeded: ${workouts.length} workouts, ${Object.keys(PLAN).length} routines`);
await db.end();
