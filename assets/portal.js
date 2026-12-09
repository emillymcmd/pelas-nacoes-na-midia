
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
function resourceAction(r){const box=el('div','admin-actions');if(r.module==='consultations'&&r.title.startsWith('Consultation 01')){const b=el('button','module-link','Ver apresentação');b.type='button';b.append(arrow());b.onclick=()=>openDirectorPresentation(b);box.append(b);return box;}const url=safeURL(r.url);
 if(url){const target=targetFor(r.url);
  if(target){const b=el('button','module-link','Acessar');b.type='button';b.append(arrow());b.onclick=()=>openTraining(target);box.append(b);}
  else{const a=el('a','module-link','Abrir');a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';a.append(arrow());box.append(a);}
 }
 if(r.file_path){const b=el('button','module-link','Baixar documento');b.type='button';b.onclick=()=>downloadFile(r,b);box.append(b);}return box;}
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
