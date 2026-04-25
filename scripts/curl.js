const args = process.argv.slice(2);
const url = args.find(a => !a.startsWith("-"));
if (!url) process.exit(1);
fetch(url, { redirect: "follow" })
  .then(r => r.text())
  .then(t => process.stdout.write(t))
  .catch(e => { console.error(e.message); process.exit(1); });
