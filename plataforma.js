// Faz o app funcionar fora do Claude, com a mesma interface que ele usa lá dentro.
// Dentro do Claude, window.claude já existe e este arquivo não faz nada.
if(!window.claude?.use){
const C=window.ZIZI_CONFIG||{},URL_=(C.supabaseUrl||'').trim().replace(/\/+$/,''),CH=(C.supabaseChave||'').trim(),nuvem=!!(URL_&&CH);
window.ZIZI={url:nuvem?URL_:''};
const snap=(id,d)=>({id,exists:d!==undefined,data:()=>d,metadata:{fromCache:false,hasPendingWrites:false}});
let sb=null;

// Memória comum aos dois modos: avisa as telas quando algo muda
function memoria(gravar,ler){const M={},O=[];
  const avisar=c=>O.filter(o=>o.c===c).forEach(o=>o.f({docs:Object.entries(M[c]||{}).map(([id,d])=>snap(id,d)),metadata:{fromCache:false}}));
  const fila={};
  const mudar=(c,id,d)=>{const k=c+'/'+id;return fila[k]=(fila[k]||Promise.resolve()).catch(()=>{}).then(async()=>{const velho=M[c]?.[id];(M[c]??={});if(d===undefined)delete M[c][id];else M[c][id]=d;avisar(c);
    try{await gravar(c,id,d)}catch(e){if(velho===undefined)delete M[c][id];else M[c][id]=velho;avisar(c);throw e?.code?e:{code:'unavailable'}}})};
  return{M,avisar,db:{
    doc(p){const[c,id]=p.split('/');return{id,path:p,get:async()=>snap(id,ler?await ler(c,id):M[c]?.[id]),set:d=>mudar(c,id,JSON.parse(JSON.stringify(d))),delete:()=>mudar(c,id,undefined)}},
    collection:c=>({onSnapshot(f){const o={c,f};O.push(o);queueMicrotask(()=>avisar(c));return()=>O.splice(O.indexOf(o),1)}})}}}

function bancoLocal(){const K='zizi-dados';const abrir=()=>{try{return JSON.parse(localStorage.getItem(K)||'{}')}catch{return{}}};
  const m=memoria(async()=>{try{localStorage.setItem(K,JSON.stringify(m.M))}catch{throw{code:'quota_exceeded'}}});Object.assign(m.M,abrir());
  addEventListener('storage',e=>{if(e.key!==K)return;const n=abrir(),cs=new Set([...Object.keys(m.M),...Object.keys(n)]);for(const c of cs){m.M[c]=n[c]||{};m.avisar(c)}});
  return m.db}

const carregar=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)});
function entrar(){return new Promise(ok=>{const d=document.createElement('div');d.className='entrar';
  d.innerHTML=`<form><svg aria-label="Zizi"><use href="#logo"/></svg><h1>Entrar</h1><label>E-mail<input id="lg-email" type="email" autocomplete="username" required></label><label>Senha<input id="lg-senha" type="password" autocomplete="current-password" required></label><p role="alert"></p><button class="bt oc">Entrar</button></form>`;
  document.body.append(d);d.querySelector('input').focus();
  d.addEventListener('submit',async e=>{e.preventDefault();e.stopPropagation();const b=d.querySelector('button'),p=d.querySelector('p');b.disabled=true;p.textContent='';
    const{data,error}=await sb.auth.signInWithPassword({email:d.querySelector('#lg-email').value.trim(),password:d.querySelector('#lg-senha').value});b.disabled=false;
    if(error)return p.textContent=error.status===400?'E-mail ou senha incorretos.':'Não consegui entrar. Confira a internet e tente de novo.';d.remove();ok(data.session)})})}

