/* Service worker do Afinco: só cuida do aviso da aula do dia. Não guarda páginas, então o app sempre abre na versão nova */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch{}
 e.waitUntil(self.registration.showNotification(d.t||'Sua aula de hoje está pronta',{body:d.c||'Abra o Afinco para ver.',icon:d.i||'/icones/afinco-v3-192.png',badge:'/icones/aviso-96.png',lang:'pt-BR',tag:d.g||'aula-do-dia',data:{u:d.u||'/'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=new URL(e.notification.data?.u||'/',self.location.origin);if(u.origin!==self.location.origin)return;
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async l=>{const j=l.find(c=>new URL(c.url).pathname.startsWith(u.pathname));if(j){await j.focus();return j.navigate(u.href).catch(()=>{})}return self.clients.openWindow(u.href)}))});
