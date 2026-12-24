import {blade,tuft,fanLeaf,berry} from './botany.js'

const pi=Math.PI,golden=2.39996323

// Wild shrubs grow from a stool. The stems leave the ground around the root
// instead of forking from one trunk.
export function scrubShape(kind,b,rng,h,variant=0){
  return kind==='hazel'?hazel(b,rng,h,variant):blackthorn(b,rng,h,variant)
}

function stem(h,root,d,height,span,rise,phase,wander,joints){
  const foot=h.step(root,d,height*(.02+.045*span/height),0),path=[foot]
  for(let j=1;j<=joints;j++){
    const t=j/joints
    path.push(h.step(foot,d,span*(.42*t+.58*t*t),rise*t+.03*height*Math.sin(t*pi),
      wander*height*Math.sin(t*6.4+phase)*t))
  }
  return path
}

// Long rods arch outward with age. The broad leaves stand in two rows and
// turn their faces up to the light.
function hazel(b,rng,h,v){
  const {vec,paint,step,direction,leaf,grain}=h
  const bark=paint(0x7a6650,0x755f49,.2),young=paint(0x86794a,0x7d6242,.28)
  const bud=paint(0x8c9a4b,0x7c5a3a,.4,grain)
  const greens=[0x44702f,0x537f36,0x638d3e,0x3b6630].map(c=>paint(c,0xc9a23a,.74,leaf))
  const height=2.1,phase=.7+.83*v,root=vec(),count=11
  for(let i=0;i<count;i++){
    const age=i/count,a=phase+i*golden+.3*rng(),d=direction(a),tier=i%4===3?1:0,start=b.mark()
    const rise=height*(.97-.44*age**1.2-.1*rng()),span=height*(.1+.38*age+.05*rng())
    const path=stem(h,root,d,height,span,rise,a,.02,7)
    b.stalk(path,path.map((p,j)=>(.019-.006*age)*(1-.125*j)),bark,tier,5)
    for(let j=1;j<=6;j++){
      const p=path[j],low=j<3
      for(const side of low?[j%2?1:-1]:[1,-1]){
        const theta=a+side*(1.05+.3*rng())+(j%2?.4:-.3),out=direction(theta)
        const reach=height*(.13+.07*rng())*(1-.05*j),level=Math.max(tier,side<0&&j%2?1:0),twig=b.mark()
        const end=step(p,out,reach,reach*(.3+.3*rng()),.02),mid=p.clone().lerp(end,.52)
        mid.y+=.02
        b.stalk([p,mid,end],[.0055,.0036,.0018],young,level,3)
        tuft(b,h,end,.007,.014,bud,Math.max(1,level),theta,4,-.17)
        for(let k=0;k<6;k++){
          const t=.24+.152*k,joint=p.clone().lerp(end,t);joint.y+=.02*Math.sin(t*pi)
          const angle=theta+(k===5?0:k%2?1.02:-1.02)+.3*(rng()-.5),ray=direction(angle)
          const near=Math.max(level,k===4?2:k%3===1?1:0),mark=b.mark()
          const size=(.056+.02*rng())*(k===5?1.12:1)
          const base=step(joint,ray,size*.95,.012)
          b.thread(joint,base,.0022,angle+pi*.5,young,near,-.2,.6,joint)
          const normal=ray.clone().multiplyScalar(.22+.5*rng());normal.y=.8+.3*rng()
          fanLeaf(b,h,base,normal,size,greens[(i+j+k)%4],near,angle,
            {count:near>1?16:near?11:8,teeth:.075,point:.2,aspect:1.1,fold:.22})
          b.attach(mark,near,joint)
        }
        b.attach(twig,level,p)
      }
    }
    tuft(b,h,path.at(-1),.01,.02,bud,tier,phase+i,5,-.2)
    b.attach(start,tier,path[0])
  }
}

// Dark, zigzag branches with short spurs. Every other spur ends in a thorn.
// Sloes sit close to the wood.
function blackthorn(b,rng,h,v){
  const {vec,paint,step,direction,leaf,pod}=h
  const bark=paint(0x3c332d,0x39302b,.15),twigs=paint(0x51443a,0x483a32,.2)
  const thorn=paint(0x6a5746,0x57463a,.2),sloe=paint(0x4d6a4d,0x2f3a5e,.6,pod)
  const greens=[0x35592c,0x446a33,0x527639,0x2f5029].map(c=>paint(c,0xb58f38,.74,leaf))
  const height=1.5,phase=.31+1.13*v,root=vec(),count=12
  for(let i=0;i<count;i++){
    const age=i/count,a=phase+i*golden+.35*rng(),d=direction(a),tier=i%4===3?1:0,start=b.mark()
    const rise=height*(.96-.38*age-.1*rng()),span=height*(.1+.42*age)
    const path=stem(h,root,d,height,span,rise,a,.035,7)
    b.stalk(path,path.map((p,j)=>(.016-.004*age)*(1-.125*j)),bark,tier,4)
    for(let j=1;j<=7;j++){
      const p=path[j]
      for(const side of j===7?[0]:[1,-1]){
        const theta=a+side*(1.2+.3*rng())+(j%2?.5:-.4),out=direction(theta)
        const reach=height*(.075+.026*j+.07*rng()),level=Math.max(tier,side<0&&j%3===0?1:0),twig=b.mark()
        const end=step(p,out,reach,reach*(.25+.45*rng()),-.02),mid=p.clone().lerp(end,.5)
        mid.addScaledVector(out,.01);mid.y+=(j%2?.018:-.012)
        b.stalk([p,mid,end],[.0048,.0034,.0016],twigs,level,3)
        for(const t of [.35,.72]){
          const q=p.clone().lerp(end,t),angle=theta+(t<.5?1.35:-1.35)
          b.stalk([q,step(q,direction(angle),.036,.012)],[.0021,.0002],thorn,2,3)
        }
        for(let k=0;k<9;k++){
          const t=.14+.107*k,joint=p.clone().lerp(end,t),angle=theta+k*golden,mark=b.mark()
          const near=Math.max(level,k%4===3?2:k%4===0?0:1)
          // Fewer, broader leaves carry the crown at a distance.
          const length=(near?.046:.066)+.014*rng()
          blade(b,h,joint,angle,length,length*(.18+.5*rng()),length*(near?.5:.64),
            greens[(i+j+k)%4],near,.1*length,angle,near>1?.1:0,near>1?6:near?4:3)
          b.attach(mark,near,joint)
        }
        if((i+j)%3===0&&side>=0){
          const level2=Math.max(1,level)
          for(const t of [.3,.58]){
            const q=p.clone().lerp(end,t);q.y-=.012
            berry(b,h,q,.0095,1.05,sloe,level2,.35+.04*j,q,t<.5?6:5)
          }
        }
        b.attach(twig,level,p)
      }
    }
    b.attach(start,tier,path[0])
  }
}
