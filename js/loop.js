/* ============================================================
   Main loop: player movement + physics, camera, drawing
   - update(dt)  player, pushing, jumping, camera
   - draw()  render a frame
   - tick(t)  requestAnimationFrame loop
   ============================================================ */
function update(dt){
  if(brk>=0)stepDebris(dt);
  stepParts(dt);jumpReq=Math.max(0,jumpReq-dt);
  zoom+=(zt-zoom)*(1-Math.exp(-dt*10));
  const f=1-Math.exp(-dt*4);
  const fl=pu&&(pu.landed||pu.fol),cf=LVL?1:.6;if(!homing){cam.x+=((fl?pu.x*cf:0)-cam.x)*f;cam.z+=((fl?pu.z*cf:0)-cam.z)*f;cam.y+=((fl?(()=>{const g=ground(pu.x,pu.z,pu.y+.3);return pu.jmp?Math.max(g,pu.cg):g})():0)-cam.y)*f}   /* hold still while the pieces fly */
  if(!pu)return;
  const kd=n=>n.some(k=>keys.has(k));
  let ix=kd(['d','arrowright'])-kd(['a','arrowleft']),iy=kd(['w','arrowup'])-kd(['s','arrowdown']),tx=0,tz=0;
  if(mode=='world'&&pu.landed&&(ix||iy)){const l=Math.hypot(ix,iy),q=Math.PI/4;ix/=l;iy/=l;
    tx=(ix*Math.cos(q)-iy*Math.sin(q))*(pu.jh?2.9:2.6);tz=(-ix*Math.sin(q)-iy*Math.cos(q))*(pu.jh?2.9:2.6)}
  const r=1-Math.exp(-dt*(tx||tz?16:9));   /* quick start, short glide when keys are released */
  pu.vx+=(tx-pu.vx)*r;pu.vz+=(tz-pu.vz)*r;
  pu.x+=pu.vx*dt;pu.z+=pu.vz*dt;
  /* push the player out of anything too tall to step onto, so it can never get wedged in a corner */
  let pushed=false,wInto=0,mvd=0;
  for(let it=0;it<3;it++)for(const b of SC){
    if((b.y0||0)+b.h<=pu.y+.3||(b.y0||0)>pu.y+.8)continue;
    const cx=Math.max(b.x0,Math.min(pu.x,b.x1)),cz=Math.max(b.z0,Math.min(pu.z,b.z1)),dx=pu.x-cx,dz=pu.z-cz,d=Math.hypot(dx,dz);
    if(d>=.17)continue;
    let nx,nz;
    if(d>1e-6){nx=dx/d;nz=dz/d;
      /* pushable crates slide along their one axis, slower than the player walks */
      let mv=0;if(b.crate){const ax=Math.abs(nx)>=Math.abs(nz)?0:1,nn=ax?nz:nx;
        if(Math.abs(nn)>.75&&(b.axis=='xz'||b.axis==(ax?'z':'x')))mv=pushCrate(b,-Math.sign(nn),Math.min(.17-d,1.0*dt),ax,[1.0*dt,.7*dt,.45*dt].map(v=>Math.min(.17-d,v)))}
      if(mv>0){pushed=true;mvd=Math.max(mvd,mv)}else wInto=Math.max(wInto,-(tx*nx+tz*nz)/2.6);
      pu.x+=nx*(.17-d-mv);pu.z+=nz*(.17-d-mv)}
    else{const m=[pu.x-b.x0,b.x1-pu.x,pu.z-b.z0,b.z1-pu.z],i=m.indexOf(Math.min(...m));
      nx=i==0?-1:i==1?1:0;nz=i==2?-1:i==3?1:0;
      if(i==0)pu.x=b.x0;else if(i==1)pu.x=b.x1;else if(i==2)pu.z=b.z0;else pu.z=b.z1;
      pu.x+=nx*.17;pu.z+=nz*.17;wInto=Math.max(wInto,.5)}
    const vn=pu.vx*nx+pu.vz*nz;if(vn<0){const tv=b.crate&&mvd>0?-mvd/dt:0;pu.vx+=(tv-vn)*nx;pu.vz+=(tv-vn)*nz}
  }
  const sp=Math.hypot(pu.vx,pu.vz);pu.sp=sp;
  /* leaning on things: pushing a crate keeps a slowed walk cycle and a small squish; pressing a wall is a very slow cycle and a bigger squish */
  const wallNow=!pushed&&wInto>.5&&sp<1;
  pu.pk+=((pushed?1:0)-pu.pk)*Math.min(1,dt*10);pu.wk+=((wallNow?1:0)-pu.wk)*Math.min(1,dt*10);
  pu.asp=sp*(1-cl(pu.pk+pu.wk))+1.5*pu.pk+.5*pu.wk;
  pu.sqz+=((pu.pk*.08+pu.wk*.2)-pu.sqz)*Math.min(1,dt*14);
  /* body turns toward where the keys point (even when blocked); the head follows more slowly, so it trails behind the turn */
  const has=!!(tx||tz),T=has?Math.atan2(tx,tz):Math.atan2(pu.vx,pu.vz);
  if(has||sp>.15)pu.a+=wr(T-pu.a)*Math.min(1,dt*14);
  pu.ha+=wr((has||sp>.15?T:pu.a)-pu.ha)*Math.min(1,dt*10);
  const dr=cl(wr(pu.ha-pu.a),-.9,.9);
  let ml=mouse&&performance.now()-mouse.t<1800,ly=0,lpi=0;
  if(ml){mp.set(mouse.x,mouse.y);rc.setFromCamera(mp,ca);PL.constant=-(pu.y+.6);ml=false;
    if(rc.ray.intersectPlane(PL,_h)){const dist=Math.hypot(_h.x-pu.x,_h.z-pu.z),ang=wr(Math.atan2(_h.x-pu.x,_h.z-pu.z)-pu.a);
      /* ignore the cursor when it's far away, right on top of the player, or behind it (more than ~100° off) */
      if(dist>.35&&dist<3.5&&Math.abs(ang)<1.75){ml=true;ly=cl(ang,-1.1,1.1);
        _p.set(pu.x,pu.y+.6,pu.z).project(ca);lpi=cl((mouse.y-_p.y)*.45,-.25,.35)}}}
  pu.lw+=((ml?1:0)-pu.lw)*Math.min(1,dt*6);
  pu.ly+=(ly-pu.ly)*Math.min(1,dt*10);pu.lpi+=(lpi-pu.lpi)*Math.min(1,dt*10);
  pu.rel=dr*(1-pu.lw)+pu.ly*pu.lw;pu.pit=pu.lpi*pu.lw;
  const g=ground(pu.x,pu.z,pu.y+.3);
  /* coyote time: for a moment after running off an edge you can still jump */
  if(pu.y<=g+1e-3&&pu.vy<=0)pu.gt=.12;else pu.gt=Math.max(0,(pu.gt||0)-dt);
  if(!jumpHeld)pu.jh=0;
  if(mode=='world'&&pu.landed&&jumpReq>0&&pu.gt>0&&pu.vy<=0){pu.vy=4.5;jumpReq=0;pu.gt=0;pu.jmp=1;pu.cg=g;pu.jh=jumpHeld?1:0;pu.sv+=2;puff(pu.x,pu.y,pu.z,4,.8)}
  if(g>pu.y){pu.y=Math.min(g,pu.y+Math.max(8,pu.vy)*dt);pu.vy=Math.max(0,pu.vy-24*dt);pu.top=pu.y}
  else{pu.vy-=((pu.jh&&pu.vy>0)?17:24)*dt;pu.y+=pu.vy*dt;pu.top=Math.max(pu.top,pu.y);
    if(pu.y<=g){const v=-pu.vy,drop=pu.top-g;pu.y=g;pu.vy=0;pu.top=g;pu.jh=0;pu.jmp=0;
      /* only real falls squash hard and kick up dust; stairs and small steps stay quiet */
      if(drop>.2)pu.sv-=Math.min(3.2,v*.28)*(drop>.33?1:.45);
      if(drop>.33)puff(pu.x,g,pu.z,v>10?16:9,.7+Math.min(v,12)*.09);
      pu.landed=true}}
  lvUpdate(dt);
  /* squash & stretch: a lightly bouncy spring on the whole model, pivoting at the feet */
  const air=pu.y>g+.02,tg=air?Math.min(.09,Math.abs(pu.vy)*.012):0;
  pu.sv+=(-260*(pu.sx-tg)-16*pu.sv)*dt;pu.sx=cl(pu.sx+pu.sv*dt,-.22,.22);
  pose(dt);
}
function draw(){
  const E=ease(A),f=Math.PI/2+(Math.atan(Math.SQRT1_2)-Math.PI/2)*E,t=Math.PI/4*E,
    Kz=K*(1+.2*E)*zoom,U=[-Math.sin(f)*Math.sin(t),Math.cos(f),-Math.sin(f)*Math.cos(t)],
    Cv=[Math.sin(t)*Math.cos(f),Math.sin(f),Math.cos(t)*Math.cos(f)],off=.3*E*K/Kz,
    tx=cam.x+U[0]*off,ty=cam.y+U[1]*off,tz=cam.z+U[2]*off;
  ca.up.set(...U);ca.position.set(tx+Cv[0]*30,ty+Cv[1]*30,tz+Cv[2]*30);ca.lookAt(tx,ty,tz);
  ca.left=-W/2/Kz;ca.right=W/2/Kz;ca.top=Hh/2/Kz;ca.bottom=-Hh/2/Kz;ca.updateProjectionMatrix();
  ext=HUB.map((b,i)=>i<4?eo(cl((A-.2-.1*i)/.4)):eo(cl((A-.55-.07*(i-4))/.3)));
  HUB.forEach((b,i)=>{meshes[i].visible=i<4||ext[i]>.01;meshes[i].scale.set(b.x1-b.x0,Math.max(.004,b.h*ext[i]),b.z1-b.z0)});
  sign.visible=debug&&ext[0]>.95;sign.position.y=SC[0].h*ext[0]+.004;
  /* the shadow frustum grows with the view, so shadows reach the screen edges at any zoom */
  {const e=cl(Math.hypot(W,Hh)/2/Kz*1.15+3,8,45);if(Math.abs(e-shE)>.4){shE=e;const c=sun.shadow.camera;Object.assign(c,{left:-e,right:e,top:e,bottom:-e,far:e*6+60});c.updateProjectionMatrix()}}
  sun.position.set(cam.x+LV.x*(shE*2+10),LV.y*(shE*2+10),cam.z+LV.z*(shE*2+10));sun.target.position.set(cam.x,0,cam.z);floor.position.set(cam.x,0,cam.z);
  if(pu){pg.position.set(pu.x,pu.y,pu.z);pg.rotation.y=pu.a;const q=1+pu.sx,z=pu.sqz;pg.scale.set(1/Math.sqrt(q)*(1+.5*z),q,1/Math.sqrt(q)*(1-z));pg.position.x+=Math.sin(pu.a)*z*.06;pg.position.z+=Math.cos(pu.a)*z*.06}
  lvDraw();sc.updateMatrixWorld(true);xrayUpdate(FDT);cpPrompt();holoPrompt();
  if(LVL&&(gf=(gf+1)%30)==0&&(LVL.gm||LVL.em.length)){(LVL.gm||[]).forEach(m=>m.color.setHex(lvcol('terrain')));LVL.em.forEach(m=>m.color.copy(lvEdge()))};
  ren.render(sc,ca);
}
const rc=new THREE.Raycaster(),mp=new THREE.Vector2();
cv.addEventListener('pointerdown',e=>{if(mode!='world')return;
  mp.set(e.clientX/W*2-1,-(e.clientY/Hh)*2+1);rc.setFromCamera(mp,ca);if(sign.visible&&rc.intersectObject(sign).length)leave()});
function tick(t){
  if(!run)return;
  const dt=Math.min(.05,(t-(tm||t))/1000);tm=t;
  if(dir){
    A=cl(A+dir*dt/(dir>0?2.2:1.3));
    if(A==1&&dir>0){dir=0;pu=mkPlayer(spawnXZ()[0],spawnXZ()[1]);pg.visible=true;mode='world';world.classList.add('ready')}
    else if(A==0&&dir<0){finish();return}
  }
  FDT=dt;update(dt);draw();requestAnimationFrame(tick);
}
