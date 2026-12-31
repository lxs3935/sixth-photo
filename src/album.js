export const letter={
  to:'你',from:'星光',photos:[],private:false,
  captions:['愿此刻的你，心里有光。','愿平常的日子也有惊喜。','愿所有的等待都有回音。','愿你去看更远的风景。','愿你所求皆如愿。'],
  verses:[['见字如面，','很高兴，陪你来到新的一年。'],['愿你有时间，','去走想走的路，','去见想见的人。'],['愿新年的每一次快门，','都留住你舍不得的瞬间。'],['新年快乐，','愿你岁岁平安。']]
}
export const personal=new URLSearchParams(location.hash.slice(1)).get('gift')
export async function unlock(){
 if(!personal)return
 if(!/^[\w-]{43}$/.test(personal))throw Error('link')
 const key=await crypto.subtle.importKey('raw',Uint8Array.from(atob(personal.replace(/-/g,'+').replace(/_/g,'/')+'='),s=>s.charCodeAt(0)),'AES-GCM',false,['decrypt'])
 async function open(file){
  const res=await fetch('./'+file+'.bin',{signal: AbortSignal.timeout ? AbortSignal.timeout(18000) : undefined})
  if(!res.ok)throw Error('resource')
  const raw=new Uint8Array(await res.arrayBuffer())
  return crypto.subtle.decrypt({name:'AES-GCM',iv:raw.slice(0,12)},key,raw.subarray(12))
 }
 const [note,album]=await Promise.all([open('letter'),open('album')])
 const lengths=new DataView(album),photos=[]
 for(let p=0;p<album.byteLength;){
   const size=lengths.getUint32(p);p+=4
   const img=new Image()
   img.alt='第 '+(photos.length+1)+' 张照片'
   img.src=URL.createObjectURL(new Blob([album.slice(p,p+size)],{type:'image/jpeg'}))
   photos.push(img);p+=size
 }
 if(photos.length!==5)throw Error('album')
 await Promise.all(photos.map(img=>img.decode()))
 Object.assign(letter,JSON.parse(new TextDecoder().decode(note)),{photos,private:true})
}
