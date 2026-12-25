// Woods and orchards for the classic WebGLRenderer: every tree picks its detail by distance, crowns move in the wind and
// leaves let the light through. Metres, y up. Needs only Three.js and trees from `weedsjs/trees`.
import * as THREE from 'three'
import {growTree} from './trees.js'

/** Reach of the details in metres for a tree of ordinary size. */
export const groveReach=Object.freeze({full:20,mid:50,low:130,far:Infinity})

/** The same tree in several details, ready for `createGrove`. `options` are those of `growTree`. */
export function growLevels(form='broad',options={},reach=groveReach){
  return Object.entries(reach).map(([detail,upTo])=>({tree:growTree(form,{...options,detail}),upTo}))
}

const BEND=`
  uniform vec4 uWind;
  vec3 groveBend(vec3 p,vec3 root,float loose){
    float phase=dot(root.xz,vec2(.071,.053)),t=uWind.w,strength=length(uWind.xz),h=max(p.y-root.y,0.);
    float gust=.55+.45*sin(t*.9-phase*3.)+.18*sin(t*2.3+phase*11.);
    vec3 d=vec3(uWind.x,0.,uWind.z)*gust*h*h*.0016;
    if(loose>0.){vec3 q=p*1.7+phase;d+=vec3(sin(t*3.1+q.x+q.y),.6*sin(t*3.7+q.z),cos(t*2.9+q.z-q.y))*strength*.035*min(1.,h*.5);}
    return d;}`

function moving(source,shared,glow){
  const leaf=glow!==null,m=source.clone(),before=source.onBeforeCompile
  m.customProgramCacheKey=()=>'weedsjs-grove-'+(leaf?'leaf':'wood')+source.customProgramCacheKey()
  m.onBeforeCompile=(s,r)=>{
    before?.call(source,s,r);Object.assign(s.uniforms,shared)
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>'+BEND).replace('#include <project_vertex>',`
      #ifdef USE_INSTANCING
        vec3 rootAt=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;vec3 stood=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
        // Back into the space of the instance, so that shadows, fog and logarithmic depth keep working.
        transformed+=inverse(mat3(modelMatrix)*mat3(instanceMatrix))*groveBend(stood,rootAt,${leaf?'1.':'0.'});
      #endif
      #include <project_vertex>`)
    if(!leaf)return
    // Leaves shade by the crown they belong to, so the back of a blade is not turned into the dark.
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uGlow;')
      .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;')
      .replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replaceAll('RE_Direct( directLight,',`reflectedLight.directDiffuse+=directLight.color*diffuseColor.rgb*vec3(1.05,1.15,.55)*uGlow*(.25+.75*pow(saturate(dot(directLight.direction,-geometryViewDir)),2.))*RECIPROCAL_PI*saturate(.65-.5*dot(geometryNormal,directLight.direction));
        RE_Direct( directLight,`))
  }
  return m
}

/**
 * Plants `species`, each a list of levels `{tree, upTo}` sorted from near to far, at `places` as for `plantTrees`.
 * A level can hold `{card, upTo}` with a card from `weedsjs/cards`. A place is
 * `{at:[x,y,z], tree, turn, scale, tall, tone}`. Call `update(camera, seconds, wind)` once per picture.
 * A level may bring its own `wood` and `leaves` materials. `cull` draws only the trees that the camera of `update` can see,
 * while shadow maps still get all of them.
 */
