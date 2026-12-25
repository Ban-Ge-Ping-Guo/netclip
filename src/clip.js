'use strict';
const NetClip=(()=>{
  const eps=1e-7;
  function validate(b,width,height){
    if(!b||![b.x,b.y,b.w,b.h].every(Number.isFinite)||b.w<12||b.h<12||b.x<0||b.y<0||b.x+b.w>width+eps||b.y+b.h>height+eps)throw Error('裁图范围无效，宽高至少 12 像素');
    // Only the rectangle belongs in a crop report, even if the sidecar has metadata.
    return {x:b.x,y:b.y,w:b.w,h:b.h};
  }
  function imagePoint(x,y,rect,borderX,borderY,width,height){
    // The CSS border is part of getBoundingClientRect(), not of the image.
    const clip=v=>Math.min(1,Math.max(0,v));
    return [
      Math.round(width*clip((x-rect.left-borderX)/(rect.width-2*borderX))),
      Math.round(height*clip((y-rect.top-borderY)/(rect.height-2*borderY)))
    ];
  }
  // Clip each segment parametrically. A line tangent to a corner is not a crossing.
  function segment(a,b,r){
    const dx=b[0]-a[0],dy=b[1]-a[1];
    const boundaries=[[-dx,a[0]-r.x,'L'],[dx,r.x+r.w-a[0],'R'],[-dy,a[1]-r.y,'T'],[dy,r.y+r.h-a[1],'B']];
    let enter=0,exit=1,start,end;
    for(const [p,q,side] of boundaries){
      if(Math.abs(p)<eps){if(q<=eps)return [];continue}
      const t=q/p;
      if(p<0&&t>enter){enter=t;start=side}
      if(p>0&&t<exit){exit=t;end=side}
    }
    if(enter+eps>=exit)return [];
    const point=(t,side)=>({x:a[0]+t*dx,y:a[1]+t*dy,side});
    const out=[];
    if(enter>eps)out.push(point(enter,start));
    if(exit<1-eps)out.push(point(exit,end));
    return out;
  }
  function locate([x,y],r){
    if(x<r.x-eps||x>r.x+r.w+eps||y<r.y-eps||y>r.y+r.h+eps)return 'outside';
    if(Math.abs(x-r.x)<eps)return 'L';
    if(Math.abs(x-r.x-r.w)<eps)return 'R';
    if(Math.abs(y-r.y)<eps)return 'T';
    if(Math.abs(y-r.y-r.h)<eps)return 'B';
    return 'inside';
  }
  function crossings(points,box){
    points=points.filter((p,i)=>i===0||p[0]!==points[i-1][0]||p[1]!==points[i-1][1]);
    const result=[];
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],side=locate(a,box);
      if(i>1&&side!=='inside'&&side!=='outside'){
        const near=p=>locate(p.map((v,j)=>a[j]+.0001*(v-a[j])),box);
        const sides=[near(points[i-2]),near(b)];
        if(sides.includes('outside')&&sides.includes('inside'))result.push({x:a[0],y:a[1],side});
      }
      result.push(...segment(a,b,box));
    }
    return result;
  }
  function analyze(sheet,box){
    const {width,height,wires}=sheet;
    if(![width,height].every(x=>Number.isInteger(x)&&x>=12&&x<=16000)||!Array.isArray(wires)||wires.length>1000)throw Error('画布或线路数量无效');
    validate(box,width,height);
    const hits=[],identities=new Map();
    for(const w of wires){
      if(!w||typeof w.name!=='string'||!w.name.trim()||w.name.length>90||typeof w.id!=='string'||w.id.length>140||
        !Array.isArray(w.points)||w.points.length<2||w.points.length>10000||
        w.points.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)||p[0]<0||p[1]<0||p[0]>width||p[1]>height))throw Error('请检查线路名、ID 和坐标');
      if(!Array.isArray(w.ports)||w.ports.length>500||w.ports.some(p=>typeof p!=='string'||!p||p.length>60))throw Error('端点必须为字符串数组');
      const [x0,y0]=w.points[0];
      if(!w.points.some(([x,y])=>x!==x0||y!==y0))throw Error('请沿导线选择至少两个不同的点');
      if(w.id){
        // Mixing revisions must not turn two different nets into one edge entry.
        const signature=JSON.stringify([w.name,[...new Set(w.ports)].sort()]);
        if(identities.has(w.id)&&identities.get(w.id)!==signature)
          throw Error('同一网络 ID 的名称或端点不一致，请核对网表版本 · '+w.id);
        identities.set(w.id,signature);
      }
      for(const point of crossings(w.points,box)){
        if(hits.some(h=>h.id===w.id&&h.id&&Math.hypot(point.x-h.x,point.y-h.y)<eps))continue;
        hits.push({...point,name:w.name,id:w.id,ports:w.id?w.ports:[]});
        if(hits.length>64)throw Error('交点超过 64 个，请缩小选区');
      }
    }
    return hits;
  }
  return {analyze,crossings,validate,imagePoint};
})();
if(typeof module!=='undefined')module.exports=NetClip;