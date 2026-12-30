const fs=require('node:fs'),{spawnSync}=require('node:child_process'),assert=require('node:assert/strict');
const root=__dirname.replaceAll('\\','/'),base=root;
const dir=fs.mkdtempSync(base+'/case-'),repo=dir+'/isolated repo';
fs.cpSync(root+'/../filter',dir+'/filter',{recursive:true});
const env={...process.env,GUARD_TEST:'1',GIT_CONFIG_GLOBAL:dir+'/user.gitconfig',GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_COUNT:'0',GIT_AUTHOR_NAME:'Fixture',GIT_AUTHOR_EMAIL:'fixture@example.invalid',GIT_COMMITTER_NAME:'Fixture',GIT_COMMITTER_EMAIL:'fixture@example.invalid',GIT_TERMINAL_PROMPT:'0'};
const run=(exe,args,cwd=repo,fail=false,input='')=>{
 const r=spawnSync(exe,args,{cwd,env,encoding:'utf8',input,windowsHide:true,timeout:120000});
 if(fail)assert.ok(r.status>0,r.stderr);else assert.equal(r.status,0,String(r.error||r.stderr));
 return r.stdout.trimEnd();
};
const git=(...args)=>run('git',args);
const manage=(...args)=>console.log(run(process.execPath,['filter/manage.cjs',...args],dir));
const human='Co-authored-by: Claude Martin <claude@example.invalid>';
const ai='Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>';
const msg=['feat: 中文 Claude support','','Keep this paragraph.', '',human,'Signed-off-by: A <a@example.invalid>', '', '🤖 Generated with [Claude Code](https://claude.com/claude-code)',ai,'  CO-AUTHORED-BY : Agent <noreply@anthropic.com>','Claude-Session: https://claude.ai/code/session_123'].join('\n');
const clean=msg.split('\n').slice(0,6).join('\n');
const {sanitize}=require('../filter/filter.cjs');
for(const eol of ['\n','\r\n']){
 const s=Buffer.from(msg.replaceAll('\n',eol)+eol);
 const out=sanitize(s);
 assert.equal(out.toString(),clean.replaceAll('\n',eol)+eol);
 assert.deepEqual(sanitize(out),out);
}
for(const t of [human,'fix: support Claude','\x60\x60\x60\n'+ai+'\n\x60\x60\x60','> '+ai,'Reviewed-by: Alice <a@example.invalid>','Explain Generated with Claude Code.']){
 assert.equal(sanitize(Buffer.from(t)).toString(),t)
}
assert.throws(()=>sanitize(Buffer.from(ai)), /Only Claude/);
assert.throws(()=>sanitize(Buffer.from([0xff])), /encoding/);
assert.throws(()=>sanitize(Buffer.from([65,0,66])), /NUL/);
console.log('PASS exact filtering, CRLF/LF, human, body, code, empty, idempotence');
fs.mkdirSync(repo);git('init','-q');git('config','core.autocrlf','false');
fs.writeFileSync(env.GIT_CONFIG_GLOBAL,'[user]\n\tname = Fixture\n');
const log=repo+'/hook-log';
function existing(path){
 fs.mkdirSync(repo+'/'+path,{recursive:true});
 for(const n of ['prepare-commit-msg','commit-msg','pre-commit','pre-push']){
  fs.writeFileSync(repo+'/'+path+'/'+n,'#!/bin/sh\necho '+n+' >>hook-log\n'+(n==='pre-push'?'cat >>hook-log\nexit 17\n':n==='pre-commit'?'if test -f reject; then exit 8; fi\n':'if grep -qi anthropic "$1"; then exit 3; fi\n'),{mode:0o755});
 }
}
function commit(label,flags){
 fs.writeFileSync(log,'');
 git('commit','-q','--allow-empty',...flags);
 const sha=git('rev-parse','HEAD');
 const raw=git('cat-file','commit',sha);
 assert.equal(raw.slice(raw.indexOf('\n\n')+2),clean);
 assert.equal(fs.readFileSync(log,'utf8'),flags.includes('--no-verify')?'prepare-commit-msg\n':'pre-commit\nprepare-commit-msg\ncommit-msg\n');
 console.log('PASS',label,sha);
}
existing('.git/hooks');
try {
 manage('install'); manage('install');manage('status',repo);git('init','-q','new-repository');assert.ok(fs.existsSync(repo+'/new-repository/.git/HEAD'));console.log('PASS new git init');
 commit('default ordinary',['-m',msg]);commit('default --no-verify',['--no-verify','-m',msg]);
 const path='tools/project hooks';
 existing(path);git('config','--local','core.hooksPath',path);
 manage('attach',repo);manage('attach',repo);manage('status',repo);
 fs.writeFileSync(repo+'/in.txt',msg);
 commit('custom -F',['-F','in.txt']);commit('custom --no-verify amend',['--amend','--no-verify','-m',msg]);
 fs.writeFileSync(repo+'/reject','');
 run('git',['commit','-q','--allow-empty','-m','must reject'],repo,true);
 fs.unlinkSync(repo+'/reject');
 assert.equal(git('rev-list','--count','HEAD'),'3');
 run('git',['hook','run','--to-stdin=in.txt','pre-push','--','origin','local'],repo,true);
 assert.ok(fs.readFileSync(log,'utf8').endsWith(msg));
 console.log('PASS original rejection, pre-push stdin, no extra commit');
}finally{manage('uninstall')}
manage('uninstall');
run(process.execPath,['filter/manage.cjs','status',repo],dir,true);
assert.equal(git('config','--get','core.hooksPath'),'tools/project hooks');
assert.equal(git('config','--global','--get','user.name'),'Fixture');
assert.ok(!fs.readFileSync(env.GIT_CONFIG_GLOBAL,'utf8').includes('/.runtime/'));
assert.ok(!fs.readFileSync(repo+'/.git/config','utf8').includes('/.runtime/'));
console.log('PASS uninstall restores original hooks and unrelated global config');
console.log(dir);
