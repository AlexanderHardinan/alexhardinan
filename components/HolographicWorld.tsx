'use client';
import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
const places = [
 ['Thailand',100.88,12.93,-42,-42], ['Saudi Arabia',36.565,28.3835,-42,-35],
 ['Philippines',122,12.8797,42,-15], ['Malaysia',101.6869,3.139,-65,20],
 ['Singapore',103.8198,1.3521,42,43], ['France',2.2137,46.2276,-45,-35], ['Europe',15.2551,54.526,35,-50],
] as const;
type World = {points:number[][];rings:number[][][]};
export default function HolographicWorld(){
 const host=useRef<HTMLDivElement>(null); const labels=useRef<(HTMLSpanElement|null)[]>([]); const [failed,setFailed]=useState(false);
 useEffect(()=>{
  const el=host.current; if(!el)return;
  let renderer:T.WebGLRenderer; try{renderer=new T.WebGLRenderer({alpha:true,antialias:true});}catch{setFailed(true);return;}
  renderer.setClearColor(0,0); renderer.setPixelRatio(Math.min(window.devicePixelRatio,2)); el.prepend(renderer.domElement);
  renderer.domElement.style.cssText='position:absolute;inset:0;width:100%;height:100%;background:transparent';
  const scene=new T.Scene(), group=new T.Group(); scene.add(group);
  const projector=new T.Group(); scene.add(projector);
  const camera=new T.PerspectiveCamera(36,1,.1,100); camera.position.set(0,1.4,20); camera.lookAt(0,0,0);
  const project=(lon:number,lat:number,z=0)=>new T.Vector3(lon/24,(lat-10)/24,z);
  const line=(points:T.Vector3[],color:number,opacity:number)=>{const obj=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false}));group.add(obj);return obj;};
  const textureCanvas=document.createElement('canvas');textureCanvas.width=64;textureCanvas.height=64;const ctx=textureCanvas.getContext('2d')!;const grad=ctx.createRadialGradient(32,32,0,32,32,32);grad.addColorStop(0,'rgba(255,255,255,1)');grad.addColorStop(.2,'rgba(255,255,255,.9)');grad.addColorStop(.45,'rgba(255,255,255,.25)');grad.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);const tex=new T.CanvasTexture(textureCanvas);
  const dots=(pts:T.Vector3[],size:number,color:number,opacity:number)=>{const obj=new T.Points(new T.BufferGeometry().setFromPoints(pts),new T.PointsMaterial({size,color,map:tex,transparent:true,opacity,depthWrite:false}));group.add(obj);return obj;};
  // A floating projection emitter, separate from the projected geography.
  const emitterY=-3.75;
  const emitterRings:T.Mesh<T.RingGeometry,T.MeshBasicMaterial>[]=[];
  for(let i=0;i<6;i++){
   const radius=.65+i*.47;
   const ring=new T.Mesh(new T.RingGeometry(radius,radius+.035,128,1,i*.7,Math.PI*(i%2?1.55:2)),new T.MeshBasicMaterial({color:i%2?0x00cfff:0x087fae,transparent:true,opacity:.85,side:T.DoubleSide,depthWrite:false}));
   ring.rotation.x=-Math.PI/2+.28;ring.position.y=emitterY+i*.045;projector.add(ring);emitterRings.push(ring);
  }
  const beamGeometry=new T.BufferGeometry();
  const beamPositions:number[]=[];const beamAlpha:number[]=[];
  for(let i=0;i<80;i++){
   const a=i*2.399963;const x=Math.cos(a)*(.3+(i%9)*.15);const z=Math.sin(a)*.65;
   beamPositions.push(x,emitterY,z,Math.cos(a)*6.8,-.8+(i%7)*.45,Math.sin(a)*.4);beamAlpha.push(.65,0);
  }
  beamGeometry.setAttribute('position',new T.Float32BufferAttribute(beamPositions,3));beamGeometry.setAttribute('strength',new T.Float32BufferAttribute(beamAlpha,1));
  const beamMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0}},vertexShader:'attribute float strength; varying float v; varying vec3 p; void main(){v=strength;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float time; varying float v; varying vec3 p; void main(){float wave=0.35+0.65*pow(0.5+0.5*sin(p.y*8.-time*5.+p.x),3.);gl_FragColor=vec4(0.02,0.65,0.95,v*wave*0.48);}' });
  projector.add(new T.LineSegments(beamGeometry,beamMaterial));
  const sparks=dots(Array.from({length:240},()=>new T.Vector3()),.12,0x00bfff,.8);group.remove(sparks);projector.add(sparks);sparks.frustumCulled=false;
  const nodes=places.map(p=>project(p[1],p[2],.13));
  const rings=nodes.map((p,i)=>{const ring=new T.Mesh(new T.RingGeometry(.09,.11,40),new T.MeshBasicMaterial({color:0x00b5e8,transparent:true,opacity:.8,side:T.DoubleSide,depthWrite:false}));ring.position.copy(p);group.add(ring);line([p,p.clone().add(new T.Vector3(0,0,.65))],0x00bfff,.85);dots([p.clone().add(new T.Vector3(0,0,.65))],.32,0x00bfff,1);return ring;});
  const routes=nodes.filter((_,i)=>i!==2).map((p,i)=>{const a=nodes[2],mid=a.clone().lerp(p,.5);mid.z=1.2+a.distanceTo(p)*.17;mid.y+=.3;const curve=new T.QuadraticBezierCurve3(a,mid,p);line(curve.getPoints(100),0x008cce,.6);const particles=dots(Array.from({length:12},()=>a.clone()),.19,0x00cfff,1);particles.frustumCulled=false;return {curve,particles,i};});
  let land:T.Points|undefined; const layers:T.Points[]=[];let alive=true;const abort=new AbortController();fetch('/hologram-world.json',{signal:abort.signal}).then(r=>{if(!r.ok)throw Error();return r.json() as Promise<World>}).then(data=>{if(!alive)return;land=dots(data.points.map(p=>project(p[0],p[1],.04)),.13,0x00b9e8,1); for(let k=1;k<=5;k++){layers.push(dots(data.points.map(p=>project(p[0],p[1],-k*.13)),.12,0x008fd4,.16));} dots(data.points.map(p=>project(p[0],p[1],.07)),.23,0x00aaff,.16);data.rings.forEach(r=>{const pts=r.filter(p=>p[1]>-65).map(p=>project(p[0],p[1]));if(pts.length>1)line(pts,0x0088b7,.45);});}).catch(()=>{if(alive)setFailed(true);});
  const scan=line([new T.Vector3(-7.5,0,.2),new T.Vector3(7.5,0,.2)],0x00cfff,.6);
  const pointer={x:0,y:0};const move=(e:PointerEvent)=>{const r=el.getBoundingClientRect();pointer.x=(e.clientX-r.left)/r.width-.5;pointer.y=(e.clientY-r.top)/r.height-.5;};const leave=()=>{pointer.x=pointer.y=0;};el.addEventListener('pointermove',move);el.addEventListener('pointerleave',leave);
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.position.z=Math.max(17,25/camera.aspect);camera.lookAt(0,-.45,0);camera.updateProjectionMatrix();};const ro=new ResizeObserver(resize);ro.observe(el);resize();
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');let visible=true;const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;});io.observe(el);let frame=0;
  const animate=(ms:number)=>{frame=requestAnimationFrame(animate);if(!visible)return;const t=reduced.matches?0:ms*.001;group.rotation.x=-.32+Math.sin(t*.55)*.12+(reduced.matches?0:pointer.y*.35);group.rotation.y=Math.sin(t*.4)*.24+(reduced.matches?0:pointer.x*.4);group.position.y=.55+Math.sin(t*.8)*.22; beamMaterial.uniforms.time.value=t; emitterRings.forEach((r,i)=>{r.rotation.z=t*(i%2?-.5:.7)+i; r.material.opacity=.55+.35*Math.sin(t*2+i);}); const sa=sparks.geometry.getAttribute("position"); for(let i=0;i<sa.count;i++){const f=(i*.618033+t*(.16+(i%5)*.025))%1;const a=i*2.399963;sa.setXYZ(i,Math.cos(a)*(.35+f*5.8),emitterY+f*4.8,Math.sin(a)*(.4+f*.45));}sa.needsUpdate=true; layers.forEach((l,i)=>{(l.material as T.PointsMaterial).opacity=.08+.12*(.5+.5*Math.sin(t*3-i*.8));});scan.position.y=-2.8+(t*.8)%6; if(land)(land.material as T.PointsMaterial).opacity=.78+.15*Math.sin(t*2);
   rings.forEach((r,i)=>{const phase=(t*.55+i*.17)%1;r.scale.setScalar(1+phase*4);r.material.opacity=.9*(1-phase);});routes.forEach(({curve,particles,i})=>{const attr=particles.geometry.getAttribute('position');for(let j=0;j<attr.count;j++){const p=curve.getPoint((t*.25+j*.025+i*.13)%1);attr.setXYZ(j,p.x,p.y,p.z);}attr.needsUpdate=true;});
   group.updateMatrixWorld(true);nodes.forEach((p,i)=>{const label=labels.current[i];if(!label)return;const v=group.localToWorld(p.clone().add(new T.Vector3(0,0,.65))).project(camera);label.style.left=`${(v.x+1)*50}%`;label.style.top=`${(1-v.y)*50}%`;});renderer.render(scene,camera);};frame=requestAnimationFrame(animate);
  return()=>{alive=false;abort.abort();cancelAnimationFrame(frame);ro.disconnect();io.disconnect();el.removeEventListener('pointermove',move);el.removeEventListener('pointerleave',leave);scene.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.Line||o instanceof T.Points){o.geometry.dispose();o.material.dispose();}});tex.dispose();renderer.dispose();renderer.domElement.remove();};
 },[]);
 return <section aria-label="Global Culinary Journey" style={{width:'100%',minWidth:0,background:'transparent',border:0,boxShadow:'none'}}><div ref={host} style={{position:'relative',width:'100%',height:'clamp(300px, 56vw, 650px)',background:'transparent',overflow:'hidden'}}>{places.map((p,i)=><span key={p[0]} ref={el=>{labels.current[i]=el;}} style={{position:'absolute',zIndex:1,pointerEvents:'none',transform:`translate(calc(-50% + ${p[3]}px), ${p[4]}px)`,fontSize:'clamp(9px, 1.1vw, 13px)',fontWeight:800,color:'#00658b',textShadow:'0 0 3px white, 0 0 8px #65dfff',whiteSpace:'nowrap'}}>{p[0]}</span>)}{failed&&<p style={{position:'absolute',bottom:0,left:0,fontSize:12}}>3D map unavailable on this device. Culinary destinations: {places.map(p=>p[0]).join(', ')}.</p>}</div></section>;
}
