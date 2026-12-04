const args = new Set(process.argv.slice(2));

if (args.has("--help") || args.has("-h")) {
  console.log(`Magical Athlete bot simulation runner

Usage: npm run sim -- --games <count> --seed <seed>

The runner is not enabled yet. It requires the movement engine, ability engine,
and legal-action service so simulated games use exactly the same rules as humans.`);
  process.exit(0);
}

console.error(
  "Bot simulations are not enabled in the foundation milestone. " +
    "No games were run; this is not a successful simulation result."
);
process.exit(1);
