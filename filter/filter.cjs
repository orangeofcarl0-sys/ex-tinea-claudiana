'use strict';
const fs = require('node:fs');
const {isUtf8} = require('node:buffer');
const cc = /^co-authored-by[ \t]*:[ \t]*[^<>\r\n]*<noreply@anthropic\.com>$/i;
const promo = /^(?:🤖\uFE0F?\s*)?generated with (?:claude code|\[claude code\]\(https:\/\/(?:claude\.ai\/code|claude\.com\/claude-code|www\.anthropic\.com\/claude-code)\/?\))$/i;
const session = /^claude-session[ \t]*:[ \t]*https:\/\/claude\.ai\/(?:code|session|share)\/[A-Za-z0-9_./?=&%-]+$/i;
function sanitize(input) {
  if (!isUtf8(input) || input.includes(0)) throw Error('Unexpected encoding or NUL. Original message preserved.');
  const lines = input.toString('utf8').match(/[^\n]*\n|[^\n]+$/g) || [];
  const remove = new Set();
  let fence = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (/^# -+ >8 -+$/.test(line)) break;
    if (fence) {
      if (line[0] === fence[0] && line.length >= fence.length && [...line].every(x=>x===line[0])) fence=null;
      continue;
    }
    const open = line.match(/^(`{3,}|~{3,})/);
    if (open) { fence=open[1]; continue; }
    if (cc.test(line) || promo.test(line) || session.test(line)) remove.add(i);
  }
  if (!remove.size) return input;
  // Drop blank separators made redundant by removal. Keep untouched lines byte-for-byte.
  const keep=[];
  let gap=false;
  for (let i=0;i<lines.length;i++){
    if (remove.has(i)) { gap=true; continue; }
    if (gap && !lines[i].trim() && (!keep.length || !keep.at(-1).trim())) continue;
    keep.push(lines[i]); gap=false;
  }
  if (gap) while(keep.length && !keep.at(-1).trim()) keep.pop();
  if (!keep.some(x=>x.trim() && !x.trimStart().startsWith('#'))) throw Error('Only Claude attribution remains. Supply a commit message.');
  return Buffer.from(keep.join(''));
}
module.exports = {sanitize};
if (require.main===module) {
  try {
    const name=process.argv[2];
    const s=fs.lstatSync(name);
    if (!s.isFile() || s.nlink!==1) throw Error('Expected a regular, unlinked message file');
    const src=fs.readFileSync(name), out=sanitize(src);
    if (!out.equals(src)) {
      fs.writeFileSync(name,out);
      console.error('[CC guard] Removed Claude Code attribution.');
    }
  } catch (e) {console.error('[CC guard]',e.message);process.exitCode=1;}
}
