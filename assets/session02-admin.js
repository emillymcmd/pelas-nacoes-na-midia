'use strict';
(async function(){
 const holder=document.getElementById('session02-admin-panel'),root=document.getElementById('session02-admin-list'),filter=document.getElementById('session02-unit-filter');
 if(!holder||!root||!filter||!window.supabase)return;
 const client=window.supabase.createClient('https://iawxtczkjkpxlaiplkzy.supabase.co','sb_publishable_Lpa8Hmyzgnm3zPokKqXjUQ_Pok5OERz');
 let rows=[],people=new Map();
 const fields=[['word1','Palavra 1'],['word2','Palavra 2'],['word3','Palavra 3'],['word4','Palavra 4'],['word5','Palavra 5'],['activity1','Atividade 1'],['activity2','Atividade 2'],['activity3','Atividade 3'],['response-history','Nossa história'],['response-future','Contribuição futura'],['response-perception','Percepção da comunidade']];
 const label=entry=>entry?.display_name||'Participante sem nome';
 const unit=entry=>entry?.unit||'Unidade não informada';
 const getEntries=()=>rows.filter(row=>!filter.value||unit(people.get(row.user_id))===filter.value);
 const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n};
 function render(){
  root.replaceChildren();const visible=getEntries();
  const count=el('p',visible.length+' resposta(s) registrada(s).','portal-admin-note');root.append(count);
  if(!visible.length)return;
  for(const row of visible){
    const person=people.get(row.user_id),details=el('details',undefined,'session02-admin-answer'),summary=el('summary',label(person)+' · '+unit(person)+' · '+new Date(row.updated_at).toLocaleString('pt-BR'));
    const content=el('div',undefined,'session02-response-content');
    const resp=row.response||{};
    fields.forEach(([key,title])=>{const block=el('p');const strong=el('strong',title+': ');block.append(strong,document.createTextNode(String(resp[key]||'Não respondido')));content.append(block)});
    details.append(summary,content);root.append(details);
  }
 }
 async function load(){
  root.replaceChildren(el('p','Carregando respostas…','portal-admin-note'));
  try{
   const {data:{user},error:authError}=await client.auth.getUser();if(authError||!user)return;
   const {data:role,error:roleError}=await client.rpc('portal_access_role');if(roleError||!['admin','owner'].includes(role))return;
   holder.hidden=false;
   const [a,b]=await Promise.all([client.from('portal_session_answers').select('user_id,session_key,response,updated_at').eq('session_key','session-corporate-02').order('updated_at',{ascending:false}),client.from('portal_members').select('user_id,display_name,unit')]);
   if(a.error)throw a.error;if(b.error)throw b.error;
   rows=a.data||[];people=new Map((b.data||[]).map(p=>[p.user_id,p]));
   const old=filter.value,units=[...new Set((b.data||[]).map(p=>unit(p)))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
   filter.replaceChildren(el('option','Todas as unidades'));
   filter.firstChild.value='';
   units.forEach(u=>{const op=el('option',u);op.value=u;filter.append(op)});filter.value=units.includes(old)?old:'';
   render();
  }catch(err){root.replaceChildren(el('p','Não foi possível carregar as respostas. '+err.message,'portal-admin-note'))}
 }
 filter.addEventListener('change',render);
 document.getElementById('session02-admin-refresh').addEventListener('click',load);
 document.getElementById('session02-admin-export').addEventListener('click',()=>{
  const head=['Participante','Unidade','Data de atualização',...fields.map(x=>x[1])];
  const clean=value=>{let text=String(value??'');if(/^[=+@\-]/.test(text.trim()))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';};
  const data=[head,...getEntries().map(row=>{const p=people.get(row.user_id),resp=row.response||{};return [label(p),unit(p),row.updated_at,...fields.map(([k])=>resp[k]||'')];})];
  const csv='\uFEFF'+data.map(line=>line.map(clean).join(';')).join('\r\n'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='Session_Corporate_02_Respostas.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
 });
 client.auth.onAuthStateChange((event)=>{if(event==='SIGNED_IN')setTimeout(load,200);else if(event==='SIGNED_OUT'){holder.hidden=true;rows=[];root.replaceChildren()}});
 await load();
})();