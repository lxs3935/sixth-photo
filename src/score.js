// Cue times measured on the instrumental master. Launch lead time is 700 ms.
export function buildScore(){
 const score=[]
 function fire(at,x,y,kind,size=1,direct=false){
   score.push([at-(direct?0:.7),x,y,(direct?'':'launch:')+kind,size])
 }
 function sides(at,kind='gold',size=.74,y=.36,dx=.29){
   for(const side of [-1,1])fire(at,.5+side*dx,y,kind,size)
 }
 sides(13.58,'blue',.62,.28)
 fire(14.34,.5,.326,'butterfly',1.02)
 sides(15.52,'fan',.66,.75,.38)
 for(let i=0;i<5;i++){
   const t=16+i*3.3
   sides(t+.16,['peony','gold','blue','willow','peony'][i],.69,.31,.36)
   fire(t+1.1,i%2?.68:.3,.189,i%2?'peony':'gold',.65)
   fire(t+2.05,i%2?.16:.84,.43,i%3?'comet':'heart',.6)
   fire(t+2.71,.5,.21,'blue',.5)
 }
 for(let i=0;i<10;i++){
   fire(33+i,i%2?.864:.136,i%3?.45:.22,['gold','peony','blue'][i%3],.44)
 }
 for(let j=0;j<5;j++)fire(43+j*.055,.09+.205*j,.31-.035*(2-Math.abs(j-2)),j%2?'gold':'salute',.84)
 // Fourteen accented beats, followed by the long willow fall.
 for(let i=0;i<14;i++){
   const at=43.61+i*.672
   const k=['fan','blue','comet','peony','fan','gold','willow','peony','blue','heart','fan','gold','comet','willow'][i]
   if(k==='fan')sides(at,k,.86,.755,.36)
   else if(i%3===0)sides(at,k,.72,.198,.34)
   else fire(at,i%2?.82:.18,.2+(i%4)*.102,k,.72)
 }
 fire(47.2,.5,.382,'heart',1.16,true)
 sides(53.14,'willow',1.24,.257,.26)
 return score.sort((a,b)=>a[0]-b[0])
}
export function getMidnight(){return Date.parse('2027-01-01T00:00:00+08:00')}
export function formatClock(seconds){
 return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(' : ')
}