async function bancoNuvem(){
  await carregar('vendor/supabase.js');sb=supabase.createClient(URL_,CH);
  let{data:{session}}=await sb.auth.getSession();if(!session)session=await entrar();
  const dono=session.user.id;window.ZIZI.sair=async()=>{await sb.auth.signOut();location.reload()};
  sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT')location.reload()});
  const T=()=>sb.from('registros');
  const m=memoria(async(c,id,d)=>{const r=d===undefined?await T().delete().eq('dono',dono).eq('colecao',c).eq('id',id):await T().upsert({dono,colecao:c,id,dados:d});if(r.error)throw{code:'unavailable'}},
    async(c,id)=>{const r=await T().select('dados').eq('dono',dono).eq('colecao',c).eq('id',id).maybeSingle();if(r.error)throw{code:'unavailable'};return r.data?.dados});
  const tudo=async()=>{const N={};for(let i=0;;i+=1000){const{data,error}=await T().select('colecao,id,dados').eq('dono',dono).order('colecao').order('id').range(i,i+999);if(error)throw error;for(const x of data)(N[x.colecao]??={})[x.id]=x.dados;if(data.length<1000)break}
    for(const c of new Set([...Object.keys(m.M),...Object.keys(N)])){m.M[c]=N[c]||{};m.avisar(c)}};
  try{await tudo()}catch{document.querySelector('#main').innerHTML='<p class="vazio">Não consegui abrir seus dados. Confira a internet e se o arquivo esquema.sql foi executado no Supabase, e recarregue a página.</p>';return new Promise(()=>{})}
  let caiu=false;sb.channel('registros').on('postgres_changes',{event:'*',schema:'public',table:'registros'},p=>{const x=p.eventType==='DELETE'?p.old:p.new;if(!x?.colecao)return;(m.M[x.colecao]??={});if(p.eventType==='DELETE')delete m.M[x.colecao][x.id];else if(x.dono===dono&&x.dados)m.M[x.colecao][x.id]=x.dados;m.avisar(x.colecao)})
    .subscribe(s=>{if(s==='SUBSCRIBED'&&caiu){caiu=false;tudo().catch(()=>{})}else if(s!=='SUBSCRIBED')caiu=true});
  let vez=Date.now();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-vez>6e4){vez=Date.now();tudo().catch(()=>{})}});
  return m.db}

const banco=nuvem?bancoNuvem():Promise.resolve(bancoLocal());
async function funcao(nome,corpo){const{data,error}=await sb.functions.invoke(nome,{body:corpo});if(error){let j={};try{j=await error.context.json()}catch{}throw{code:j.code||'server_unavailable'}}return data}

function ditado(){const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R)return null;const f={p:[],f:[],s:[]};let r=null,fim=null;const manda=(k,x)=>f[k].forEach(g=>g(x));
  return{onPartial:g=>f.p.push(g),onFinal:g=>f.f.push(g),onState:g=>f.s.push(g),
    start:()=>new Promise((ok,no)=>{r=new R();r.lang='pt-BR';r.continuous=true;r.interimResults=true;let abriu=false,visto=0;
      r.onstart=()=>{abriu=true;manda('s',{state:'listening'});ok()};
      r.onresult=e=>{let parc='';for(let i=visto;i<e.results.length;i++){if(e.results[i].isFinal){visto=i+1;manda('f',{text:e.results[i][0].transcript.trim()})}else parc+=e.results[i][0].transcript}if(parc)manda('p',{text:parc.trim()})};
      r.onerror=e=>{if(!abriu)no({code:/not-allowed|service/.test(e.error)?'not_granted':'unavailable'})};
      r.onend=()=>{manda('s',{state:'idle',reason:'stopped'});fim?.();fim=null};
      try{r.start()}catch{no({code:'unavailable'})}}),
    stop:()=>new Promise(ok=>{if(!r)return ok();fim=ok;r.stop();setTimeout(ok,1500)})}}

const pecas={db:()=>banco,dictation:async()=>ditado(),
  downloads:async()=>({save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}}),
  sample:async()=>{if(!nuvem||!C.ia)return null;await banco;return{json:async pedido=>{const r=await funcao('organizar',{pedido});const t=r.texto||'';return JSON.parse(t.slice(t.indexOf('['),t.lastIndexOf(']')+1))}}},
  mcp:async()=>{if(!nuvem)return null;await banco;return{callTool:async(s,t,i)=>{if(s!=='Google Sheets')throw{code:'server_not_connected'};const m=i.range.match(/^(?:'(.*)'!)?A(\d+):Z(\d+)$/),r=await funcao('planilha',{id:i.spreadsheetId,aba:(m[1]||'').replace(/''/g,"'")});return{payload:{values:lerCsv(r.csv).slice(m[2]-1,+m[3])}}}}}};
window.claude={use:n=>pecas[n]?pecas[n]():Promise.resolve(null)};
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
