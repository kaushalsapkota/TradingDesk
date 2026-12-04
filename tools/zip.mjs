#!/usr/bin/env node
// Package the project into dist/Kaushals-Trading-Desk-standalone.zip (no dependencies).
// Leaves out node_modules, dist, test screenshots, local stores and secrets (.env).
import { readFileSync, writeFileSync, readdirSync, lstatSync, statSync, mkdirSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "dist", "Kaushals-Trading-Desk-standalone.zip");
const PREFIX = "kaushals-trading-desk/";
const SKIP_DIRS = new Set(["node_modules", "dist", ".git", ".vercel", ".netlify", ".dev-store", ".dev-store-test", "shots", "__pycache__"]);
const SKIP_FILES = new Set([".env", ".DS_Store", "package-lock.json.bak"]);

function walk(dir, out = []) {
  for (const name of readdirSync(dir).sort()) {
    const p = path.join(dir, name);
    const st = lstatSync(p);
    if (st.isSymbolicLink()) continue;
    if (st.isDirectory()) { if (!SKIP_DIRS.has(name)) walk(p, out); }
    else if (!SKIP_FILES.has(name) && !(name.startsWith(".env.") && name !== ".env.example")) out.push(p);
  }
  return out;
}

const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function dosTime(d) {
  return { time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date: ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() };
}

const files = walk(ROOT);
const locals = [], centrals = [];
let offset = 0;
for (const f of files) {
  const name = Buffer.from(PREFIX + path.relative(ROOT, f).split(path.sep).join("/"));
  const data = readFileSync(f);
  const comp = deflateRawSync(data, { level: 9 });
  const useDeflate = comp.length < data.length;
  const body = useDeflate ? comp : data;
  const crc = crc32(data);
  const { time, date } = dosTime(statSync(f).mtime);
  const exec = /\.(sh|mjs)$/.test(f) && (statSync(f).mode & 0o111);
  const lh = Buffer.alloc(30);
  lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(useDeflate ? 8 : 0, 8);
  lh.writeUInt16LE(time, 10); lh.writeUInt16LE(date, 12); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(body.length, 18); lh.writeUInt32LE(data.length, 22);
  lh.writeUInt16LE(name.length, 26); lh.writeUInt16LE(0, 28);
  const ch = Buffer.alloc(46);
  ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(0x031e, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8); ch.writeUInt16LE(useDeflate ? 8 : 0, 10);
  ch.writeUInt16LE(time, 12); ch.writeUInt16LE(date, 14); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(body.length, 20); ch.writeUInt32LE(data.length, 24);
  ch.writeUInt16LE(name.length, 28); ch.writeUInt32LE(((exec ? 0o100755 : 0o100644) << 16) >>> 0, 38); ch.writeUInt32LE(offset, 42);
  locals.push(lh, name, body);
  centrals.push(ch, name);
  offset += lh.length + name.length + body.length;
}
const cdir = Buffer.concat(centrals);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(cdir.length, 12); end.writeUInt32LE(offset, 16);
mkdirSync(path.dirname(OUT), { recursive: true });
writeFileSync(OUT, Buffer.concat([...locals, cdir, end]));
console.log(`wrote ${path.relative(ROOT, OUT)}: ${files.length} files, ${(statSync(OUT).size / 1024).toFixed(0)} KB`);
