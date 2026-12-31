// Cache only the immutable release payload. Neither the fragment nor any
// decrypted media is stored by the worker. Support iOS byte-range audio.
import {createHash} from 'node:crypto'
import {readdir,readFile,writeFile} from 'node:fs/promises'
const files=(await readdir('dist',{recursive:true})).filter(f=>/\.(webp|svg|woff2?|html|css|bin|wasm|task|js|mp3)$/.test(f)&&f!=='sw.js').sort()
const sum=createHash('sha256')
for (const file of files)sum.update(await readFile('dist/'+file))
const worker=`
const id='sixth-photo-${sum.digest('hex').slice(0,16)}-2'
const list=${JSON.stringify(files)}
const root=self.registration.scope
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(id)
 await cache.addAll(list.map(f=>new Request(new URL(f,root),{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k!==id&&k.startsWith('sixth-photo-')).map(k=>caches.delete(k)))
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const request=event.request
 if(request.method!=='GET'||!request.url.startsWith(root))return
 const path=request.url.slice(root.length).split(/[?#]/)[0]||'index.html'
 if(!list.includes(path))return
 event.respondWith((async()=>{
  const cache=await caches.open(id)
  const res=await cache.match(root+path)
  if(!res)return fetch(request)
  const range=request.headers.get('Range')
  if(!range||path!=='tide.mp3')return res
  const data=await res.arrayBuffer(),size=data.byteLength
  const match=/^bytes=([0-9]*)-([0-9]*)$/.exec(range)
  if(!match)return res
  const lo=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]))
  const hi=match[1]&&match[2]?Math.min(size-1,Number(match[2])):size-1
  if(lo>hi)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}})
  return new Response(data.slice(lo,hi+1),{status:206,headers:{
   'Content-Type':'audio/mpeg','Content-Length':String(hi-lo+1),'Accept-Ranges':'bytes','Content-Range':'bytes '+lo+'-'+hi+'/'+size
  }})
 })())
})
`
await writeFile('dist/sw.js',worker)
