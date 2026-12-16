import * as T from './vendor/three.js';
import {hexagrams} from './data.js';
import {dialNumber,nearestAngle,STEP} from './logic.js';
export function createInstrument(host,onChange){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let renderer;try{renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});}catch{return null;}
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NoToneMapping;host.prepend(renderer.domElement);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,60);camera.position.set(0,.1,12.5);
 scene.add(new T.HemisphereLight(0xb7b79b,0x161b14,1.1));const light=new T.DirectionalLight(0xf4dab0,1.5);light.position.set(-3,5,7);scene.add(light);
 const body=new T.Group();body.rotation.set(-.35,-.18,-.1);scene.add(body);const rotator=new T.Group();body.add(rotator);
 // A simple cast-bronze edge supports the photographic, timeworn surface.
 const bronze=new T.MeshStandardMaterial({color:0x3b3d2c,metalness:.35,roughness:.94});
 // A closed annular casting: front, back and inner wall share a real opening.
 const aperture=1.44;
 const profile=[[aperture,-.115],[3.0,-.115],[3.025,-.08],[3.025,.045],[2.995,.075],[aperture+.025,.075],[aperture,.045],[aperture,-.115]].map(([r,z])=>new T.Vector2(r,z));
 const edge=new T.Mesh(new T.LatheGeometry(profile,160),bronze);edge.rotation.x=Math.PI/2;rotator.add(edge);
 const plateMaterial=new T.MeshBasicMaterial({color:0xffffff,transparent:true,alphaTest:.22,side:T.DoubleSide});
 const plate=new T.Mesh(new T.RingGeometry(aperture,3.15,160),plateMaterial);plate.visible=false;plate.position.z=.09;rotator.add(plate);let plateTexture=null;
 new T.TextureLoader().load('assets/ritual/bronze-disc-v1.png',texture=>{plate.visible=true;plateTexture=texture;texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());plateMaterial.map=texture;plateMaterial.needsUpdate=true;needsRender=true;},undefined,()=>{plate.visible=false;needsRender=true;});
 // Eight traditional signs, accurately drawn rather than generated in the image.
 // They ornament the plate; selection still uses the 64-number King Wen sequence.
 const engraving=document.createElement('canvas');engraving.width=engraving.height=2048;const ec=engraving.getContext('2d');
 const symbols=[1,58,30,51,2,52,29,57];
 function engrave(){ec.clearRect(0,0,2048,2048);symbols.forEach((number,index)=>{const h=hexagrams[number-1],a=index*Math.PI/4;ec.save();ec.translate(1024+Math.sin(a)*680,1024-Math.cos(a)*680);ec.rotate(a);ec.fillStyle='#b5a079';ec.shadowColor='#131a12';ec.shadowBlur=2;ec.shadowOffsetY=3;for(let j=0;j<3;j++){const y=(1-j)*27;if(h.lines_bottom_to_top[j])ec.fillRect(-64,y,128,11);else{ec.fillRect(-64,y,49,11);ec.fillRect(15,y,49,11);}}ec.textAlign='center';ec.textBaseline='middle';ec.font='44px WenKai, serif';ec.fillStyle='#ad9870';ec.fillText(h.name,0,68);ec.restore();});}
 engrave();const engravingTexture=new T.CanvasTexture(engraving);engravingTexture.colorSpace=T.SRGBColorSpace;
 const signs=new T.Mesh(new T.RingGeometry(aperture,3.15,160),new T.MeshBasicMaterial({map:engravingTexture,transparent:true,depthWrite:false,opacity:.74}));signs.position.z=.105;rotator.add(signs);
 document.fonts.load('44px WenKai').then(()=>{if(disposed)return;engrave();engravingTexture.needsUpdate=true;needsRender=true;});
 // A transparent HTML label floats inside the aperture and stays readable while the rim turns.
 let number=1,angle=0,target=0,dragging=false,lastTime=0,velocity=0,pause=reduced,visible=true,lastFrame=0,raf=0,hoverX=0,hoverY=0,disposed=false,gesture=null,startX=0,startY=0,viewX=-.35,viewY=-.18,previousX=0,previousY=0,needsRender=true,drawnAngle=Infinity,drawnX=Infinity,drawnY=Infinity;
 function setHex(n){number=n;}
 setHex(1);
 function updateNumber(){const n=dialNumber(angle);if(n!==number){setHex(n);onChange(n);}}
 function resize(){needsRender=true;const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.position.z=Math.max(12.5,12/camera.aspect);camera.updateProjectionMatrix();}
 const ro=new ResizeObserver(resize);ro.observe(host);resize();
 // One direct manipulation surface. Lock a drag to its initial dominant axis.
 host.style.touchAction='none';
 host.addEventListener('pointerdown',e=>{if(e.button!==0)return;dragging=true;gesture=null;startX=previousX=e.clientX;startY=previousY=e.clientY;velocity=0;lastTime=performance.now();host.setPointerCapture(e.pointerId);host.classList.add('dragging');});
 host.addEventListener('pointermove',e=>{const r=host.getBoundingClientRect();hoverX=(e.clientX-r.left)/r.width-.5;hoverY=(e.clientY-r.top)/r.height-.5;if(!dragging)return;const now=performance.now();if(!gesture){const dx=e.clientX-startX,dy=e.clientY-startY;if(Math.hypot(dx,dy)<6)return;gesture=Math.abs(dx)>=Math.abs(dy)?'turn':'tilt';}
 const dx=e.clientX-previousX,dy=e.clientY-previousY;if(gesture==='tilt'){viewX=T.MathUtils.clamp(viewX+dy*.007,-.95,.75);}else{const delta=dx*.008;angle+=delta;target=angle;velocity=T.MathUtils.clamp(delta/Math.max(.008,(now-lastTime)/1000),-3,3);updateNumber();}previousX=e.clientX;previousY=e.clientY;lastTime=now;});
 function release(e){if(!dragging)return;dragging=false;host.classList.remove('dragging');if(gesture==='turn'){const recent=e?.type==='pointerup'&&performance.now()-lastTime<90;target=Math.round((angle+(recent?velocity*.12:0))/STEP)*STEP;}velocity=0;gesture=null;}
 host.addEventListener('pointerup',release);host.addEventListener('pointercancel',release);host.addEventListener('lostpointercapture',release);host.addEventListener('pointerleave',()=>{hoverX=hoverY=0;});
 host.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowUp'||e.key==='ArrowDown'){viewX=T.MathUtils.clamp(viewX+(e.key==='ArrowDown'?.15:-.15),-.95,.75);return;}const n=e.key==='Home'?1:e.key==='End'?64:((dialNumber(target)-1+(e.key==='ArrowRight'?1:-1)+64)%64)+1;target=nearestAngle(angle,n);if(reduced)angle=target;});
 const io=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;});io.observe(host);
 function frame(t){if(disposed)return;raf=requestAnimationFrame(frame);if(document.hidden||!visible||t-lastFrame<1000/45)return;const dt=Math.min((t-lastFrame)/1000,.05);lastFrame=t;if(!dragging||gesture!=='turn'){angle+=(target-angle)*(1-Math.exp(-dt*11));if(Math.abs(target-angle)<.0001)angle=target;updateNumber();}rotator.rotation.z=angle;
 const smooth=1-Math.exp(-dt*14);body.rotation.x+=(viewX+(!pause&&!dragging?hoverY*.08:0)-body.rotation.x)*smooth;body.rotation.y+=(viewY+(!pause&&!dragging?hoverX*.12:0)-body.rotation.y)*smooth;body.position.y=0;if(!needsRender&&Math.abs(angle-drawnAngle)<.00001&&Math.abs(body.rotation.x-drawnX)<.00001&&Math.abs(body.rotation.y-drawnY)<.00001)return;renderer.render(scene,camera);drawnAngle=angle;drawnX=body.rotation.x;drawnY=body.rotation.y;needsRender=false;}
 raf=requestAnimationFrame(frame);
 const api={select(n,instant=false){target=nearestAngle(angle,n);if(instant||reduced){angle=target;setHex(n);onChange(n);}},setPaused(value){pause=value;},resetView(){viewX=-.35;viewY=-.18;},getNumber(){return number;},dispose(){disposed=true;cancelAnimationFrame(raf);ro.disconnect();io.disconnect();scene.traverse(o=>{o.geometry?.dispose();});plateTexture?.dispose();engravingTexture.dispose();renderer.dispose();}};return api;
}
