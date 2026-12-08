import { list, del } from '@vercel/blob';

const token = process.env.BLOB_READ_WRITE_TOKEN;
if (!token) {
  console.error('Set BLOB_READ_WRITE_TOKEN in your environment first.');
  process.exit(1);
}

const args = process.argv.slice(2);
const deleteAll = args.includes('--delete-all');
const olderThanIdx = args.indexOf('--delete-older-than');
const olderThanDays = olderThanIdx !== -1 ? Number(args[olderThanIdx + 1]) : null;
const largestIdx = args.indexOf('--delete-largest');
const largestN = largestIdx !== -1 ? Number(args[largestIdx + 1]) : null;

async function listAll() {
  const blobs = [];
  let cursor;
  do {
    const res = await list({ token, cursor, limit: 1000 });
    blobs.push(...res.blobs);
    cursor = res.hasMore ? res.cursor : undefined;
  } while (cursor);
  return blobs;
}

function fmtBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}

const blobs = await listAll();
const totalBytes = blobs.reduce((sum, b) => sum + b.size, 0);
console.log(`Found ${blobs.length} blobs, total ${fmtBytes(totalBytes)}\n`);

const sortedBySize = [...blobs].sort((a, b) => b.size - a.size);

let toDelete = [];
if (deleteAll) {
  toDelete = blobs;
} else if (olderThanDays !== null) {
  const cutoff = Date.now() - olderThanDays * 24 * 60 * 60 * 1000;
  toDelete = blobs.filter((b) => new Date(b.uploadedAt).getTime() < cutoff);
} else if (largestN !== null) {
  toDelete = sortedBySize.slice(0, largestN);
} else {
  console.log('Dry run (top 30 largest blobs shown). Pass a flag to actually delete:');
  console.log('  --delete-older-than <days>  --delete-largest <n>  --delete-all\n');
  for (const b of sortedBySize.slice(0, 30)) {
    console.log(`${fmtBytes(b.size).padStart(10)}  ${b.uploadedAt}  ${b.pathname}`);
  }
  process.exit(0);
}

if (toDelete.length === 0) {
  console.log('Nothing matched the deletion criteria.');
  process.exit(0);
}

const deleteBytes = toDelete.reduce((sum, b) => sum + b.size, 0);
console.log(`About to delete ${toDelete.length} blobs, freeing ${fmtBytes(deleteBytes)}:`);
for (const b of toDelete) {
  console.log(`  ${fmtBytes(b.size).padStart(10)}  ${b.uploadedAt}  ${b.pathname}`);
}

await del(toDelete.map((b) => b.url), { token });
console.log('\nDone.');
