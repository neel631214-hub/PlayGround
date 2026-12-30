(() => {
'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const mapCanvas=document.getElementById('minimap'),mctx=mapCanvas.getContext('2d');
const Wmap=[
'1111111111111111',
'1000001000000011',
'1011101011111011',
'1010001000011011',
'1010111111011011',
'1000100001000011',
'1110101111111011',
'1000101000001011',
'1011101011111011',
'1000001000001011',
'1011111111101011',
'1010000000100011',
'1010111110111111',
'1000001000000001',
'1111111111111111'];
const W=16,H=15;
let zbuf=[],keys={},running=false,won=false,last=0,shake=0;
let px=1.5,py=13.5,pa=-Math.PI/2,pitch=0,flash=true,battery=100,keysFound=0,activeTime=0;
const keyItems=[{x:7.5,y:13.5,g:false},{x:12.5,y:8.5,g:false},{x:7.5,y:1.5,g:false}];
let monster={x:14.5,y:1.5,angle:0,alarm:0,stunned:0};
function size(){canvas.width=innerWidth;canvas.height=innerHeight}addEventListener('resize',size);size();
function wall(x,y){if(x<0||y<0||x>=W||y>=H)return true;return Wmap[y|0][x|0]!=='0'}
function move(dx,dy){const r=.18;if(!wall(px+dx*r,py))px+=dx*r;if(!wall(px,py+dy*r))py+=dy*r}
function cast(rx,ry){return rx>=W||ry>=H||rx<0||ry<0||Wmap[ry|0][rx|0]!=='0'}
function ray(angle){let dist=0;while(dist<22){dist+=.025;let x=px+Math.cos(angle)*dist,y=py+Math.sin(angle)*dist;if(cast(x,y))return dist}return 22}
function rot(){pa+=(keys.KeyA||keys.ArrowLeft?-1:0)*.035;pa+=(keys.KeyD||keys.ArrowRight?1:0)*.035}
function update(dt){if(!running)return;activeTime+=dt;rot();let sp=(keys.ShiftLeft||keys.ShiftRight)?3.2:2.1;if(keys.KeyW||keys.ArrowUp)move(Math.cos(pa)*sp*dt,Math.sin(pa)*sp*dt);if(keys.KeyS||keys.ArrowDown)move(-Math.cos(pa)*sp*.75*dt,-Math.sin(pa)*sp*.75*dt);if(keys.KeyA||keys.ArrowLeft){}if(keys.KeyD||keys.ArrowRight){}
if(keys.KeyE)interact();
if(flash&&battery>0)battery-=dt*.85;else if(battery<100&&!flash)battery+=dt*.12;
const md=Math.hypot(monster.x-px,monster.y-py);monster.alarm=Math.max(monster.alarm-dt,0);monster.stunned=Math.max(monster.stunned-dt,0);
if(monster.stunned<=0){let sight=md<8.5&&(ray(Math.atan2(monster.y-py,monster.x-px))>md-.2);if(sight){monster.alarm=2;monster.angle=Math.atan2(py-monster.y,px-monster.x)}else{monster.angle+=Math.sin(activeTime*.7)*dt*.35}let ms= sight?1.05:.42,nx=monster.x+Math.cos(monster.angle)*ms*dt,ny=monster.y+Math.sin(monster.angle)*ms*dt;if(!wall(nx,monster.y))monster.x=nx;if(!wall(monster.x,ny))monster.y=ny}
if(md<.55)die('The thing in the hall found you.');
if(Math.hypot(px-14.5,py-13.5)<.55&&keysFound>=3)win();if(shake>0)shake-=dt}
function interact(){let best=null,bd=.85;for(let k of keyItems){if(k.g)continue;let d=Math.hypot(k.x-px,k.y-py);if(d<bd){bd=d;best=k}}if(best){best.g=true;keysFound++;msg('Keycard recovered — '+keysFound+'/3');shake=.25}let dx=14.5-px,dy=13.5-py;if(keysFound===3&&dx*dx+dy*dy<1.8)win()}
function msg(t){let el=document.getElementById('message');el.textContent=t;el.classList.add('show');clearTimeout(msg.t);msg.t=setTimeout(()=>el.classList.remove('show'),1800)}
function draw(){if(!running)return;const cw=canvas.width,ch=canvas.height;ctx.fillStyle='#090c0c';ctx.fillRect(0,0,cw,ch/2);ctx.fillStyle='#101313';ctx.fillRect(0,ch/2,cw,ch/2);
const fov=Math.PI/3,cols=cw<700?cw:cw;zbuf=new Array(cols);for(let i=0;i<cols;i++){let ang=pa-fov/2+(i/cols)*fov,dist=ray(ang)*Math.cos(ang-pa);zbuf[i]=dist;let h=Math.min(ch*1.5,ch/(dist+.001));let sx=(i+shake*(Math.random()-5)*2)|0;let shade=Math.max(22,150-dist*14);ctx.fillStyle=`rgb(${shade*.48},${shade*.55},${shade*.52})`;ctx.fillRect(sx,ch/2-h/2,2,h);ctx.fillStyle=`rgba(0,0,0,${Math.min(.48,dist*.035)})`;ctx.fillRect(sx,ch/2-h/2,2,h)}
function sprite(x,y,type){let dx=x-px,dy=y-py,dist=Math.hypot(dx,dy),ang=Math.atan2(dy,dx)-pa;while(ang>Math.PI)ang-=Math.PI*2;while(ang<-Math.PI)ang+=Math.PI*2;if(Math.abs(ang)>Math.PI/3||dist>22)return;let col=(ang/(Math.PI/3)*cols/2+cols/2)|0;if(zbuf[col]!==undefined&&dist>zbuf[col]+.08)return;let size=Math.min(ch*.8,ch/(dist*1.2));let sx=col-size/2,sy=ch/2-size/2;if(type==='key'){ctx.fillStyle='#d9c56f';ctx.fillRect(sx+size*.32,sy+size*.38,size*.36,size*.17);ctx.beginPath();ctx.arc(sx+size*.65,sy+size*.465,size*.12,0,Math.PI*2);ctx.fill();ctx.fillStyle='#5b5129';ctx.fillRect(sx+size*.43,sy+size*.42,size*.2,size*.07)}else{let red=monster.alarm>0;ctx.fillStyle=red?'#5f1717':'#171a19';ctx.beginPath();ctx.ellipse(col,sy+size*.58,size*.21,size*.42,0,0,7);ctx.fill();ctx.fillStyle='#b9aaa0';ctx.beginPath();ctx.ellipse(col,sy+size*.18,size*.13,size*.16,0,0,7);ctx.fill();ctx.fillStyle='#090909';ctx.fillRect(col-size*.08,sy+size*.14,size*.05,size*.03);ctx.fillRect(col+size*.03,sy+size*.14,size*.05,size*.03)}}
for(let k of keyItems)if(!k.g)sprite(k.x,k.y,'key');sprite(monster.x,monster.y,'monster');
// exit glow
let ex=14.5-px,ey=13.5-py,ea=Math.atan2(ey,ex)-pa;if(Math.cos(ea)>-1&&Math.abs(ea)<Math.PI/3){let col=(ea/(Math.PI/3)*cols/2+cols/2)|0,dist=Math.hypot(ex,ey),h=Math.min(ch*.65,ch/dist);ctx.fillStyle=keysFound===3?'#70bfa3':'#9a9d95';ctx.fillRect(col-h*.12,ch/2-h*.55,h*.24,h*.55)}
if(flash&&battery>0){let g=ctx.createRadialGradient(cw/2,ch/2,ch*.08,cw/2,ch/2,ch*.58);g.addColorStop(.15,'rgba(220,230,200,.22)');g.addColorStop(.65,'rgba(220,230,200,.06)');g.addColorStop(1,'rgba(220,230,200,0)');ctx.fillStyle=g;ctx.fillRect(0,0,cw,ch)}else{ctx.fillStyle='rgba(0,0,0,.58)';ctx.fillRect(0,0,cw,ch)}drawMap();
let nearKey=keyItems.some(k=>!k.g&&Math.hypot(k.x-px,k.y-py)<.8);let prompt=document.getElementById('prompt');let distExit=Math.hypot(14.5-px,13.5-py);prompt.style.display=(nearKey||distExit<.9)?'block':'none';prompt.textContent=nearKey?'[E] Collect keycard':keysFound===3?'[E] Exit the school':'Exit locked — '+keysFound+'/3 keycards';document.getElementById('battery').textContent='Flashlight '+Math.ceil(battery)+'%';document.getElementById('keycard').textContent='Keycard '+keysFound+'/3'}
function drawMap(){const s=10;mctx.fillStyle='#080b0b';mctx.fillRect(0,0,150,150);for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(Wmap[y][x]==='1'){mctx.fillStyle='#33423d';mctx.fillRect(x*s,y*s,s,s)}for(let k of keyItems)if(!k.g){mctx.fillStyle='#dfc65f';mctx.fillRect(k.x*s-2,k.y*s-2,4,4)}mctx.fillStyle='#b94d49';mctx.fillRect(monster.x*s-3,monster.y*s-3,6,6);mctx.fillStyle='#76cbbd';mctx.beginPath();mctx.arc(px*s,py*s,3,0,7);mctx.fill();mctx.strokeStyle='#76cbbd';mctx.beginPath();mctx.moveTo(px*s,py*s);mctx.lineTo(px*s+Math.cos(pa)*10,py*s+Math.sin(pa)*10);mctx.stroke()}
function loop(t){let dt=Math.min(.035,(t-last)/1000||0);last=t;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
addEventListener('keydown',e=>{keys[e.code]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.prevent.preventDefault();if(e.code==='KeyF')flash=!flash;if(e.code==='KeyE')interact()});addEventListener('keyup',e=>keys[e.code]=false);
canvas.addEventListener('mousemove',e=>{if(running&&document.pointerLockElement===canvas)pa+=e.movementX*.0025});canvas.addEventListener('click',()=>{if(running&&canvas.requestPointerLock)canvas.requestPointerLock()});
// touch controls
let touchMove=null,touchLook=null;canvas.addEventListener('touchstart',e=>{let t=e.changedTouches[0],r=t.clientX<innerWidth*.45;if(r)touchMove={x:t.clientX,y:t.clientY};else touchLook={x:t.clientX,y:t.clientY}});canvas.addEventListener('touchmove',e=>{for(let t of e.changedTouches){if(touchMove&&t.clientX<innerWidth*.45){let dx=t.clientX-touchMove.x,dy=t.clientY-touchMove.y;if(Math.abs(dy)>10)move(Math.cos(pa)*-dy*.012,Math.sin(pa)*-dy*.012);if(Math.abs(dx)>10)pa+=dx*.012}else if(touchLook){let dx=t.clientX-touchLook.x;pa+=dx*.012;touchLook.x=t.clientX}}});
canvas.addEventListener('touchend',e=>{touchMove=null;touchLook=null});
function start(){document.getElementById('start').classList.add('hidden');document.getElementById('end').classList.add('hidden');running=true;canvas.requestPointerLock&&canvas.requestPointerLock()}document.getElementById('play').onclick=start;document.getElementById('again').onclick=()=>location.reload();
function die(t){if(won)return;running=false;document.getElementById('endtag').textContent='CAUGHT';document.getElementById('endtitle').textContent='You Died';document.getElementById('endtext').textContent=t+' Try a different route and keep the flashlight charged.';document.exitPointerLock&&document.exitPointerLock();document.getElementById('end').classList.remove('hidden')}
function win(){if(won)return;won=true;running=false;document.exitPointerLock&&document.exitPointerLock();document.getElementById('endtag').textContent='ESCAPE COMPLETE';document.getElementById('endtitle').textContent='You Escaped';document.getElementById('endtext').textContent='Room 4B is behind you. You found all three keycards and reached the east exit.';document.getElementById('end').classList.remove('hidden')}
})();
