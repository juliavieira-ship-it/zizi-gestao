// Utilidades, campos dos formulários, indicadores e leitura de relatórios
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p2=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
const deIso=s=>{const[a,m,d]=s.split('-').map(Number);return new Date(a,m-1,d)};
const hoje=()=>iso(new Date());
const mais=(s,n)=>{const d=deIso(s);d.setDate(d.getDate()+n);return iso(d)};
const maisMes=(ym,n)=>{const[a,m]=ym.split('-').map(Number);const d=new Date(a,m-1+n,1);return iso(d).slice(0,7)};
const diaNoMes=(ym,dia)=>{const[a,m]=ym.split('-').map(Number);return ym+'-'+p2(Math.min(Math.max(+dia||1,1),new Date(a,m,0).getDate()))};
const ehData=s=>/^\d{4}-\d\d-\d\d$/.test(s||'')&&iso(deIso(s))===s;
const nomeMes=ym=>{const t=deIso(ym+'-01').toLocaleDateString('pt-BR',{month:'long',year:'numeric'});return t[0].toUpperCase()+t.slice(1)};
const curta=s=>ehData(s)?deIso(s).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}):'sem data';
const quando=s=>{const h=hoje();return !ehData(s)?'sem data':s===h?'hoje':s===mais(h,1)?'amanhã':s===mais(h,-1)?'ontem':curta(s)};
const rs=v=>(+v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const rs0=v=>(+v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0});
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const soma=(a,f)=>a.reduce((t,x)=>t+(+f(x)||0),0);

const REDES=['Instagram','Facebook','TikTok','LinkedIn','YouTube','Google Meu Negócio'];
const FORMATOS=['Feed','Carrossel','Reels ou vídeo','Stories'];
const ST_POST=['Ideia','Produzindo','Pronto','Publicado'];
const ETAPAS=['A fazer','Fazendo','Em revisão','Concluída'];
const PLATS=['Meta Ads','Google Ads','TikTok Ads'];
const OBJ=['Mensagens no WhatsApp','Leads e cadastros','Vendas online','Alcance e seguidores'];
const CATS=['Mensalidade','Projeto avulso','Ferramentas','Anúncios próprios','Freelancers','Impostos','Outros'];

const METR=[['gasto','Gasto'],['impressoes','Impressões'],['alcance','Alcance'],['cliques','Cliques'],['conversas','Conversas'],['leads','Leads'],['compras','Compras'],['receita','Receita'],['seguidores','Seguidores']];
const PADRAO=[
['gasto','Gasto','gasto','moeda','neutro'],['conversas','Conversas','conversas','numero','maior'],['cpconversa','Custo por conversa','gasto / conversas','moeda','menor'],
['leads','Leads','leads','numero','maior'],['cpl','Custo por lead','gasto / leads','moeda','menor'],['compras','Compras','compras','numero','maior'],['cpcompra','Custo por compra','gasto / compras','moeda','menor'],
['receita','Receita','receita','moeda','maior'],['roas','ROAS','receita / gasto','vezes','maior'],['alcance','Alcance','alcance','numero','maior'],['cpm','CPM','gasto / impressoes * 1000','moeda','menor'],
['seguidores','Seguidores','seguidores','numero','maior'],['cliques','Cliques','cliques','numero','maior'],['ctr','CTR','cliques / impressoes * 100','porcento','maior'],['cpc','CPC','gasto / cliques','moeda','menor'],['impressoes','Impressões','impressoes','numero','maior']
].map(([id,nome,formula,formato,melhor])=>({id,nome,formula,formato,melhor,fixo:true}));
const POR_OBJ={[OBJ[0]]:['conversas','cpconversa'],[OBJ[1]]:['leads','cpl'],[OBJ[2]]:['receita','roas','cpcompra'],[OBJ[3]]:['alcance','cpm','seguidores']};

