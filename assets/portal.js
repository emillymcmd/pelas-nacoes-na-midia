
'use strict';
const URL_SB='https://iawxtczkjkpxlaiplkzy.supabase.co', KEY="sb_publishable_Lpa8Hmyzgnm3zPokKqXjUQ_Pok5OERz", BUCKET='pn-portal-private';
const DEST={intensive:'https://corporateintensive.pages.dev',sessions:'https://pelas-nacoes.pages.dev'};
const $=id=>document.getElementById(id);
const isDirectory=!!$('admin-area'), isAdmin=()=>role==='owner'||role==='admin';
let settingPassword=/type=(invite|recovery)/.test(location.hash);let role=null, resources=[], memberRows=[], currentFile=null, refreshSeq=0, opening=false, client;
const labels={intensive:'Corporate Intensive',sessions:'Sessions Corporate',material:'Central de Conteúdos',consultations:'Consultations'};
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;}
function errMsg(error,fallback){const s=String(error?.message||'');if(/invalid login|invalid credentials/i.test(s))return 'E-mail ou senha incorretos.';if(/email not confirmed/i.test(s))return 'Confirme seu e-mail antes de entrar.';if(/rate limit|too many/i.test(s))return 'Muitas tentativas. Aguarde alguns minutos.';return fallback;}
function status(id,txt){if($(id))$(id).textContent=txt;}
function show(id,visible){if($(id))$(id).hidden=!visible;}
function safeURL(url){try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password?u:null;}catch{return null;}}
function targetFor(url){const u=safeURL(url);if(!u||u.pathname!=='/'||u.search||u.hash)return null;return Object.keys(DEST).find(k=>DEST[k]===u.origin)||null;}
async function api(body){const {data:{session}}=await client.auth.getSession();if(!session)throw Error('Entre novamente.');const res=await fetch(URL_SB+'/functions/v1/pn-portal-access',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify(body)});const data=await res.json().catch(()=>({}));if(!res.ok)throw Error(data.error||'Não foi possível concluir a operação.');return data;}
function openTraining(target){
 if(opening)return;
 const dest=DEST[target];if(!dest)return;
 const pop=window.open(dest+'/portal-entrada.html','_blank');
 if(!pop){alert('Permita a abertura de uma nova aba para acessar a formação.');return;}
 opening=true;let sent=false,finished=false,timer;
 const finish=()=>{if(finished)return;finished=true;opening=false;clearTimeout(timer);window.removeEventListener('message',listen);};
 const listen=async ev=>{
  if(ev.origin!==dest||ev.source!==pop||!ev.data||typeof ev.data!=='object')return;
  if(ev.data.type==='pn-complete'){finish();return;}
  if(ev.data.type==='pn-error'){finish();alert('Não foi possível entrar automaticamente. Utilize o login da formação.');return;}
  if(ev.data.type!=='pn-ready'||sent)return;sent=true;
  try{const data=await api({action:'sso',target});if(finished||pop.closed)return;pop.postMessage({type:'pn-token',token_hash:data.token_hash},dest);}
  catch(e){finish();try{pop.postMessage({type:'pn-failed'},dest);}catch{}alert(e.message);}
 };
 window.addEventListener('message',listen);
 timer=setTimeout(()=>{finish();if(!pop.closed)pop.postMessage({type:'pn-failed'},dest);},30000);
}
async function downloadFile(r,button){button.disabled=true;try{const {data,error}=await client.storage.from(BUCKET).download(r.file_path);if(error)throw error;const blobURL=URL.createObjectURL(data);const a=el('a');a.href=blobURL;a.download=r.file_path.split('/').pop();document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(blobURL),60000);}catch{alert('Documento indisponível ou acesso não autorizado.');}finally{button.disabled=false;}}
function arrow(){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.6');svg.setAttribute('aria-hidden','true');const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d','M7 17 17 7M9 7h8v8');svg.append(p);return svg;}
async function openDirectorPresentation(button){
 if(!isDirectory||!isAdmin()){alert('Acesso restrito à diretoria.');return;}
 const pop=window.open('about:blank','_blank');
 if(!pop){alert('Permita a abertura de uma nova aba para acessar a apresentação.');return;}
 button.disabled=true;
 try{
  pop.document.title='Consultation 01 | Carregando';
  pop.document.body.textContent='Preparando apresentação reservada…';
  const {data,error}=await client.from('portal_director_documents').select('html').eq('id','consultation-01').single();
  if(error||!data?.html)throw Error('Apresentação indisponível ou sem autorização.');
  const blob=URL.createObjectURL(new Blob([data.html],{type:'text/html;charset=utf-8'}));
  pop.location.replace(blob);
  setTimeout(()=>URL.revokeObjectURL(blob),120000);
 }catch(e){try{pop.document.body.textContent=e.message||'Não foi possível abrir o material.';}catch{}}
 finally{button.disabled=false;}
}
// Gravações organizadas por frente. Links do Drive permanecem sob permissões próprias.
const RECORDINGS={
 intensive:[
  {title:'Corporate Intensive Mídias · Parte 01',url:'https://drive.google.com/drive/folders/1uv4VUxWtKCNtgp52WXOqethLr3SHJ7S6'},
  {title:'Corporate Intensive Mídias · Parte 02',url:'https://drive.google.com/drive/folders/1nUTtr94284gTiGujxs3Vs9FX30BoCKfN'}
 ],
 sessions:[
  {title:'Gravação · Pelas Nações / Session Corporate',url:'https://drive.google.com/drive/folders/1iFoDmo3IS9cMPFNm5E_XgbzDni1SAdjq'}
 ],
 consultations:[
  {title:'Gravação reservada · Diretoria',url:'https://drive.google.com/drive/folders/17xv81mCUmjOVq3JO4Qnzpudlg3zRG4C3'}
 ]
};
let recordingsModal=null,returnFocus=null;
function closeRecordings(){
 if(!recordingsModal)return;
 recordingsModal.remove();recordingsModal=null;
 document.removeEventListener('keydown',recordingsKeydown);
 if(returnFocus?.isConnected)returnFocus.focus();
 returnFocus=null;
}
function recordingsKeydown(e){
 if(e.key==='Escape'){closeRecordings();return;}
 if(e.key!=='Tab'||!recordingsModal)return;
 const controls=[...recordingsModal.querySelectorAll('a[href],button')];
 if(!controls.length)return;
 if(e.shiftKey&&document.activeElement===controls[0]){e.preventDefault();controls.at(-1).focus();}
 else if(!e.shiftKey&&document.activeElement===controls.at(-1)){e.preventDefault();controls[0].focus();}
}
function openRecordings(module,trigger){
 if(module==='consultations'&&(!isDirectory||!isAdmin()))return;
 const entries=RECORDINGS[module];if(!entries?.length)return;
 closeRecordings();returnFocus=trigger;
 const overlay=el('div','pn-recordings-overlay');
 overlay.setAttribute('role','presentation');
 const dialog=el('section','pn-recordings-dialog');
 dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-labelledby','pn-recordings-title');
 const top=el('div','pn-recordings-top');
 const heading=el('h2','','Qual gravação deseja assistir?');heading.id='pn-recordings-title';
 const close=el('button','pn-recordings-close','Fechar');close.type='button';close.setAttribute('aria-label','Fechar janela de gravações');close.onclick=closeRecordings;
 top.append(heading,close);
 const description=el('p','pn-recordings-description','Selecione a gravação para abrir a pasta correspondente no Google Drive.');
 const options=el('div','pn-recordings-options');
 for(const entry of entries){
  const link=el('a','pn-recordings-option',entry.title);
  link.href=entry.url;link.target='_blank';link.rel='noopener noreferrer';
  link.append(arrow());link.onclick=closeRecordings;options.append(link);
 }
 dialog.append(top,description,options);overlay.append(dialog);
 overlay.onclick=e=>{if(e.target===overlay)closeRecordings();};
 document.body.append(overlay);recordingsModal=overlay;document.addEventListener('keydown',recordingsKeydown);
 close.focus();
}
(function installRecordingsStyle(){
 if(document.getElementById('pn-recordings-style'))return;
 const style=el('style');style.id='pn-recordings-style';
 style.textContent=`
 .pn-recordings-overlay{position:fixed;inset:0;z-index:9999;background:rgba(25,37,29,.58);display:grid;place-items:center;padding:20px;backdrop-filter:blur(5px)}
 .pn-recordings-dialog{width:min(520px,100%);max-height:min(85vh,720px);overflow:auto;background:#f6f1e7;color:#23392f;border:1px solid #d7cfbf;border-radius:18px;box-shadow:0 24px 80px rgba(0,0,0,.2);padding:clamp(22px,4vw,34px)}
 .pn-recordings-top{display:flex;align-items:flex-start;justify-content:space-between;gap:15px}
 .pn-recordings-top h2{font:400 clamp(29px,5vw,41px)/1.1 'Libre Caslon Display',Georgia,serif;letter-spacing:-.03em;margin:0}
 .pn-recordings-close{border:1px solid #d7cfbf;background:transparent;border-radius:999px;padding:8px 12px;color:#23392f;font:600 11px 'DM Sans',sans-serif;cursor:pointer}
 .pn-recordings-description{font-size:13px;line-height:1.7;color:#6b7066;margin:15px 0 23px}
 .pn-recordings-options{display:grid;gap:10px}
 .pn-recordings-option{display:flex;align-items:center;justify-content:space-between;gap:18px;border:1px solid #d7cfbf;background:rgba(255,255,255,.55);border-radius:10px;padding:17px 18px;color:#23392f;font:600 13px/1.5 'DM Sans',sans-serif;text-decoration:none}
 .pn-recordings-option:hover,.pn-recordings-option:focus-visible{border-color:#b39a69;background:white}
 .pn-recordings-option svg{width:18px;height:18px;flex:0 0 18px}
 .module-item .admin-actions{display:flex;flex-wrap:wrap;gap:7px;align-items:center}
 .module-item .module-link{display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:7px 11px;min-height:30px;border:1px solid rgba(179,154,105,.43);border-radius:99px;background:rgba(255,255,255,.19);font:600 9px/1.2 'DM Sans',sans-serif;letter-spacing:.105em;text-transform:uppercase;color:#23392f;white-space:nowrap;box-shadow:none;transition:background .2s,border-color .2s}
 .module-item .module-link:hover{background:rgba(255,255,255,.6);border-color:#b39a69}
 .module-item .module-link svg{width:12px;height:12px;flex:0 0 12px}
 .module-item .pn-recordings-pending,.module-item .pn-recordings-pending:disabled{opacity:.65;cursor:default;border-style:dashed;white-space:normal;max-width:210px;text-align:center}
 @media(max-width:760px){.module-item .admin-actions{justify-content:flex-start}}
 `;
 document.head.append(style);
})();
function resourceAction(r){
 const box=el('div','admin-actions');
 if(r.module==='consultations'&&r.title.startsWith('Consultation 01')){
  const b=el('button','module-link','Apresentação');b.type='button';b.append(arrow());b.onclick=()=>openDirectorPresentation(b);box.append(b);
 }else{
  const url=safeURL(r.url);
  if(url){
   const target=targetFor(r.url);
   if(target){const b=el('button','module-link','Apresentação');b.type='button';b.append(arrow());b.onclick=()=>openTraining(target);box.append(b);}
   else{const a=el('a','module-link','Apresentação');a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';a.append(arrow());box.append(a);}
  }
 }
 if(r.module==='sessions' && /^Session Corporate 02\b/i.test(r.title)){
  const b=el('button','module-link pn-recordings-pending','Gravação ainda não disponível');
  b.type='button';b.disabled=true;b.title='A gravação desta sessão ainda não foi disponibilizada.';box.append(b);
 }else if(RECORDINGS[r.module] && (r.module!=='consultations'||(isDirectory&&isAdmin()))){
  const b=el('button','module-link','Gravações');b.type='button';b.append(arrow());b.onclick=()=>openRecordings(r.module,b);box.append(b);
 }
 if(r.file_path){const b=el('button','module-link','Baixar documento');b.type='button';b.onclick=()=>downloadFile(r,b);box.append(b);}
 return box;
}
function renderCollection(id,items,empty){const root=$(id);if(!root)return;root.replaceChildren();if(!items.length){root.append(el('p','portal-admin-note',empty));return;}for(const r of items){const row=el('div','module-item'),copy=el('div');copy.append(el('strong','',r.title));if(r.description)copy.append(el('span',r.module==='consultations'?'consultation-summary':'',r.description));row.append(copy,resourceAction(r));root.append(row);}}
async function loadResources(){
 const seq=refreshSeq;const {data,error}=await client.from('portal_resources').select('*').order('position').order('created_at');if(error)throw error;if(seq!==refreshSeq)return;resources=data||[];
 for(const [id,mod] of [['intensive-list','intensive'],['session-list','sessions'],['material-list','material'],['consultation-list','consultations']])renderCollection(id,resources.filter(r=>r.module===mod&&r.published&&(isDirectory||r.audience==='member')),'Nenhum material publicado neste módulo.');
 if(isDirectory&&isAdmin()){renderCollection('reserved-list',resources.filter(r=>r.module!=='consultations'&&r.audience==='admin'&&r.published),'Nenhum material adicional reservado.');renderManage();}
}
function renderManage(){const root=$('manage-resources');root.replaceChildren();for(const r of resources){const row=el('div','module-item'),copy=el('div');copy.append(el('strong','',r.title),el('span','',labels[r.module]+' · '+(r.published?'Publicado':'Rascunho')+' · '+(r.audience==='admin'?'Diretoria':'Membros')));const b=el('button','module-link','Editar');b.type='button';b.onclick=()=>editResource(r);row.append(copy,b);root.append(row);}}
function editResource(r){$('resource-id').value=r?.id||'';$('resource-title').value=r?.title||'';$('resource-description').value=r?.description||'';$('resource-url').value=r?.url||'';$('resource-module').value=r?.module||'sessions';$('resource-audience').value=r?.audience||'member';$('resource-position').value=r?.position??10;$('resource-published').checked=r?.published??true;$('resource-file').value='';$('remove-file').checked=false;currentFile=r?.file_path||null;status('file-current',currentFile?'Documento atual: '+currentFile.split('/').pop():'Nenhum documento vinculado.');lockAudience();if(r)$('resource-form').scrollIntoView({behavior:'smooth',block:'start'});}
function lockAudience(){const a=$('resource-audience');if($('resource-module').value==='consultations'){a.value='admin';a.disabled=true;}else a.disabled=false;}
async function saveResource(e){
 e.preventDefault();const b=e.target.querySelector('button[type=submit]');b.disabled=true;status('resource-message','Salvando…');try{
 const module=$('resource-module').value,published=$('resource-published').checked,url=$('resource-url').value.trim()||null,file=$('resource-file').files[0];let path=$('remove-file').checked?null:currentFile;
 if(url&&!safeURL(url))throw Error('Use um endereço HTTPS válido.');if(published&&!url&&!file&&!path)throw Error('Adicione um link ou documento antes de publicar.');if(file){if(file.size>20971520)throw Error('O documento excede 20 MB.');const name=file.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9._-]/g,'_').slice(-150)||'documento';path=crypto.randomUUID()+'/'+name;const {error}=await client.storage.from(BUCKET).upload(path,file,{upsert:false});if(error)throw Error('Não foi possível enviar o documento.');}
 const values={module,title:$('resource-title').value.trim(),description:$('resource-description').value.trim(),url,file_path:path,audience:module==='consultations'?'admin':$('resource-audience').value,published,position:Number($('resource-position').value)||0};
 const id=$('resource-id').value;const result=id?await client.from('portal_resources').update(values).eq('id',id).select('id').single():await client.from('portal_resources').insert(values).select('id').single();if(result.error)throw Error('Não foi possível salvar o material. Confira suas permissões e os campos.');
 await loadResources();editResource(null);status('resource-message','Material salvo com sucesso.');
 }catch(e){status('resource-message',e.message||'Não foi possível salvar.');}finally{b.disabled=false;}
}
async function loadMembers(){
 if(!isDirectory||!isAdmin())return;const seq=refreshSeq;status('members-message','Carregando membros…');try{
 const {data:members,error}=await client.from('portal_members').select('user_id,role,active,unit,display_name');if(error)throw error;
 let users=[],page=1;while(page){const r=await api({action:'users',page});users.push(...r.users);page=r.next;}if(seq!==refreshSeq||!isAdmin())return;const map=new Map(members.map(m=>[m.user_id,m]));memberRows=users.map(u=>({u,m:map.get(u.id)}));renderMembers();status('members-message',users.length+' contas cadastradas.');
 }catch{status('members-message','Não foi possível consultar os usuários. Tente atualizar.');}
}
function renderMembers(){
 const root=$('member-list');root.replaceChildren();
 for(const {u,m} of memberRows){const box=el('div','member-row');box.append(el('strong','',m?.display_name||u.email||'Conta cadastrada'),el('span','portal-admin-note',(u.email||'')+' · '+(m?(m.active?'Ativo':'Revogado'):'Aguardando liberação')+(u.confirmed?'':' · E-mail não confirmado')));
 const canEdit=m?.role!=='owner'&&(role==='owner'||m?.role!=='admin');
 if(!canEdit){box.append(el('span','portal-admin-note',m?.role==='owner'?'Proprietário · acesso preservado':'Administrador'));root.append(box);continue;}
 const controls=el('div','member-controls'),roleSelect=el('select'),active=el('select'),name=el('input'),unit=el('input');
 for(const [value,label] of [['member','Membro'],...(role==='owner'?[['admin','Administrador']]:[])]){const op=el('option','',label);op.value=value;roleSelect.append(op);}roleSelect.value=m?.role||'member';
 for(const [value,label] of [['true','Autorizado'],['false','Revogado']]){const op=el('option','',label);op.value=value;active.append(op);}active.value=String(m?.active??true);name.value=m?.display_name||'';name.placeholder='Nome';unit.value=m?.unit||'';unit.placeholder='Unidade';name.maxLength=160;unit.maxLength=160;
 for(const [label,control] of [['Permissão',roleSelect],['Acesso',active],['Nome',name],['Unidade',unit]]){const l=el('label','',label);l.append(control);controls.append(l);}box.append(controls);
 const b=el('button','module-link',m?'Salvar permissões':'Autorizar conta');b.type='button';b.onclick=async()=>{b.disabled=true;try{const v={role:roleSelect.value,active:active.value==='true',unit:unit.value,display_name:name.value};const result=m?await client.from('portal_members').update(v).eq('user_id',u.id).select('user_id').single():await client.from('portal_members').insert({...v,user_id:u.id}).select('user_id').single();if(result.error)throw result.error;await loadMembers();status('members-message','Permissões atualizadas.');}catch{status('members-message','Não foi possível atualizar essa conta.');}finally{b.disabled=false;}};box.append(b);root.append(box);}
}
function clearPrivate(){document.querySelectorAll('[data-library-nav]').forEach(e=>e.hidden=true);if($('portal-nav')){$('portal-nav').href='#portal-login';status('portal-nav-label','Entrar no portal');}resources=[];memberRows=[];for(const id of ['intensive-list','session-list','material-list','consultation-list','reserved-list','manage-resources','member-list'])$(id)?.replaceChildren();show('acervo',false);show('admin-area',false);show('account',false);show('view-library',false);show('access-denied',false);document.querySelectorAll('[data-admin]').forEach(e=>e.hidden=true);}
async function refresh(){
 const seq=++refreshSeq;clearPrivate();role=null;show('portal-login',true);status('login-message','Verificando acesso…');
 try{const {data:{session}}=await client.auth.getSession();if(seq!==refreshSeq)return;if(!session){status('login-message','');return;}
 const {data:{user},error:ue}=await client.auth.getUser();if(seq!==refreshSeq)return;if(ue||!user)throw Error('Sessão indisponível.');
 const {data:r,error}=await client.rpc('portal_access_role');if(seq!==refreshSeq)return;if(error)throw error;
 if(!r){status('login-message','Seu cadastro aguarda autorização da diretoria.');show('account',true);status('account-name',user.email);return;}
 role=r;show('portal-login',false);show('account',true);status('account-name',user.email+' · '+(isAdmin()?'Diretoria':'Membro'));document.querySelectorAll('[data-admin]').forEach(e=>e.hidden=!isAdmin());
 if(isDirectory&&!isAdmin()){show('access-denied',true);return;}
 await loadResources();if(seq!==refreshSeq)return;if(isDirectory){show('admin-area',true);await loadMembers();}else{show('acervo',true);show('view-library',true);document.querySelectorAll('[data-library-nav]').forEach(e=>e.hidden=false);if($('portal-nav')){$('portal-nav').href='#acervo';status('portal-nav-label','Explorar acervo');}}
 }catch{clearPrivate();show('portal-login',true);status('login-message','Não foi possível consultar seu acesso. Verifique a conexão e tente novamente.');}
}
async function start(){
 if(!window.supabase){status('login-message','Não foi possível carregar a autenticação. Atualize a página.');return;}
 client=window.supabase.createClient(URL_SB,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 $('login-form').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;status('login-message','Entrando…');try{const {error}=await client.auth.signInWithPassword({email:$('login-email').value.trim(),password:$('login-password').value});if(error)throw error;$('login-password').value='';await refresh();}catch(e){status('login-message',errMsg(e,'Não foi possível entrar. Confira sua conexão e tente novamente.'));}finally{b.disabled=false;}};
 $('logout').onclick=async()=>{clearPrivate();show('portal-login',true);const {error}=await client.auth.signOut({scope:'global'});if(error){status('login-message','Não foi possível encerrar todas as sessões. Tente novamente.');show('account',true);}else await refresh();};
 $('recover').onclick=async()=>{const email=$('login-email').value.trim();if(!email){status('login-message','Informe o e-mail cadastrado.');return;}try{const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:'https://corporateintensive.pages.dev/reset.html'});if(error)throw error;status('login-message','Se houver uma conta, você receberá as instruções de recuperação.');}catch(e){status('login-message',errMsg(e,'Não foi possível solicitar a recuperação agora.'));}};
 document.querySelectorAll('[data-open-module]').forEach(a=>a.onclick=e=>{e.preventDefault();const r=resources.find(x=>x.module===a.dataset.openModule&&x.published&&x.audience==='member');if(!r){document.getElementById(a.dataset.openModule==='material'?'conteudos':a.dataset.openModule)?.scrollIntoView();return;}const target=targetFor(r.url),url=safeURL(r.url);if(target)openTraining(target);else if(url)window.open(url.href,'_blank','noopener,noreferrer');else if(r.file_path)downloadFile(r,{disabled:false});});
 if(isDirectory){$('resource-form').onsubmit=saveResource;$('resource-module').onchange=lockAudience;$('resource-cancel').onclick=()=>{editResource(null);status('resource-message','');};$('refresh-users').onclick=loadMembers;$('invite-form').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;status('members-message','Enviando convite…');try{await api({action:'invite',email:$('invite-email').value.trim(),name:$('invite-name').value.trim(),unit:$('invite-unit').value.trim()});e.target.reset();await loadMembers();status('members-message','Convite enviado.');}catch(e){status('members-message',e.message);}finally{b.disabled=false;}};lockAudience();}
 client.auth.onAuthStateChange((event)=>{if(event==='SIGNED_OUT')setTimeout(refresh,0);if(event==='SIGNED_IN'&&role===null&&!settingPassword)setTimeout(refresh,0);});
 // Invitation links may create a session without a password. Set a password on the same authenticated account.
 if(settingPassword){
  const form=$('login-form');form.hidden=true;show('portal-login',true);
  const recovery=el('form');const l=el('label','','Defina sua nova senha');const input=el('input');input.type='password';input.minLength=8;input.required=true;input.autocomplete='new-password';l.append(input);const b=el('button','btn','Salvar senha');b.type='submit';recovery.append(l,b);form.after(recovery);
  recovery.onsubmit=async e=>{e.preventDefault();b.disabled=true;const {error}=await client.auth.updateUser({password:input.value});if(error){status('login-message','Não foi possível definir a senha. Solicite um novo link.');b.disabled=false;return;}settingPassword=false;recovery.remove();form.hidden=false;await refresh();};status('login-message','Defina sua senha para continuar.');return;
 }
 await refresh();
 document.addEventListener('visibilitychange',async()=>{if(document.visibilityState==='visible'&&role){const {data}=await client.rpc('portal_access_role');if(data!==role)await refresh();}});
}
start().catch(()=>status('login-message','Não foi possível iniciar o portal. Atualize a página.'));
