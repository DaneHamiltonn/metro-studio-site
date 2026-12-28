// Stops personal details reaching this public repository or the website.
//   node tools/privacy-check.mjs                 checks every tracked file and every commit
//   node tools/privacy-check.mjs --push          used by the pre-push hook: checks only what is about to be sent
// Extra private patterns (one regular expression per line) can be kept OUTSIDE this public
// repository, in ~/.config/metro-studio/private-patterns.txt. It can't read text inside a picture.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const git = (...a) => execFileSync('git', a, { maxBuffer: 1 << 28 });
const lines = (b) => b.toString().split('\n').filter(Boolean);

// Addresses that are meant to be public.
const PUBLIC = [/^hello@metro-studio\.co\.uk$/i, /@users\.noreply\.github\.com$/i, /^(noreply|support)@github\.com$/i, /^noreply@anthropic\.com$/i];
const EMAIL = /[\w.%+[\]-]+@[a-z\d-]+(?:\.[a-z\d-]+)*\.[a-z]{2,}/gi;
const RULES = [
  [/(?:\/Users|\/home)\/(?!runner\b)[\w.-]+|[A-Z]:\\Users\\[\w.-]+/g, 'a folder path containing a computer username'],
  [/[\w-]+\.local\b(?![\w(.-])/g, 'a computer name'],
  [/\w+(?:['’]s[ -]|-)(?:MacBook|iMac|Mac[ -](?:mini|Studio|Pro))\b[\w -]*/gi, 'a computer name'],
];
const own = path.join(os.homedir(), '.config/metro-studio/private-patterns.txt');
if (fs.existsSync(own)) for (const l of lines(fs.readFileSync(own))) if (!l.startsWith('#')) RULES.push([new RegExp(l, 'gi'), 'a private name']);

const found = new Set();
function scan(text, where) {
  for (const [e] of text.matchAll(EMAIL)) if (!PUBLIC.some((p) => p.test(e))) found.add(`${where}: an email address (${mask(e)})`);
  for (const [re, what] of RULES) for (const [m] of text.matchAll(re)) found.add(`${where}: ${what} (${mask(m)})`);
}
// The logs of a public repository are public too, so never print the whole thing.
const mask = (s) => `${s.slice(0, 3)}…, ${s.length} characters`;

// Hidden details inside pictures: owner, location, editing notes.
function picture(b, where) {
  const parts = [];
  if (b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i + 4 < b.length && b[i] === 0xff && b[i + 1] !== 0xda; i += 2 + b.readUInt16BE(i + 2)) if ([0xe1, 0xed, 0xfe].includes(b[i + 1])) parts.push(b.subarray(i + 4, i + 2 + b.readUInt16BE(i + 2)));
  } else if (b.toString('latin1', 1, 4) === 'PNG') {
    for (let i = 8; i + 12 <= b.length; i += 12 + b.readUInt32BE(i)) if (['tEXt', 'zTXt', 'iTXt', 'eXIf'].includes(b.toString('latin1', i + 4, i + 8))) parts.push(b.subarray(i + 8, i + 8 + b.readUInt32BE(i)));
  } else if (b.toString('latin1', 8, 12) === 'WEBP') {
    for (let i = 12; i + 8 <= b.length;) { const n = b.readUInt32LE(i + 4); if (['EXIF', 'XMP '].includes(b.toString('latin1', i, i + 4))) parts.push(b.subarray(i + 8, i + 8 + n)); i += 8 + n + (n & 1); }
  }
  for (const p of parts) {
    scan(p.toString('utf8'), `${where} (hidden details)`);
    if (/exif:GPS|GPSLatitude/.test(p.toString('latin1'))) found.add(`${where}: the location where it was taken`);
    const at = p.indexOf('Exif\0\0') === 0 ? 6 : 0, t = p.subarray(at), le = t.toString('latin1', 0, 2) === 'II';
    if (!le && t.toString('latin1', 0, 2) !== 'MM') continue;
    const u16 = (o) => (o + 2 <= t.length ? (le ? t.readUInt16LE(o) : t.readUInt16BE(o)) : 0), u32 = (o) => (o + 4 <= t.length ? (le ? t.readUInt32LE(o) : t.readUInt32BE(o)) : 0);
    const ifd = u32(4);
    for (let n = 0; n < u16(ifd); n++) {
      const tag = u16(ifd + 2 + n * 12);
      if (tag === 0x8825) found.add(`${where}: the location where it was taken`);
      if (tag === 0x013b) found.add(`${where}: the name of its author`);
    }
  }
}

const seen = new Set();
function file(hash, name) {
  if (seen.has(hash + name)) return;
  seen.add(hash + name);
  scan(name, `File name ${name}`);
  // Published lists of other people's code: their authors' addresses are already public.
  if (name === 'package-lock.json' || /(^|\/)(OFL|LICENSE)\.txt$/.test(name)) return;
  const b = git('cat-file', 'blob', hash);
  if (/\.(png|jpe?g|webp)$/i.test(name)) picture(b, name);
  else if (!b.subarray(0, 8000).includes(0)) scan(b.toString(), name);
}
function commit(c) {
  const [an, ae, cn, ce, ...msg] = git('show', '-s', '--format=%an%n%ae%n%cn%n%ce%n%B', c).toString().split('\n');
  const where = `Commit ${c.slice(0, 7)}`;
  for (const e of [ae, ce]) if (!PUBLIC.some((p) => p.test(e))) found.add(`${where}: signed with a private address (${mask(e)})`);
  scan(`${an}\n${cn}`, `${where} author`);
  scan(msg.join('\n'), `${where} message`);
  for (const l of lines(git('-c', 'core.quotePath=false', 'diff-tree', '-r', '--root', '--no-commit-id', '-m', '--diff-filter=d', c))) {
    const [meta, name] = l.split('\t'); const [, mode, , hash] = meta.split(' ');
    if (mode !== '160000') file(hash, name);
  }
}

let commits = [];
if (process.argv[2] === '--push') {
  for (const l of lines(fs.readFileSync(0))) {
    const [, local, , remote] = l.split(' ');
    if (/^0+$/.test(local)) continue; // deleting a branch
    let known = []; if (!/^0+$/.test(remote)) try { git('cat-file', '-e', `${remote}^{commit}`); known = ['--not', remote]; } catch {}
    commits.push(...lines(git('rev-list', local, ...known)));
  }
} else {
  commits = lines(git('rev-list', 'HEAD'));
  for (const l of lines(git('-c', 'core.quotePath=false', 'ls-files', '-s'))) { const [meta, name] = l.split('\t'); file(meta.split(' ')[1], name); }
}
commits.forEach(commit);

if (found.size) {
  console.error(`Stopped: ${found.size} personal detail${found.size > 1 ? 's' : ''} found.\n${[...found].map((f) => `  - ${f}`).join('\n')}`);
  process.exit(1);
}
console.log(`Privacy check passed: ${commits.length} commits, ${seen.size} files.`);