export function createGrove(species,places,{wood,leaves,glow=.8,slack=.12,cull=false}={}){
  if(!species.length||species.some(l=>!l.length||l.some((v,i)=>!(v.upTo>(i?l[i-1].upTo:0)))||l.at(-1).upTo!==Infinity))throw new RangeError('Levels need a rising reach that ends with Infinity')
  if(places.some(p=>!species[p.tree??0]))throw new RangeError('A place names a tree that does not exist')
  if(species.some(l=>l.some(v=>!v.card&&(!(v.wood??wood)||!(v.leaves??leaves)))))throw new RangeError('A grove needs a material for wood and one for leaves')
  const group=new THREE.Group(),shared={uWind:{value:new THREE.Vector4(1,0,.4,0)},uGlow:{value:glow}},mats=new Map(),o=new THREE.Object3D(),tone=new THREE.Color()
  group.name='grove'
  const skin=(m,leaf)=>{const k=m.uuid+leaf;if(!mats.has(k))mats.set(k,moving(m,shared,leaf?glow:null));return mats.get(k)}
  const shapes=l=>l.card?[l.card.geometry]:[l.tree.wood,l.tree.leaves]
  const rows=places.map(p=>{const k=p.scale??1;o.position.set(...p.at);o.rotation.set(0,p.turn??0,0);o.scale.set(k,k*(p.tall??1),k);o.updateMatrix();return{at:new THREE.Vector3(...p.at),kind:p.tree??0,size:Math.max(k,.01),tone:p.tone??1,matrix:o.matrix.clone(),level:-1,ball:null}})
  const sets=species.map((levels,kind)=>{const mine=rows.filter(r=>r.kind===kind);return{levels,mine,meshes:levels.map(l=>shapes(l).map((g,i)=>{const m=new THREE.InstancedMesh(g,l.card?.material??skin(i?l.leaves??leaves:l.wood??wood,i),Math.max(1,mine.length));m.setColorAt(0,tone.setScalar(1));m.count=0;m.castShadow=true;m.receiveShadow=!l.card;if(l.card)m.customDepthMaterial=l.card.shadow;m.frustumCulled=false;group.add(m)
    // Trees behind the viewer still throw shadows into the picture: they follow after the visible ones in the buffer.
    if(cull){m.userData.all=0;m.onBeforeShadow=()=>{m.userData.seen=m.count;m.count=m.userData.all};m.onAfterShadow=()=>{m.count=m.userData.seen}}
    return m}))}})
  if(cull)for(const s of sets){
    const box=new THREE.Box3();for(const l of s.levels)for(const g of shapes(l)){if(!g.boundingBox)g.computeBoundingBox();if(!g.boundingBox.isEmpty())box.union(g.boundingBox)}
    const ball=box.getBoundingSphere(new THREE.Sphere());for(const r of s.mine)r.ball=ball.clone().applyMatrix4(r.matrix)
  }
  const eye=new THREE.Vector3(),last=new THREE.Vector3(1e9,0,0),view=new THREE.Matrix4(),drawn=new THREE.Matrix4(),frustum=new THREE.Frustum(),ball=new THREE.Sphere(),ahead=new THREE.Vector3(),looked=new THREE.Vector3(),up=new THREE.Vector3(),tilt=new THREE.Vector3(),lens=new THREE.Matrix4()
  let changed=0
  // The view is taken wider than it is, so that small movements need no new buffers: 1 m and about 3 degrees.
  const STEP=1,TURN=.055,inside=r=>{ball.copy(r.ball);ball.radius=ball.radius*1.05+2*STEP+ball.center.distanceTo(eye)*TURN*1.5;return frustum.intersectsSphere(ball)}
  function sort(far){
    let count=0
    for(const s of sets){
      let dirty=false
      if(far)for(const r of s.mine){
        const d=r.at.distanceTo(eye)/r.size;let l=s.levels.findIndex(v=>d<=v.upTo)
        // A tree keeps its level until the viewer is clearly past the limit.
        if(r.level>=0&&l!==r.level&&d<s.levels[r.level].upTo*(1+slack)&&(r.level===0||d>s.levels[r.level-1].upTo*(1-slack)))l=r.level
        if(l!==r.level){r.level=l;dirty=true;count++}
      }
      if(cull)for(const r of s.mine){const seen=inside(r);if(seen!==r.seen){r.seen=seen;dirty=true}}
      if(!dirty)continue
      const n=s.levels.map(()=>0),put=r=>{const i=n[r.level]++;for(const m of s.meshes[r.level]){m.setMatrixAt(i,r.matrix);m.setColorAt(i,tone.setScalar(r.tone))}}
      let shown=n
      if(cull){for(const r of s.mine)if(r.seen)put(r);shown=n.slice();for(const r of s.mine)if(!r.seen)put(r)}else s.mine.forEach(put)
      s.meshes.forEach((pair,l)=>pair.forEach(m=>{m.count=shown[l];m.userData.all=n[l];m.visible=n[l]>0;m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true}))
    }
    return count
  }
  return{group,levelOf:i=>rows[i].level,
    /** Returns how many trees changed their detail, so that a host with a still shadow map knows when to draw it again. */
    update(camera,seconds=0,wind){
      shared.uWind.value.w=seconds;if(wind){shared.uWind.value.x=wind.x;shared.uWind.value.z=wind.z}
      camera.updateMatrixWorld();eye.setFromMatrixPosition(camera.matrixWorld);group.updateWorldMatrix(true,false);group.worldToLocal(eye)
      const moved=!(eye.distanceTo(last)<STEP)
      let turned=false
      if(cull){
        view.multiplyMatrices(camera.matrixWorldInverse,group.matrixWorld);ahead.set(-view.elements[2],-view.elements[6],-view.elements[10]).normalize();up.set(view.elements[1],view.elements[5],view.elements[9]).normalize()
        turned=ahead.distanceTo(looked)>TURN||up.distanceTo(tilt)>TURN||!lens.equals(camera.projectionMatrix)
      }
      if(!moved&&!turned)return 0
      if(cull){looked.copy(ahead);tilt.copy(up);lens.copy(camera.projectionMatrix);frustum.setFromProjectionMatrix(drawn.multiplyMatrices(camera.projectionMatrix,view),camera.coordinateSystem,camera.reversedDepth)}
      // Distances count from the last place where the details were sorted.
      if(moved)last.copy(eye)
      changed=sort(moved);return changed
    },
    set({glow:g}={}){if(g!==undefined)shared.uGlow.value=g},
    dispose(){group.removeFromParent();for(const s of sets)for(const p of s.meshes)for(const m of p)m.dispose();for(const m of mats.values())m.dispose()}
  }
}
