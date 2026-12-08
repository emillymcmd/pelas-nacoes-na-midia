// Cloudflare Pages Function: validates Cloudflare Access JWT before serving any private content.
const decode = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')), c=>c.charCodeAt(0));
const parse = s => JSON.parse(new TextDecoder().decode(decode(s)));
const headers = {'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'"};
const page = (title, body, status=200) => new Response(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>body{margin:0;background:#f6f1e7;color:#23392f;font:16px/1.7 Georgia,serif}main{max-width:760px;margin:10vh auto;padding:28px}h1{font-size:clamp(36px,7vw,66px);font-weight:400;line-height:1.1}a{color:inherit}section{border-top:1px solid #d7cfbf;padding:24px 0}small{letter-spacing:.15em;text-transform:uppercase}</style><main><small>Projeto Criança Cidadã · Pelas Nações</small><h1>${title}</h1>${body}<p><a href="/">Retornar ao portal</a></p></main></html>`,{status,headers});
export async function onRequest({request,env}) {
 const domain=env.ACCESS_TEAM_DOMAIN, aud=env.ACCESS_AUD;
 if (!domain || !aud || !/^[a-z0-9-]+\.cloudflareaccess\.com$/i.test(domain)) return page('Diretoria e matriz','<p>O ambiente reservado aguarda a configuração de acesso pela administração.</p>',503);
 try {
  const token=request.headers.get('Cf-Access-Jwt-Assertion')||'';
  const parts=token.split('.'); if(parts.length!==3) throw Error();
  const [h,p,s]=parts, head=parse(h), claims=parse(p), now=Date.now()/1000;
  if(head.alg!=='RS256'||claims.iss!==`https://${domain}`||!Array.isArray(claims.aud)||!claims.aud.includes(aud)||typeof claims.exp!=='number'||claims.exp<=now|| (claims.nbf && claims.nbf>now)) throw Error();
  const response=await fetch(`https://${domain}/cdn-cgi/access/certs`); if(!response.ok) throw Error();
  const {keys}=await response.json(); const jwk=keys.find(k=>k.kid===head.kid); if(!jwk) throw Error();
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(s),new TextEncoder().encode(`${h}.${p}`))) throw Error();
  return page('Diretoria e matriz','<section><h2>Consultations</h2><p>Nenhuma consultoria publicada neste ambiente.</p></section><section><h2>Direcionamentos administrativos</h2><p>Os registros serão disponibilizados pela administração.</p></section>');
 } catch {return page('Acesso reservado','<p>Não foi possível validar sua autorização. Acesse pelo endereço protegido da instituição ou procure a administração.</p>',403);}
}
