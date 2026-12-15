'use strict';
(async()=>{
 const $=id=>document.getElementById(id);
 const client=window.supabase.createClient('https://iawxtczkjkpxlaiplkzy.supabase.co','sb_publishable_Lpa8Hmyzgnm3zPokKqXjUQ_Pok5OERz');
 const sections=[
  {id:'sessions',name:'Sessions Corporate',description:'Diagnósticos das Sessions Corporate'},
  {id:'pn',name:'Pelas Nações · Respostas anteriores',description:'Respostas registradas nas apresentações anteriores'},
  {id:'intensive',name:'Corporate Intensive Mídias',description:'Atividades das Partes 01 e 02'}
 ];
 const labels={'session-corporate-02':'Session Corporate 02 · Quem somos nós? A Verdade','presentation_v3':'Apresentação Pelas Nações · Respostas anteriores'};
 const fieldLabels={'word1':'Palavra 1','word2':'Palavra 2','word3':'Palavra 3','word4':'Palavra 4','word5':'Palavra 5','activity1':'Atividade 1','activity2':'Atividade 2','activity3':'Atividade 3','response-history':'Nossa história','response-future':'Contribuição futura','response-perception':'Percepção da comunidade','inicial':'Inicial','mudanca':'Mudança','chegada':'Chegada','contribuicao':'Contribuição','permanencia':'Permanência','quem':'Quem','selected':'Seleção'};
 let records=[],people=new Map(),source='',key='',unit='',isAllowed=false;
 function el(tag,txt,cls){const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n;}
 function option(select,value,label){const o=el('option',label);o.value=value;select.append(o);}
 function nameFor(r){const p=people.get(r.user_id);return p?.display_name||'Participante sem nome';}
 function unitFor(r){const p=people.get(r.user_id);return p?.unit||'Unidade não informada';}
 function sectionLabel(r){if(r.source==='intensive')return 'Atividade '+String(r.key).padStart(2,'0');return labels[r.key]||r.key;}
 function groupKey(r){return r.source+'::'+r.key;}
 function flatten(obj,prefix='',output=[]){
  if(obj===null||obj===undefined)return output;
  if(Array.isArray(obj)){obj.forEach((v,i)=>flatten(v,prefix?prefix+' · '+(i+1):String(i+1),output));return output;}
  if(typeof obj==='object'){Object.entries(obj).forEach(([k,v])=>flatten(v,prefix?prefix+' · '+(fieldLabels[k]||k):fieldLabels[k]||k,output));return output;}
  output.push([prefix||'Resposta',String(obj)]);return output;
 }
 function filtered(){return records.filter(r=>(!source||r.source===source)&&(!key||groupKey(r)===key)&&(!unit||unitFor(r)===unit));}
 function updateOptions(){
  const select=$('presentation');select.replaceChildren();option(select,'','Todas as apresentações e atividades');
  const unique=new Map(records.filter(r=>!source||r.source===source).map(r=>[groupKey(r),sectionLabel(r)]));
  [...unique].sort((a,b)=>a[1].localeCompare(b[1],'pt-BR',{numeric:true})).forEach(([k,label])=>option(select,k,label));
  if(unique.has(key))select.value=key;else{key='';select.value='';}
  const units=$('unit');units.replaceChildren();option(units,'','Todas as unidades');
  [...new Set(records.filter(r=>(!source||r.source===source)&&(!key||groupKey(r)===key)).map(unitFor))].sort((a,b)=>a.localeCompare(b,'pt-BR')).forEach(x=>option(units,x,x));
  if([...units.options].some(x=>x.value===unit))units.value=unit;else{unit='';units.value='';}
 }
 function render(){
  const root=$('results');root.replaceChildren();const selected=filtered();
  $('total').textContent=selected.length+' registro(s) encontrado(s) · '+new Set(selected.map(r=>r.user_id)).size+' participante(s)';
  if(!selected.length){root.append(el('p','Nenhuma resposta corresponde aos filtros selecionados.','empty'));return;}
  const grouped=new Map();
  selected.forEach(r=>{const k=groupKey(r);if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(r);});
  for(const [k,rows] of grouped){
   const group=el('section',undefined,'response-group'),head=el('div',undefined,'group-heading');
   head.append(el('h2',sectionLabel(rows[0])),el('span',rows.length+' resposta(s)','count'));group.append(head);
   for(const r of rows){
    const det=el('details',undefined,'person-answer'),summary=el('summary');
    const title=el('span',nameFor(r)+' · '+unitFor(r));
    const date=el('small',new Date(r.updated_at).toLocaleString('pt-BR'));
    summary.append(title,date);
    const answers=el('div',undefined,'answer-fields');
    const values=flatten(r.response);
    if(!values.length)answers.append(el('p','Nenhum campo respondido.','empty'));
    for(const [label,value] of values){const row=el('div',undefined,'answer-field');row.append(el('strong',label),el('p',value||'Não respondido'));answers.append(row);}
    det.append(summary,answers);group.append(det);
   }root.append(group);
  }
 }
 async function load(){
  $('status').textContent='Atualizando respostas…';
  try{
   const {data:{user}}=await client.auth.getUser();if(!user){location.replace('/diretoria/');return;}
   const {data:role,error:roleError}=await client.rpc('portal_access_role');
   if(roleError||!['owner','admin'].includes(role)){location.replace('/diretoria/');return;}
   isAllowed=true;
   const [p,a,b,c]=await Promise.all([
    client.from('portal_members').select('user_id,display_name,unit'),
    client.from('portal_session_answers').select('user_id,session_key,response,updated_at'),
    client.from('pn_answers').select('user_id,answer_key,response,updated_at'),
    client.from('training_answers').select('user_id,activity_id,response,updated_at')
   ]);
   for(const result of [p,a,b,c])if(result.error)throw result.error;
   people=new Map((p.data||[]).map(x=>[x.user_id,x]));
   records=[
    ...(a.data||[]).map(x=>({...x,source:'sessions',key:x.session_key})),
    ...(b.data||[]).map(x=>({...x,source:'pn',key:x.answer_key})),
    ...(c.data||[]).map(x=>({...x,source:'intensive',key:String(x.activity_id)}))
   ].sort((a,b)=>new Date(b.updated_at)-new Date(a.updated_at));
   updateOptions();render();
   $('status').textContent='Respostas atualizadas.';
  }catch(e){$('status').textContent='Não foi possível carregar todas as respostas: '+e.message;}
 }
 $('source').addEventListener('change',e=>{source=e.target.value;key='';unit='';updateOptions();render();});
 $('presentation').addEventListener('change',e=>{key=e.target.value;unit='';updateOptions();render();});
 $('unit').addEventListener('change',e=>{unit=e.target.value;render();});
 $('refresh').addEventListener('click',load);
 $('export').addEventListener('click',()=>{
  if(!isAllowed)return;
  const rows=filtered();if(!rows.length)return;
  const cols=['Formação','Apresentação/Atividade','Participante','Unidade','Atualizado em','Respostas'];
  const clean=v=>{let s=String(v??'');if(/^[=+@\-]/.test(s.trim()))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
  const data=[cols,...rows.map(r=>[sections.find(x=>x.id===r.source)?.name||r.source,sectionLabel(r),nameFor(r),unitFor(r),r.updated_at,flatten(r.response).map(([a,b])=>a+': '+b).join(' | ')])];
  const url=URL.createObjectURL(new Blob(['\uFEFF'+data.map(row=>row.map(clean).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
  const a=el('a');a.href=url;a.download='Pelas_Nacoes_Central_de_Respostas.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
 });
 client.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){isAllowed=false;location.replace('/diretoria/');}});
 await load();
})().catch(()=>{document.getElementById('status').textContent='Não foi possível iniciar a central. Atualize a página.';});
