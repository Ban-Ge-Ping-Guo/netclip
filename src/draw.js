'use strict';
const Sketch=(()=>{
  function path(c,points,color,width=3,close=false){
    c.beginPath();for(const p of points)c.lineTo(...p);if(close)c.closePath();
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function base(c,sheet,photo,demo){
    c.fillStyle='#fffef9';c.fillRect(0,0,sheet.width,sheet.height);
    if(photo)c.drawImage(photo,0,0,sheet.width,sheet.height);
    if(demo){
      c.fillStyle='#e3e7dd';
      for(let x=10;x<1000;x+=20)for(let y=10;y<620;y+=20)c.fillRect(x,y,2,2);
      path(c,[[410,210],[410,410],[590,310]],'#812f28',4,true);
      c.font='24px monospace';c.fillStyle='#812f28';c.fillText('U1A',440,318);
      c.fillText('−',420,267);c.fillText('+',420,370);c.fillText('SENSE',858,455);
      c.fillText('VREF',100,349);c.fillText('VIN',100,248);c.fillText('TP5',904,299);
    }
    for(const w of sheet.wires)path(c,w.points,photo?'#07988c9c':'#077569',photo?Math.max(2,sheet.width/390):3);
  }
  function draw(canvas,sheet,box,hits,photo,demo,edit=false,vertices=[]){
    const scale=edit?Math.min(1600/sheet.width,1050/sheet.height):Math.min(1550/box.w,1040/box.h);
    const width=edit?sheet.width*scale:Math.max(1100,box.w*scale+64);
    const height=edit?sheet.height*scale:box.h*scale+100+Math.max(hits.length,1)*42;
    canvas.width=Math.round(width);canvas.height=Math.round(height);
    const c=canvas.getContext('2d');
    c.fillStyle='#fffef9';c.fillRect(0,0,width,height);
    const tx=edit?0:(width-box.w*scale)/2,ty=edit?0:32;
    c.save();c.translate(tx,ty);
    if(!edit){c.beginPath();c.rect(0,0,box.w*scale,box.h*scale);c.clip()}
    c.scale(scale,scale);if(!edit)c.translate(-box.x,-box.y);
    base(c,sheet,photo,demo);
    if(edit){
      c.beginPath();c.rect(0,0,sheet.width,sheet.height);c.rect(box.x,box.y,box.w,box.h);
      c.fillStyle='#182f44a3';c.fill('evenodd');
      c.strokeStyle='#cd572e';c.lineWidth=3/scale;c.strokeRect(box.x,box.y,box.w,box.h);
      path(c,vertices,'#ea672c',4/scale);
      for(const [x,y] of vertices){c.fillStyle='#e25a25';c.beginPath();c.arc(x,y,7/scale,0,7);c.fill()}
    }
    c.restore();
    const trail=[];
    for(const [i,p] of hits.entries()){
      let x=tx+(p.x-(edit?0:box.x))*scale,y=ty+(p.y-(edit?0:box.y))*scale;
      const ox=x,oy=y;
      const along=['L','R'].includes(p.side)?'y':'x';
      let tries=0;
      while(trail.some(([a,b])=>Math.hypot(x-a,y-b)<40)&&tries++<50){
        const shift=Math.ceil(tries/2)*43*(tries%2?1:-1);
        if(along==='y')y=Math.max(20,Math.min((edit?height:box.h*scale+60)-20,oy+shift));
        else x=Math.max(20,Math.min(width-20,ox+shift));
      }
      trail.push([x,y]);path(c,[[ox,oy],[x,y]],'#bd5724',2);
      c.fillStyle='#b54018';c.beginPath();c.arc(x,y,19,0,Math.PI*2);c.fill();
      c.fillStyle='white';c.textAlign='center';c.font='bold 22px monospace';c.fillText(i+1,x,y+7);
      if(!edit){
        c.fillStyle='#113e40';c.font='24px monospace';c.textAlign='left';
        c.fillText((i+1)+' · '+p.name+'    '+(p.ports.length?p.ports[0]+(p.ports.length>1?'  +'+(p.ports.length-1):''):'endpoint unconfirmed')+'   '+p.id,28,box.h*scale+114+i*42,width-56);
      }
    }
    if(!edit&&!hits.length){c.fillStyle='#314541';c.font='24px monospace';c.fillText('No mapped edge crossings',28,box.h*scale+114)}
  }
  return {draw};
})();