// Calculadora de fórmulas: só números, métricas, + - * / e parênteses
function calc(formula,vals){
  const src=norm(formula).replace(/×/g,'*').replace(/÷/g,'/').replace(/(\d),(\d)/g,'$1.$2');
  const tk=src.match(/\d+(?:\.\d+)?|[a-z_]+|[-+*/()]|\S/g)||[];let i=0;
  const fator=()=>{const t=tk[i++];
    if(t==='-')return -fator();
    if(t==='('){const v=expr();if(tk[i++]!==')')throw Error('Falta fechar um parêntese.');return v}
    if(t===undefined)throw Error('A conta está incompleta.');
    if(/^\d/.test(t))return +t;
    if(METR.some(m=>m[0]===t))return +vals[t]||0;
    throw Error(/^[a-z]/.test(t)?`Não conheço a métrica “${t}”.`:`Não entendi “${t}”.`)};
  const termo=()=>{let v=fator();while(tk[i]==='*'||tk[i]==='/'){const o=tk[i++],b=fator();v=o==='*'?v*b:b===0?NaN:v/b}return v};
  const expr=()=>{let v=termo();while(tk[i]==='+'||tk[i]==='-'){const o=tk[i++],b=termo();v=o==='+'?v+b:v-b}return v};
  const r=expr();if(i<tk.length)throw Error(`Não entendi “${tk[i]}”. Falta um sinal?`);
  return Number.isFinite(r)?r:null}
const fmt=(v,f)=>v==null?'–':f==='moeda'?(Math.abs(v)>=10000?rs0(v):rs(v)):f==='porcento'?v.toLocaleString('pt-BR',{maximumFractionDigits:2})+'%':f==='vezes'?v.toLocaleString('pt-BR',{maximumFractionDigits:2})+'x':v.toLocaleString('pt-BR',{maximumFractionDigits:v>=100?0:2});

// k chave, l rótulo, t tipo, o opções, w largura total, r obrigatório, d padrão, h dica
const FORM={
clientes:{um:'cliente',novo:'Novo cliente',f:[
 {k:'nome',l:'Nome',r:1,w:1},{k:'contato',l:'WhatsApp',h:'Com DDD. Libera o botão de cobrar.'},{k:'servico',l:'O que você entrega'},
 {k:'mensalidade',l:'Mensalidade',t:'valor'},{k:'dia',l:'Dia do vencimento',t:'int',d:10,min:1,max:31},
 {k:'inicio',l:'Início do contrato',t:'data',d:hoje,h:'As mensalidades contam a partir daqui.'},{k:'fim',l:'Fim do contrato',t:'data',h:'Deixe vazio enquanto estiver ativo.'},
 {k:'objetivo',l:'Objetivo principal das campanhas',o:OBJ,w:1},
 {k:'verbaMeta',l:'Verba mensal Meta Ads',t:'valor'},{k:'verbaGoogle',l:'Verba mensal Google Ads',t:'valor'},{k:'verbaTiktok',l:'Verba mensal TikTok Ads',t:'valor'},
 {k:'metaInd',l:'Indicador da meta',t:'ind'},{k:'metaValor',l:'Valor da meta',t:'valor',h:'Você é avisado quando os últimos 7 dias saem dela.'},
 {k:'notas',l:'Anotações',t:'area',w:1}]},
posts:{um:'post',novo:'Novo post',f:[
 {k:'titulo',l:'Tema do post',r:1,w:1},{k:'clienteId',l:'Cliente',t:'cli'},{k:'rede',l:'Rede',o:REDES,d:'Instagram'},
 {k:'data',l:'Data',t:'data',r:1,d:hoje},{k:'hora',l:'Hora',t:'hora'},{k:'formato',l:'Formato',o:FORMATOS,d:'Feed'},{k:'status',l:'Status',o:ST_POST,d:'Ideia'},
 {k:'legenda',l:'Legenda ou roteiro',t:'area',w:1},{k:'link',l:'Link da arte ou pasta',w:1}]},
tarefas:{um:'tarefa',novo:'Nova tarefa',f:[
 {k:'titulo',l:'O que precisa ser feito',r:1,w:1},{k:'clienteId',l:'Cliente',t:'cli'},{k:'prazo',l:'Prazo',t:'data'},{k:'etapa',l:'Etapa',o:ETAPAS,d:'A fazer'},{k:'prioridade',l:'Prioridade',o:['Normal','Alta'],d:'Normal'},{k:'notas',l:'Anotações',t:'area',w:1}]},
lancamentos:{um:'lançamento',novo:'Novo lançamento',f:[
 {k:'tipo',l:'Tipo',o:['Entrada','Saída'],d:'Saída'},{k:'valor',l:'Valor',t:'valor',r:1},{k:'descricao',l:'Descrição',r:1,w:1},{k:'clienteId',l:'Cliente',t:'cli'},{k:'categoria',l:'Categoria',o:CATS,d:'Outros'},
 {k:'data',l:'Vencimento',t:'data',r:1,d:hoje},{k:'pago',l:'Já foi pago ou recebido',t:'ck'},{k:'pagoEm',l:'Data do pagamento',t:'data',h:'Vazio usa a data do vencimento.'}]},
mensalidade:{um:'mensalidade recebida',f:[{k:'clienteId',l:'Cliente',t:'cli',r:1},{k:'mes',l:'Mês da mensalidade',t:'mes',r:1,d:()=>hoje().slice(0,7)},{k:'valor',l:'Valor',t:'valor',r:1},{k:'pagoEm',l:'Recebida em',t:'data',r:1,d:hoje}]},
indicadores:{um:'indicador',f:[{k:'nome',l:'Nome',r:1},{k:'formula',l:'Conta',r:1},{k:'formato',l:'Mostrar como',o:[['moeda','Dinheiro (R$)'],['numero','Número'],['porcento','Porcentagem'],['vezes','Vezes']],d:'moeda'},{k:'melhor',l:'É melhor quando',o:[['menor','Diminui'],['maior','Aumenta'],['neutro','Tanto faz']],d:'neutro'}]},
trafego:{um:'números',novo:'Digitar números da campanha',f:[{k:'clienteId',l:'Cliente',t:'cli',r:1},{k:'plataforma',l:'Plataforma',o:PLATS,d:PLATS[0]},{k:'campanha',l:'Campanha',r:1},{k:'data',l:'Dia',t:'data',r:1,d:hoje},...METR.map(([k,l])=>({k,l,t:'valor'}))]}
};

