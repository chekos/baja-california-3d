import {frame, pi} from './tools.mjs'

// Flat profiles for inscriptions and clear openings. Coordinates lie in a local XY facade.
export function bow(x,y,r,a=0,b=pi,n=12) {
  return Array.from({length:n+1},(_,i)=>[x+r*Math.cos(a+(b-a)*i/n),y+r*Math.sin(a+(b-a)*i/n)])
}
export function arch(k,mat,x,y,z,r,width,depth,n=k.steps(6,16)) {
  k.face(mat,[...bow(x,y,r,0,pi,n),...bow(x,y,r+width,pi,0,n)],z,depth)
}
export function opening(k,mat,x,y,z,w,total,depth=.08) {
  const r=w/2,c=y+total-r
  k.face(mat,[[x-r,y],[x+r,y],...bow(x,c,r,0,pi,k.steps(6,18))],z,depth)
}
// An actual void under a masonry arch. Only model the spandrel, not the door.
export function spandrel(k,mat,x,y,z,w,r,above,depth) {
  k.face(mat,[[x-w/2,y],[x-w/2,y+r+above],[x+w/2,y+r+above],[x+w/2,y],
    ...bow(x,y,r,0,pi,k.steps(6,16))],z,depth)
}
export function line(k,mat,coords,z,t) {
  for(let i=1;i<coords.length;i++) {
    const [x,y]=coords[i-1],[u,v]=coords[i]
    if(x!==u||y!==v) k.beam(mat,[x,y,z],[u,v,z],t)
  }
}
// Independent single-line capitals for signs. The two digits are a grid position.
const alphabet={
  A:'002640 1333',B:'00063645433203 3342413000',C:'45160601003041',D:'00062645412000',
  E:'46060040 0323',F:'000646 0333',G:'451606010030414323',H:'0006 0343 4640',
  I:'0646 2620 0040',J:'06464641301001',K:'0600 0246 1340',L:'060040',M:'0006234640',
  N:'00064046',O:'103041453616050110',P:'00063645443303',Q:'103041453616050110 2240',
  R:'00063645443303 2340',S:'4516050413334241301001',T:'0646 2620',U:'060110304146',
  V:'062046',W:'0600224046',X:'0640 0046',Y:'062346 2320',Z:'06460040'
}
export function letters(k,mat,text,x,y,z,w,h,t=.045) {
  const advances=[...text].map(c=>c===' '?.62:c==='I'?.66:1)
  const dx=w/advances.reduce((a,b)=>a+b,0)
  let start=x-w/2
  for (const [i,char] of [...text].entries()) {
    const size=dx*advances[i]
    if (char!==' ') {
      if(!alphabet[char])throw Error('Missing capital '+char)
      for (const path of alphabet[char].split(' ')) {
        line(k,mat,path.match(/../g).map(q=>[start+size*(.14+Number(q[0])*.18),y+Number(q[1])*h/6]),z,t)
      }
    }
    start+=size
  }
}

// A separate finial avoids extending the floor count of the volume below it.
export function cross(k,mat,x,y,z,w,h,d=.1) {
  const g=frame(k,0,x,z,y)
  g.box(mat,0,0,0,d,h,d)
  g.box(mat,0,.67*h,0,w,d,d)
}
