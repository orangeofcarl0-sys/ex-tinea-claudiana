'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const root = path.resolve(__dirname,'..').replaceAll('\\','/');
const dir = root+'/.runtime';
const registry = dir+'/registry.json';
const native = dir+'/native.gitconfig';
const legacy = dir+'/legacy.gitconfig';
const hook = 'ex-tinea-claudiana';
const [action,...targets] = process.argv.slice(2);
function git(repo,args,optional=false){
  const r = spawnSync('git',args,{cwd:repo||root,encoding:'utf8',windowsHide:true});
  if (r.status!==0 && !(optional && r.status===1 && !r.stderr))
    throw Error(r.error?.message || r.stderr || args.join(' '));
  return r.stdout.trimEnd();
}
function config(repo,...args){
  return git(repo,['config',repo?'--local':'--global',...args]);
}
function includes(repo){
  return git(repo,['config',repo?'--local':'--global','--no-includes','--get-all','include.path'],true).split(/\r?\n/);
}
function active(repo,file){
  if(file===legacy) return git(repo,['config','--path','--get','core.hooksPath'],true)===dir+'/hooks';
  return ['prepare-commit-msg','commit-msg','applypatch-msg'].every(event=>
    git(repo,['hook','list',event]).split(/\r?\n/).includes(hook));
}
const quote = s=>"'"+s.replaceAll("'","'\\''")+"'";
function generate(file){
  const node=process.execPath.replaceAll('\\','/');
  if(/[\r\n]/.test(node+root)) throw Error('Unsupported path');
  fs.mkdirSync(dir,{recursive:true});
  fs.copyFileSync(__dirname+'/filter.cjs',dir+'/filter.cjs');
  if(file===native){
    const command=quote(node)+' '+quote(dir+'/filter.cjs');
    fs.writeFileSync(file,'[hook "'+hook+'"]\n event = prepare-commit-msg\n event = commit-msg\n event = applypatch-msg\n command = '+JSON.stringify(command)+'\n');
    return;
  }
  const template=fs.readFileSync(__dirname+'/dispatch.sh','utf8').replaceAll('\r','')
    .replace('@ROOT@',()=>quote(dir)).replace('@NODE@',()=>quote(node));
  fs.mkdirSync(dir+'/hooks',{recursive:true});
  const names=['applypatch-msg','pre-applypatch','post-applypatch','pre-commit','pre-merge-commit',
    'prepare-commit-msg','commit-msg','post-commit','pre-rebase','post-checkout','post-merge',
    'pre-push','pre-receive','update','post-receive','post-update','reference-transaction',
    'pre-auto-gc','post-rewrite','sendemail-validate','p4-changelist','p4-prepare-changelist',
    'p4-post-changelist','p4-pre-submit','post-index-change'];
  for(const n of names) fs.writeFileSync(dir+'/hooks/'+n,template,{mode:0o755});
  fs.writeFileSync(file,'[core]\n hooksPath = '+JSON.stringify(dir+'/hooks')+'\n');
}
const entries=fs.existsSync(registry)?JSON.parse(fs.readFileSync(registry,'utf8')):[];
function save(){
  fs.writeFileSync(registry+'.new',JSON.stringify(entries,null,2)+'\n');
  fs.renameSync(registry+'.new',registry);
}
function detach(entry){
  const {repo,file}=entry;
  if(![native,legacy].includes(file)) throw Error('Unexpected registry path');
  if(includes(repo).includes(file)) config(repo,'--fixed-value','--unset-all','include.path',file);
  entries.splice(entries.indexOf(entry),1);
  save();
  console.log('Detached',repo||'user global');
}
function main(){
  if(action==='uninstall'){
    for(const item of [...entries].reverse()){
      try{detach(item)}catch(e){console.error(item.repo,e.message);process.exitCode=1}
    }
    return;
  }
  if(!['install','attach','status'].includes(action))throw Error('install | status | attach <repo> | uninstall');
  const [,major,minor]=git(null,['--version']).match(/git version (\d+)\.(\d+)/);
  const file=+major>2 || (+major===2 && +minor>=56)?native:legacy;
  if(action==='status'){
    for(const repo of new Set([null,...entries.map(x=>x.repo),...targets])){
      const on=entries.length>0 && active(repo,file);
      console.log(on?'ON':'OFF',repo||'user global');
      if(!on)process.exitCode=1;
    }
    return;
  }
  if(action==='attach' && (!targets.length||!includes(null).includes(file))) throw Error('Install first, then attach <absolute-repo>');
  if(entries.some(e=>e.file!==file))throw Error('Git mode changed. Uninstall this copy first.');
  const other=includes(null).some(x=>x!==file && /\/(?:guard|legacy|native)\.gitconfig$/i.test(x));
  if(other)throw Error('Possible existing guard. Check git config --global --get-all include.path before migrating.');
  for(const repo of targets){
    if(!path.isAbsolute(repo)||fs.realpathSync(repo)!==fs.realpathSync(git(repo,['rev-parse','--show-toplevel'])))
      throw Error('Expected absolute repository root: '+repo);
  }
  generate(file);
  const added=[];
  try{
    for(const repo of [null,...targets]){
      if(repo && active(repo,file))continue;
      if(!includes(repo).includes(file)){
        const entry={repo,file};
        entries.push(entry);save();added.push(entry);
        config(repo,'--add','include.path',file);
      }
      if(!active(repo,file))throw Error('Registration overridden: '+(repo||root));
      console.log('ON',repo||'user global',file);
    }
  }catch(e){for(const item of added.reverse())detach(item);throw e}
}
try{main()}catch(e){console.error(e.message);process.exitCode=1}
