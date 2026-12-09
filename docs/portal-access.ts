
import { createClient } from "npm:@supabase/supabase-js@2.57.0";
const PORTALS=new Set(["https://pelas-nacoes-na-midia.pages.dev","https://criancacidada-pelas-nacoes-na-midia.pages.dev"]);
const TARGETS={intensive:"https://corporateintensive.pages.dev",sessions:"https://pelas-nacoes.pages.dev"};
const baseHeaders={"Access-Control-Allow-Origin":"null","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"no-store","Content-Type":"application/json"};
Deno.serve(async(req)=>{
 const origin=req.headers.get("origin")||"";const headers={...baseHeaders,"Access-Control-Allow-Origin":PORTALS.has(origin)?origin:"null"};
 const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
 if(!PORTALS.has(origin))return reply({error:"Origem não autorizada."},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return reply({error:"Método não permitido."},405);
 try{
 const url=Deno.env.get("SUPABASE_URL")!,anon=Deno.env.get("SUPABASE_ANON_KEY")!,secret=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
 const token=req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
 if(!token)return reply({error:"Faça login."},401);
 const client=createClient(url,anon,{global:{headers:{Authorization:"Bearer "+token}},auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error:authError}=await client.auth.getUser(token);
 if(authError||!user||!user.email||user.is_anonymous)return reply({error:"Sessão inválida."},401);
 const {data:role,error:roleError}=await client.rpc("portal_access_role");
 if(roleError||!role)return reply({error:"Acesso ainda não autorizado."},403);
 const body=await req.json();
 const svc=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
 if(body.action==="sso"){
   if(!Object.hasOwn(TARGETS,body.target))return reply({error:"Destino inválido."},400);
   if(!user.email_confirmed_at)return reply({error:"Confirme seu e-mail antes de continuar."},403);
   const {data,error}=await svc.auth.admin.generateLink({type:"magiclink",email:user.email});
   if(error||!data?.properties?.hashed_token||data.user?.id!==user.id)return reply({error:"Não foi possível iniciar esta formação. Tente novamente."},502);
   return reply({token_hash:data.properties.hashed_token});
 }
 if(role!=="owner"&&role!=="admin")return reply({error:"Acesso exclusivo da direção."},403);
 if(body.action==="users"){
   const page=Math.max(1,Math.min(1000,Number(body.page)||1));
   const {data,error}=await svc.auth.admin.listUsers({page,perPage:100});
   if(error)return reply({error:"Não foi possível consultar os usuários."},502);
   return reply({users:data.users.filter(u=>!u.is_anonymous).map(u=>({id:u.id,email:u.email,confirmed:!!u.email_confirmed_at})),next:data.users.length===100?page+1:null});
 }
 if(body.action==="invite"){
   const email=String(body.email||"").trim().toLowerCase();
   if(email.length>254||!/^\S+@\S+\.\S+$/.test(email))return reply({error:"Informe um e-mail válido."},400);
   const {data,error}=await svc.auth.admin.inviteUserByEmail(email,{redirectTo:"https://corporateintensive.pages.dev/reset.html"});
   if(error||!data.user)return reply({error:"Não foi possível enviar o convite. Se a conta já existir, autorize-a na lista."},400);
   const {error:memberError}=await client.from("portal_members").insert({user_id:data.user.id,role:"member",active:true,display_name:String(body.name||"").slice(0,160),unit:String(body.unit||"").slice(0,160)});
   if(memberError)return reply({error:"Convite enviado. Autorize a nova conta na lista de usuários."},409);
   return reply({ok:true});
 }
 return reply({error:"Operação inválida."},400);
 }catch{return reply({error:"Não foi possível concluir a operação. Tente novamente."},500);}
});
