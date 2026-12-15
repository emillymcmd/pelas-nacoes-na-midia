'use strict';
(async function(){
 const URL_SB='https://iawxtczkjkpxlaiplkzy.supabase.co', KEY='sb_publishable_Lpa8Hmyzgnm3zPokKqXjUQ_Pok5OERz';
 const gate=document.getElementById('session02-access-gate'),notice=document.getElementById('session02-save-status'),feedback=document.getElementById('saveFeedback');
 if(!window.supabase||!gate){if(gate)gate.querySelector('.session-gate-status').textContent='Não foi possível verificar o acesso. Atualize a página.';return}
 const client=window.supabase.createClient(URL_SB,KEY);
 const setNotice=text=>{if(notice)notice.textContent=text;if(feedback)feedback.textContent=text};
 const fields=()=>[...document.querySelectorAll('#words-inputs input')].map((input,i)=>({name:'word'+(i+1),element:input})).concat(['activity1','activity2','activity3','response-history','response-future','response-perception'].map(name=>({name,element:document.getElementById(name)}))).filter(x=>x.element);
 let user=null, timer=0, saving=false, pending=false, enabled=false;
 const compose=()=>Object.fromEntries(fields().map(x=>[x.name,x.element.value.trim()]));
 async function save(){
  if(!enabled||!user)return;
  if(saving){pending=true;return}
  saving=true;setNotice('Salvando respostas…');
  try{
   const {error}=await client.from('portal_session_answers').upsert({user_id:user.id,session_key:'session-corporate-02',response:compose(),updated_at:new Date().toISOString()},{onConflict:'user_id,session_key'});
   if(error)throw error;
   setNotice('Respostas salvas em sua conta.');
  }catch(err){setNotice('Não foi possível salvar. Verifique a conexão e tente novamente.');console.error('Session 02 save:',err)}
  finally{saving=false;if(pending){pending=false;setTimeout(save,200)}}
 }
 function queue(){if(!enabled)return;setNotice('Alterações ainda não salvas.');clearTimeout(timer);timer=setTimeout(save,850)}
 try{
  const {data:{user:activeUser},error:authErr}=await client.auth.getUser();
  if(authErr||!activeUser){gate.querySelector('.session-gate-status').textContent='Entre no portal com seu e-mail e senha para acessar esta sessão.';return}
  const {data:role,error:roleErr}=await client.rpc('portal_access_role');
  if(roleErr||!role){gate.querySelector('.session-gate-status').textContent='Sua conta ainda não está autorizada para esta formação.';return}
  user=activeUser;
  const {data:stored,error:readErr}=await client.from('portal_session_answers').select('response').eq('user_id',user.id).eq('session_key','session-corporate-02').maybeSingle();
  if(readErr)throw readErr;
  if(stored&&stored.response&&typeof stored.response==='object'){
   const response=stored.response;
   fields().forEach(({name,element})=>{if(typeof response[name]==='string')element.value=response[name]});
  }
  enabled=true;
  for(const {element} of fields()){element.addEventListener('input',queue);element.addEventListener('change',queue)}
  gate.hidden=true;
  document.body.classList.add('session02-unlocked');
  setNotice(stored?'Respostas anteriores restauradas.':'Suas respostas serão salvas nesta conta.');
  window.addEventListener('pagehide',()=>{if(timer){clearTimeout(timer);save()}});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&timer){clearTimeout(timer);save()}});
  // Existing export remains available; the server database is the primary record.
  const manual=document.getElementById('session02-manual-save');
  if(manual)manual.onclick=()=>{clearTimeout(timer);save()};
 }catch(e){console.error('Session 02 access:',e);gate.querySelector('.session-gate-status').textContent='Não foi possível validar a sessão. Retorne ao portal e entre novamente.'}
})();