function num(v){if(typeof v==='number')return Number.isFinite(v)?v:0;
  let s=String(v??'').replace(/[^\d.,-]/g,'');if(!/\d/.test(s))return 0;
  const a=s.lastIndexOf(','),b=s.lastIndexOf('.'),p=Math.max(a,b);
  if(p>=0){const dep=s.length-p-1,sep=s[p],unico=s.indexOf(sep)===p,outro=a>=0&&b>=0;
    const dec=outro?unico:unico&&(dep!==3||/^-?0[.,]/.test(s));
    s=dec?s.slice(0,p).replace(/[.,]/g,'')+'.'+s.slice(p+1):s.replace(/[.,]/g,'')}
  return +s||0}

function lerData(v){if(v instanceof Date)return iso(new Date(+v+6e4));const s=String(v??'').trim();let m;
  if(m=s.match(/^(\d{4})-(\d\d)-(\d\d)/))return m[0].slice(0,10);
  if(m=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/)){const r=`${m[3]}-${p2(m[2])}-${p2(m[1])}`;return ehData(r)?r:''}
  return ''}

function lerCsv(t){t=t.replace(/^\ufeff/,'');const am=t.slice(0,5000);
  const sep=['\t',';',','].map(c=>[c,am.split(c).length]).sort((a,b)=>b[1]-a[1])[0][0];
  const L=[];let r=[],c='',q=false;
  for(let i=0;i<t.length;i++){const x=t[i];
    if(q){if(x==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=x}
    else if(x==='"')q=true;else if(x===sep){r.push(c);c=''}
    else if(x==='\n'){r.push(c.replace(/\r$/,''));L.push(r);r=[];c=''}else c+=x}
  if(c||r.length){r.push(c);L.push(r)}return L}

const COLS=[['data','Dia',/^(dia|day|data|date|por dia|by day)$|^inicio dos relatorios|^reporting starts|^stat_time_day/],['campanha','Campanha',/^(nome da )?campanha$|^campaign( name)?$/],
['gasto','Gasto',/^valor usado|^amount spent|^custo$|^cost$|^spend$|^custo total|^total cost/],['impressoes','Impressões',/^impress/],['alcance','Alcance',/^alcance$|^reach$/],
['cliques','Cliques',/^cliques no link$|^link clicks$|^cliques$|^clicks( \(destination\))?$|^cliques \((destino|todos)\)$|^interacoes$/],['conversas','Conversas',/^conversas (por mensagem )?iniciadas|^messaging conversations started|^conversas/],
['leads','Leads',/^leads?$|^cadastros$|^conversoes$|^conversions$/],['compras','Compras',/^compras$|^purchases$|^website purchases$/],['receita','Receita',/^valor de conversao da compra|^purchases? conversion value|^valor (de |da )?conv|^conv\. value|^conversion value/],['seguidores','Seguidores',/^(novos )?seguidores|^(paid )?follow|^seguidas/]];
function acharCab(L){let best=[0,0];for(let i=0;i<Math.min(L.length,12);i++){const n=COLS.filter(c=>L[i].some(h=>c[2].test(norm(h)))).length;if(n>best[1])best=[i,n]}return best}
function mapear(cab){const m={};for(const[k,,re]of COLS){m[k]=cab.findIndex(h=>re.test(norm(h)))}return m}
