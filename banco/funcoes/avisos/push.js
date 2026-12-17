/* Web Push sem biblioteca: cifra do RFC 8291 (aes128gcm) e assinatura VAPID do RFC 8292. Roda no Supabase e no Node dos testes */
const te=new TextEncoder(),S=crypto.subtle;
export const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
export const de64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const junta=(...l)=>{const r=new Uint8Array(l.reduce((s,x)=>s+x.length,0));let n=0;for(const x of l){r.set(x,n);n+=x.length}return r};
const hkdf=async(sal,ikm,info,n)=>new Uint8Array(await S.deriveBits({name:'HKDF',hash:'SHA-256',salt:sal,info},await S.importKey('raw',ikm,'HKDF',false,['deriveBits']),n*8));
/* par e sal entram de fora só no teste; no uso normal são novos a cada envio */
export async function cifra(texto,p256dh,auth,{par,sal}={}){
 const ua=de64(p256dh),as=par||await S.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']),sl=sal||crypto.getRandomValues(new Uint8Array(16));
 const pub=new Uint8Array(await S.exportKey('raw',as.publicKey)),chave=await S.importKey('raw',ua,{name:'ECDH',namedCurve:'P-256'},false,[]);
 const seg=new Uint8Array(await S.deriveBits({name:'ECDH',public:chave},as.privateKey,256));
 const ikm=await hkdf(de64(auth),seg,junta(te.encode('WebPush: info\0'),ua,pub),32),cek=await hkdf(sl,ikm,te.encode('Content-Encoding: aes128gcm\0'),16),iv=await hkdf(sl,ikm,te.encode('Content-Encoding: nonce\0'),12);
 const c=new Uint8Array(await S.encrypt({name:'AES-GCM',iv},await S.importKey('raw',cek,'AES-GCM',false,['encrypt']),junta(te.encode(texto),new Uint8Array([2]))));
 return junta(sl,new Uint8Array([0,0,16,0,pub.length]),pub,c)}
export async function geraChaves(){const k=await S.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);return{privada:await S.exportKey('jwk',k.privateKey),publica:b64(await S.exportKey('raw',k.publicKey))}}
export async function assina(endpoint,{privada,publica},agora=Date.now()){
 const p=o=>b64(te.encode(JSON.stringify(o))),d=p({typ:'JWT',alg:'ES256'})+'.'+p({aud:new URL(endpoint).origin,exp:Math.floor(agora/1e3)+43200,sub:'https://afinco.pages.dev'});
 const k=await S.importKey('jwk',privada,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
 return `vapid t=${d}.${b64(await S.sign({name:'ECDSA',hash:'SHA-256'},k,te.encode(d)))}, k=${publica}`}
/* Só serviços de entrega conhecidos: o endereço vem do aparelho e não pode virar um pedido a um site qualquer */
export const entrega=u=>{try{const x=new URL(u);return x.protocol==='https:'&&!x.port&&!x.username&&/(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/.test(x.hostname)}catch{return false}};
export async function envia(a,corpo,chaves){if(!entrega(a.endpoint))return 410;
 const r=await fetch(a.endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(1e4),headers:{Authorization:await assina(a.endpoint,chaves),'Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream',TTL:'14400',Urgency:'normal',Topic:'aula-do-dia'},body:await cifra(corpo,a.p256dh,a.auth)});
 await r.body?.cancel();return r.status}
