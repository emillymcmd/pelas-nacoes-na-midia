'use strict';
(async function(){
 const $=id=>document.getElementById(id);
 const client=window.supabase.createClient('https://iawxtczkjkpxlaiplkzy.supabase.co','sb_publishable_Lpa8Hmyzgnm3zPokKqXjUQ_Pok5OERz');
 const modules=[
  {id:'intensive-01',label:'Corporate Intensive Mídias',title:'Parte 01 · A consciência da Missão',date:'10 nov. 2026',order:1,source:'training',activities:[1,5,14,17]},
  {id:'intensive-02',label:'Corporate Intensive Mídias',title:'Parte 02 · Da Mensagem ao método',date:'11 nov. 2026',order:2,source:'training',activities:[26,31,35,43,56,57,58]},
  {id:'session-01',label:'Pelas Nações',title:'Session Corporate 01',date:'24 nov. 2026',order:3,source:'pn',answerKey:'presentation_v3'},
  {id:'session-02',label:'Pelas Nações',title:'Session Corporate 02 · Quem somos nós? A Verdade',date:'15 dez. 2026',order:4,source:'sessions',answerKey:'session-corporate-02'}
 ];
 const activityNames={1:'Uma pergunta sobre o sucesso',5:'O acampamento abandonado',14:'Minha história com a Missão',17:'Os capítulos da nossa história',26:'O diagnóstico da comunicação',31:'A primeira definição prática',35:'O opositor e a bandeira',43:'O início, o meio e o fim',56:'O desafio',57:'A construção do roteiro',58:'O teste da Mensagem'};
 const fieldLabels={'word1':'Palavra 1','word2':'Palavra 2','word3':'Palavra 3','word4':'Palavra 4','word5':'Palavra 5','activity1':'Atividade 1','activity2':'Atividade 2','activity3':'Atividade 3','response-history':'Nossa história','response-future':'Contribuição futura','response-perception':'Percepção da comunidade','inicial':'Minha definição de sucesso','mudanca':'O que considero importante','chegada':'Como conheci a Missão','contribuicao':'O que desejo construir','permanencia':'Por que permaneço','quem':'Quem sou além da função','selected':'Decisão escolhida','quiz5':'Reflexão da apresentação','quiz8':'Reflexão da apresentação','story':'História','goal':'Objetivo','public':'Público','subject':'Assunto','unit':'Unidade','equipmentUnit':'Ferramentas da unidade'};
 let records=[],people=new Map(),selectedUnit='',selectedUser=null,allowed=false,selectedModule=null;
 function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);if(cls)n.className=cls;return n;}
 function normalizeName(row){return people.get(row.user_id)?.display_name||'Participante sem nome';}
 function unitName(row){const saved=people.get(row.user_id)?.unit;if(saved)return saved;const declared=row.source==='pn'?row.response?.unit:null;return typeof declared==='string'&&declared.trim()?declared.trim():'Unidade não informada';}
 function filled(v){if(v===null||v===undefined)return false;if(typeof v==='string')return v.trim().length>0;if(Array.isArray(v))return v.some(filled);if(typeof v==='object')return Object.values(v).some(filled);return true;}
 function flatten(obj,prefix='',result=[]){
  if(obj==null)return result;
  if(Array.isArray(obj)){obj.forEach((v,i)=>flatten(v,prefix+' · '+(i+1),result));return result;}
  if(typeof obj==='object'){Object.entries(obj).forEach(([k,v])=>flatten(v,prefix?prefix+' · '+(fieldLabels[k]||k):(fieldLabels[k]||k),result));return result;}
  result.push([prefix||'Resposta',String(obj)]);return result;
 }
 function linkTo(id){return '/diretoria/respostas/?session='+encodeURIComponent(id);}
 function rowsFor(mod){
  return records.filter(r=>mod.source===r.source&&(mod.source==='training'?mod.activities.includes(Number(r.key)):r.key===mod.answerKey));
 }
 function summarize(mod){
  const rows=rowsFor(mod),users=new Set(rows.map(r=>r.user_id)),answered=rows.reduce((n,r)=>n+flatten(r.response).filter(x=>filled(x[1])).length,0);
  return {rows,users:users.size,records:rows.length,fields:answered};
 }
 function sectionTop(text){return el('div',text,'overline');}
 function showOverview(){
  $('overview').hidden=false;$('session-view').hidden=true;$('overview-list').replaceChildren();$('status').textContent='Formações organizadas cronologicamente.';
  for(const mod of modules){
   const {records:count,users}=summarize(mod);
   const a=el('a',undefined,'session-card');a.href=linkTo(mod.id);
   const top=el('div',undefined,'session-card-head');
   top.append(sectionTop(mod.label),el('span',mod.date,'date-tag'));
   a.append(top,el('h2',mod.title));
   const foot=el('div',undefined,'session-card-foot');
   foot.append(el('span',users+' participante(s) · '+count+' registro(s)'),el('span','Consultar resultados ↗','view-action'));
   a.append(foot);$('overview-list').append(a);
  }
 }
 function chart(host,entries,empty){
  host.replaceChildren();
  if(!entries.length){host.append(el('p',empty,'empty'));return;}
  const max=Math.max(1,...entries.map(e=>e[1]));
  entries.forEach(([label,value])=>{
   const item=el('div',undefined,'bar-entry');
   const legend=el('div',undefined,'bar-legend');legend.append(el('span',label),el('strong',value));
   const track=el('div',undefined,'bar-track'),fill=el('span',undefined,'bar-fill');fill.style.width=(100*value/max)+'%';track.append(fill);
   item.append(legend,track);host.append(item);
  });
 }
 function participantRows(mod){
  const rows=rowsFor(mod),map=new Map();
  rows.forEach(r=>{if(!map.has(r.user_id))map.set(r.user_id,[]);map.get(r.user_id).push(r);});
  return [...map].map(([id,entries])=>({id,entries,first:entries[0],last:entries.reduce((a,b)=>new Date(a.updated_at)>new Date(b.updated_at)?a:b)})).sort((a,b)=>normalizeName(a.first).localeCompare(normalizeName(b.first),'pt-BR'));
 }
 function renderParticipants(mod){
  const root=$('participants');root.replaceChildren();
  let group=participantRows(mod);
  if(selectedUnit)group=group.filter(x=>unitName(x.first)===selectedUnit);
  $('participants-count').textContent=group.length+' participante(s)';
  if(!group.length){root.append(el('p','Nenhum participante corresponde ao filtro.','empty'));return;}
  for(const item of group){
   const btn=el('button',undefined,'participant');btn.type='button';
   const info=el('span',undefined,'participant-info');info.append(el('strong',normalizeName(item.first)),el('small',unitName(item.first)));
   btn.append(info,el('span',item.entries.length+' registro(s) · Ver respostas ↗','participant-action'));
   btn.addEventListener('click',()=>showIndividual(mod,item));
   root.append(btn);
  }
 }
 function showIndividual(mod,item){
  selectedUser=item.id;$('individual').hidden=false;$('individual-title').textContent=normalizeName(item.first);
  $('individual-unit').textContent=unitName(item.first);
  const host=$('individual-responses');host.replaceChildren();
  const sorted=[...item.entries].sort((a,b)=>Number(a.key)-Number(b.key));
  sorted.forEach(row=>{
   const block=el('section',undefined,'individual-section');
   if(mod.source==='training')block.append(el('h3',activityNames[Number(row.key)]||'Atividade da formação'));
   const values=flatten(row.response).filter(([k,v])=>filled(v));
   if(!values.length)block.append(el('p','Nenhuma resposta preenchida.','empty'));
   for(const [field,value] of values){
    const line=el('div',undefined,'answer-field');line.append(el('strong',field),el('p',value));block.append(line);
   }
   host.append(block);
  });
  $('individual').scrollIntoView({behavior:'smooth',block:'start'});
 }
 function showSession(mod){
  selectedModule=mod;selectedUnit='';selectedUser=null;$('overview').hidden=true;$('session-view').hidden=false;$('individual').hidden=true;
  $('session-label').textContent=mod.label+' · '+mod.date;$('session-title').textContent=mod.title;
  const summary=summarize(mod);
  $('metric-users').textContent=summary.users;$('metric-records').textContent=summary.records;$('metric-fields').textContent=summary.fields;
  const byUnit=new Map();participantRows(mod).forEach(p=>{const u=unitName(p.first);byUnit.set(u,(byUnit.get(u)||0)+1);});
  chart($('chart-units'),[...byUnit].sort((a,b)=>b[1]-a[1]),'Nenhuma resposta registrada.');
  let coverage=[];
  if(mod.source==='training'){
   coverage=mod.activities.map(a=>[activityNames[a],summary.rows.filter(r=>Number(r.key)===a).length]);
  }else{
   const countPerPerson=participantRows(mod).map(p=>p.entries.reduce((n,r)=>n+flatten(r.response).filter(x=>filled(x[1])).length,0));
   const bands=new Map([['1 a 3 campos',0],['4 a 8 campos',0],['9 ou mais campos',0]]);
   countPerPerson.forEach(n=>{const k=n<=3?'1 a 3 campos':n<=8?'4 a 8 campos':'9 ou mais campos';bands.set(k,bands.get(k)+1);});
   coverage=[...bands];
  }
  chart($('chart-coverage'),coverage.filter(x=>x[1]>0), 'Não há respostas preenchidas.');
  $('coverage-title').textContent=mod.source==='training'?'Registros por atividade':'Profundidade das respostas';
  const filter=$('unit-filter');filter.replaceChildren();const option=el('option','Todas as unidades');option.value='';filter.append(option);
  [...byUnit.keys()].sort((a,b)=>a.localeCompare(b,'pt-BR')).forEach(u=>{const o=el('option',u);o.value=u;filter.append(o);});
  renderParticipants(mod);$('status').textContent='Dados da apresentação carregados.';
 }
 $('unit-filter').addEventListener('change',e=>{selectedUnit=e.target.value;$('individual').hidden=true;renderParticipants(selectedModule);});
 $('close-individual').addEventListener('click',()=>{$('individual').hidden=true;$('participants').scrollIntoView({behavior:'smooth'});});
 $('export').addEventListener('click',()=>{
  if(!allowed||!selectedModule)return;
  const rows=rowsFor(selectedModule).filter(r=>!selectedUnit||unitName(r)===selectedUnit);
  const escape=v=>{let s=String(v??'');if(/^[=+\-@]/.test(s.trim()))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
  const head=['Apresentação','Participante','Unidade','Etapa','Data','Respostas'];
  const lines=[head,...rows.map(r=>[selectedModule.title,normalizeName(r),unitName(r),r.source==='training'?(activityNames[Number(r.key)]||'Atividade'):'Apresentação',r.updated_at,flatten(r.response).map(([k,v])=>k+': '+v).join(' | ')])];
  const blob=new Blob(['\uFEFF'+lines.map(row=>row.map(escape).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='Respostas_'+selectedModule.id+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
 });
 async function load(){
  $('status').textContent='Verificando acesso…';
  const {data:{user},error:authError}=await client.auth.getUser();
  if(authError||!user){location.replace('/diretoria/');return;}
  const {data:role,error:roleError}=await client.rpc('portal_access_role');
  if(roleError||!['owner','admin'].includes(role)){location.replace('/diretoria/');return;}
  allowed=true;
  const [p,a,b,c]=await Promise.all([
   client.from('portal_members').select('user_id,display_name,unit'),
   client.from('portal_session_answers').select('user_id,session_key,response,updated_at'),
   client.from('pn_answers').select('user_id,answer_key,response,updated_at'),
   client.from('training_answers').select('user_id,activity_id,response,updated_at')
  ]);
  for(const x of [p,a,b,c])if(x.error)throw x.error;
  people=new Map((p.data||[]).map(x=>[x.user_id,x]));
  records=[
   ...(a.data||[]).map(x=>({...x,source:'sessions',key:x.session_key})),
   ...(b.data||[]).map(x=>({...x,source:'pn',key:x.answer_key})),
   ...(c.data||[]).map(x=>({...x,source:'training',key:x.activity_id}))
  ];
  const requested=new URLSearchParams(location.search).get('session');
  const mod=modules.find(x=>x.id===requested);
  if(mod)showSession(mod);else showOverview();
 }
 client.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){allowed=false;location.replace('/diretoria/');}});
 try{await load();}catch(e){$('status').textContent='Não foi possível carregar as respostas: '+String(e?.message||e);}
})();