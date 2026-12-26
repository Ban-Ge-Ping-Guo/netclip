const sample={"width":1000,"height":620,"wires":[{"id":"/analog:12","name":"VREF","points":[[15,360],[410,360]],"ports":["U3.2","C7.1"]},{"id":"/analog:22","name":"VIN","points":[[15,260],[410,260]],"ports":["R3.1"]},{"id":"/analog:25","name":"VOUT","points":[[590,310],[970,310]],"ports":["TP5.1","U2.3"]},{"id":"/analog:33","name":"+5VA","points":[[495,254],[495,16]],"ports":["L2.1"]},{"id":"","name":"SENSE","points":[[565,540],[565,470],[970,470]],"ports":[]}]}

const fresh=()=>({sheet:structuredClone(sample),box:{x:295,y:149,w:395,h:337},vertices:[]})
let s=fresh(),mode='crop',photo=null,source='analog',nets=[],selected=0,hits=[],wireName='',bound='',zoom=1,pan=[0,0],scale,ox,oy
const blue='#153d73',hot='#d94913',accent='#1f62cc',label=i=>String(i+1).padStart(2,'0')
const direction={L:'左',T:'上',R:'右',B:'下'}
function draw(){
 const {sheet:d,box:b}=s,{width:w,height:h}=d
 scale=Math.min(1000/w,625/h)*zoom;ox=(1130-w*scale)/2+pan[0];oy=(740-h*scale)/2+pan[1]
 const k=1/scale,a=b.x,c=b.y,r=a+b.w,t=c+b.h
 let image=photo?`<image href="${photo.src}" width="${w}" height="${h}"/>`:
 rect(0,0,w,h,'#fdfdff')+rect(0,0,w,h,'url(#dots)')+
 area([[410,210],[410,410],[590,310]],'#fafdff',blue,4)+text(480,319,'U1A',blue,30,'middle','font-weight="bold"')+
 text(442,269,'−',blue,30)+text(442,369,'+',blue,30)+text(222,347,'VREF',blue,19)+text(269,243,'VIN',blue,19)+text(796,289,'VOUT',blue,19)+text(942,290,'TP5',blue,16)+text(538,103,'+5VA',blue,19)+text(800,450,'SENSE',blue,19)+line('M475 16H515',blue,3)+
 [[15,260],[15,360],[970,310],[970,470],[565,540]].map(p=>pt(...p,6,'white','stroke="#12376a" stroke-width="3"')).join('')
 const hop=10**Math.ceil(Math.log10(90/scale))
 const tick=(l,axis)=>rep(Math.floor(l/hop*5)+1,i=>{
  const p=i*hop/5,major=i%5===0
  return (axis?line(`M${-6*k} ${p}h${(major?-12:-5)*k}`,blue,k):line(`M${p} ${-6*k}v${(major?-12:-5)*k}`,blue,k))+
   (major?text(axis?-25*k:p,axis?p+5*k:-25*k,round(p),'#536981',14*k,axis?'end':'middle'):'')
 })
 let m=image+tick(w,false)+tick(h,true)
 const sel=hits[selected]
 for(const wire of d.wires){
  const active=sel&&(wire.id?wire.id===sel.id:!sel.id&&wire.name===sel.name&&NetClip.crossings(wire.points,b).some(v=>Math.hypot(v.x-sel.x,v.y-sel.y)<.01))
  m+=curve(wire.points,active?hot:blue,(active?5:3)*k,photo?'opacity=".75"':'')
 }
 m+=`<path d="M0 0H${w}V${h}H0Z M${a} ${c}H${r}V${t}H${a}Z" fill-rule="evenodd" fill="#5c80b132"/>`
 m+=rect(a,c,b.w,b.h,'#ffffff03',0,`stroke="${accent}" stroke-width="${2*k}" data-box="move"`)
 const side=[['nw',a,c],['n',a+b.w/2,c],['ne',r,c],['e',r,c+b.h/2],['se',r,t],['s',a+b.w/2,t],['sw',a,t],['w',a,c+b.h/2]]
 for(const [id,x,y] of side){
  m+=rect(x-7*k,y-7*k,k*14,k*14,'white',1.5*k,`stroke="${accent}" stroke-width="${2*k}" data-box="${id}" style="cursor:${id}-resize"`)
 }
 const badges=side.map(([,x,y])=>[x,y])
 hits.forEach((v,i)=>{
  let x=v.x,y=v.y
  for(let j=0;j<50&&badges.some(p=>Math.hypot(x-p[0],y-p[1])<37*k);j++){
   const sign=('LR'.includes(v.side)?v.y>=c+b.h/2:v.x>=a+b.w/2)?-1:1
   const shift=(j%2?-sign:sign)*Math.ceil((j+1)/2)*39*k
   if('LR'.includes(v.side))y=v.y+shift;else x=v.x+shift
  }
  badges.push([x,y])
  m+=`<g data-hit="${i}">`+curve([[v.x,v.y],[x,y]],hot,1.5*k)+pt(x,y,17.5*k,i===selected?hot:blue,`stroke="white" stroke-width="${2*k}"`)+text(x,y+5*k,label(i),'white',14*k,'middle','font-weight="bold"')+'</g>'
 })
 m+=groupAt(`translate(${a} ${c-7*k}) scale(${k})`,rect(0,-31,145,31,accent,3)+text(72,-10,`${round(b.w)} × ${round(b.h)} px`,'white',15),'pointer-events="none"')
 if(s.vertices.length)m+=curve(s.vertices,hot,4*k)+s.vertices.map((p,i)=>pt(...p,k*8,hot,`stroke="white" stroke-width="${k*2}" data-point="${i}" style="cursor:move"`)).join('')
 $('#art').innerHTML=defs+groupAt(`translate(${ox} ${oy}) scale(${scale})`,m)
 $('#art').style.cursor=mode==='pan'?'move':'crosshair'
}
function render(){
 hits=NetClip.analyze(s.sheet,s.box);selected=clamp(selected,0,Math.max(0,hits.length-1));draw()
 $('#tools').innerHTML='<div class="group">'+button('调裁框','crop',mode==='crop')+button('沿线标注','mark',mode==='mark')+button('平移画布','pan',mode==='pan')+'</div>'+button('管理导线','wires')
 $('#view').innerHTML=button('−','out','','title="缩小图纸"')+button(Math.round(zoom*100)+'%','center','','title="恢复全图"')+button('＋','in','','title="放大图纸"')+button('聚焦选区','fit')
 $('#guide').textContent=mode==='crop'?'拖框内移动，拉八个手柄缩放，框外拖出新框。滚轮缩放图纸。':mode==='pan'?'拖动平移，滚轮以指针为中心缩放。':'沿线逐点点击，点可拖拽修正。至少两点后加入本页。'
 const {sheet:d,box:b}=s
 $('#summary').textContent=source+'　/　'+d.width+' × '+d.height+' px　/　已标 '+d.wires.length+' 条导线'
 $('#side').innerHTML=mode==='mark'?`<section><div class="row apart"><h2>沿线标注</h2><b>${s.vertices.length} 点</b></div>
 <div class="wire"><select id="net" aria-label="选择网络"><option value="">手填名称</option>${nets.map((n,i)=>`<option value="${i+1}" ${bound==i+1?'selected':''}>${esc(n.name+' · '+n.id)}</option>`).join('')}</select><input placeholder="网络名" aria-label="网络名" maxlength="90" id="name" value="${esc(bound?nets[+bound-1].name:wireName)}" ${bound?'disabled':''}></div>
 <div class="row">${button('退一点','back')+button('清空点','clear')+button('加入本页','append','main')}</div><small>可导入 KiCad XML 绑定端点。手填名称的端点待确认。</small></section>`:
 `<section><div class="row apart" id="boxsize"><h2>选区 · px</h2><div class="row">${button('缩框','smaller')+button('放框','larger')+button('全图','all')}</div></div>
 <div class="fields">${num('起点 X','x',b.x)+num('起点 Y','y',b.y)+num('宽','w',b.w)+num('高','h',b.h)}</div></section>`
 $('#count').textContent=hits.length+' 处'
 $('#entries').innerHTML=hits.map((h,i)=>button(`<span class="index">${label(i)}</span><div><strong>${esc(h.name)}</strong><br><small>${direction[h.side]} · ${round(h.x)}, ${round(h.y)}</small></div><small>${esc(h.ports.join('　')||'端点待确认')}</small>`,'hit:'+i,selected===i)).join('')||'<p class="hint">未切到已标导线。试着移动裁框，或沿图纸标出导线。</p>'
}
function change(next){
 try{NetClip.analyze(next.sheet,next.box)}catch(e){note(e.message);return false}
 remember();s=next;render();return true
}
function coords(e){
 const [a,b]=pos(e);return [clamp(Math.round((a-ox)/scale),0,s.sheet.width),clamp(Math.round((b-oy)/scale),0,s.sheet.height)]
}
function down(e){
 const target=e.target.closest('[data-hit],[data-box],[data-point]')?.dataset||{},p=coords(e)
 if(mode==='crop'&&target.hit!=null){selected=+target.hit;render();$('#entries button.on')?.scrollIntoView({block:'nearest'});return}
 if(mode==='mark'&&target.point==null){
  if(s.vertices.length&&s.vertices.at(-1).join()===p.join())return
  remember();s.vertices.push(p);return render()
 }
 const k=mode==='pan'?'pan':mode==='mark'?'point':target.box||'create'
 drag={k,p,start:pos(e),old:structuredClone(s),pan,point:+target.point}
}
function move(e){
 const {k,p,old,start}=drag,[a,b]=pos(e)
 if(k==='pan'){pan=[a-start[0]+drag.pan[0],b-start[1]+drag.pan[1]];draw();return}
 const [x,y]=coords(e),{width:w,height:h}=s.sheet
 if(k==='point'){s.vertices[drag.point]=[x,y];return draw()}
 const dx=x-p[0],dy=y-p[1],o=old.box
 let box
 if(k==='create')box={x:Math.min(x,p[0]),y:Math.min(y,p[1]),w:Math.abs(dx),h:Math.abs(dy)}
 else if(k==='move')box={...o,x:clamp(o.x+dx,0,w-o.w),y:clamp(o.y+dy,0,h-o.h)}
 else{
  let X=o.x,Y=o.y,R=X+o.w,B=Y+o.h
  if(k.includes('w'))X=clamp(X+dx,0,R-12)
  if(k.includes('e'))R=clamp(R+dx,X+12,w)
  if(k.includes('n'))Y=clamp(Y+dy,0,B-12)
  if(k.includes('s'))B=clamp(B+dy,Y+12,h)
  box={x:X,y:Y,w:R-X,h:B-Y}
 }
 if(box.w<12||box.h<12)return
 try{NetClip.analyze(s.sheet,box);s.box=box;render()}catch(err){note(err.message)}
}
function up(){
 if(drag.k!=='pan'&&JSON.stringify(s)!==JSON.stringify(drag.old)){undo.push(drag.old);redo=[]}
}
function zoomBy(f,p=[565,370]){
 const z=clamp(zoom*f,.28,12),factor=z/zoom
 pan=[p[0]-565-(p[0]-565-pan[0])*factor,p[1]-370-(p[1]-370-pan[1])*factor];zoom=z;render()
}
function clean(){
 zoom=1;pan=[0,0];nets=[];bound='';selected=0;undo=[];redo=[];wireName=''
}
function action(k,n){
 const {sheet:d,box:b}=s,copy=structuredClone(s)
 if(k==='reset'){note('');s=fresh();if(photo)URL.revokeObjectURL(photo.src);photo=null;source='analog';mode='crop';clean()}
 if(['crop','mark','pan'].includes(k))mode=k
 if(k==='in'||k==='out')return zoomBy(k==='in'?1.25:.8)
 if(k==='fit'){
  zoom=clamp(Math.min(846/b.w,516/b.h)/Math.min(1000/d.width,625/d.height),.28,12)
  const f=Math.min(1000/d.width,625/d.height)*zoom
  pan=[(d.width/2-b.x-b.w/2)*f,(d.height/2-b.y-b.h/2)*f]
 }
 if(k==='center'){zoom=1;pan=[0,0]}
 if(k==='hit')selected=+n
 if(k==='file')return $('#'+n).click()
 if(k==='save')return save('sheet.json',{...d,box:b})
 if(k==='edges')return save('edges.json',{version:1,box:b,hits})
 if(k==='preview'||k==='png'){
   const canvas=document.createElement('canvas')
   Sketch.draw(canvas,d,b,hits,photo,!photo)
   if(k==='png')return canvas.toBlob(blob=>save('crop.png',blob))
   dial('<h2>裁片预览</h2><div id="previewBox"></div><div class="row">'+button('导出 PNG','png','main')+'</div>')
   canvas.id='preview';$('#previewBox').append(canvas);return
 }
 if(k==='all'||k==='smaller'||k==='larger'){
  const factor=k==='smaller'?.8:1.25,w=clamp(Math.round(b.w*factor),12,d.width),h=clamp(Math.round(b.h*factor),12,d.height)
  copy.box=k==='all'?{x:0,y:0,w:d.width,h:d.height}:{x:clamp(Math.round(b.x+(b.w-w)*.5),0,d.width-w),y:clamp(Math.round(b.y+(b.h-h)*.5),0,d.height-h),w,h};return change(copy)
 }
 if(k==='back'||k==='clear'){remember();if(k==='back')s.vertices.pop();else s.vertices=[]}
 if(k==='append'){
  const item=bound?nets[+bound-1]:{name:wireName.trim(),id:'',ports:[]}
  if(!item.name)return note('请填写网络名或选择一个网表条目。')
  if(s.vertices.length<2)return note('请沿导线点选至少两个不同位置。')
  copy.sheet.wires.push({...item,points:s.vertices});copy.vertices=[]
  if(change(copy)){wireName='';mode='crop';note('已加入 '+item.name)}
 }
 if(k==='wires')return dial('<h2>本页导线</h2><table><tr><th>网络</th><th>归属</th><th>顶点</th><th></th></tr>'+d.wires.map((w,i)=>`<tr><td>${esc(w.name)}</td><td>${esc(w.id||'手工标记')}</td><td>${w.points.length}</td><td>${button('移除','delete:'+i)}</td></tr>`).join('')+'</table>')
 if(k==='delete'){copy.sheet.wires.splice(+n,1);$('dialog').close();return change(copy)}
 render()
}
$('#side').onchange=e=>{
 if(e.target.id==='net'){bound=e.target.value;return render()}
 if(!e.target.dataset.edit)return
 const next=structuredClone(s);next.box[e.target.dataset.edit]=e.target.valueAsNumber
 if(!change(next))render()
}
$('#side').oninput=e=>{if(e.target.id==='name')wireName=e.target.value}
$('#art').onwheel=e=>{e.preventDefault();zoomBy(e.deltaY>0?.90:1.11,pos(e))}


document.querySelectorAll('input[type=file]').forEach(el=>el.onchange=async()=>{
 const f=el.files[0];if(!f)return
 try{
  if(f.size>12000000)throw Error('请选择 12 MB 以内的文件。')
  if(el.id==='image'){
   const url=URL.createObjectURL(f),img=new Image()
   try{
    img.src=url;await img.decode()
    const width=img.naturalWidth,height=img.naturalHeight
    if(width<20||height<20||width*height>40000000||Math.max(width,height)>16000)throw Error('图像尺寸不受支持。')
    if(photo)URL.revokeObjectURL(photo.src)
    photo=img;source=f.name;mode='mark'
    s={sheet:{width,height,wires:[]},vertices:[],box:{x:Math.round(width*.15),y:Math.round(height*.15),w:Math.round(width*.7),h:Math.round(height*.7)}}
    clean();render()
   }catch(e){URL.revokeObjectURL(url);throw e}
  }
  if(el.id==='json'){
   const a=JSON.parse(await f.text())
   if(a.width!==s.sheet.width||a.height!==s.sheet.height)throw Error('尺寸不一致，请先打开对应图片。')
   const {width,height,wires}=a
   mode='crop';change({sheet:{width,height,wires},box:NetClip.validate(a.box||s.box,width,height),vertices:[]})
  }
  if(el.id==='xml'){
   const raw=await f.text()
   if(/<!DOCTYPE/i.test(raw))throw Error('不加载 DTD。')
   const doc=new DOMParser().parseFromString(raw,'application/xml')
   const list=[...doc.querySelectorAll('nets > net')].map(a=>({
    name:a.getAttribute('name'),id:f.name+'#'+(a.getAttribute('code')||''),
    ports:[...a.querySelectorAll('node[ref][pin]')].map(node=>node.getAttribute('ref')+'.'+node.getAttribute('pin'))
   }))
   if(doc.querySelector('parsererror')||!list.length||list.some(a=>!a.name||a.id.endsWith('#'))||new Set(list.map(a=>a.id)).size!==list.length)throw Error('请检查 XML 网表与网络编号。')
   nets=list;mode='mark';bound='';render();note('已读入 '+list.length+' 个网络。请点选导线并绑定网号。')
  }
 }catch(err){note(err.message)}finally{el.value=''}
})
document.addEventListener('keydown',e=>{
 if(mode!=='crop'||$('dialog').open||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return
 const d={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return
 e.preventDefault();const copy=structuredClone(s),f=e.shiftKey?10:1,b=copy.box
 b.x=clamp(b.x+d[0]*f,0,copy.sheet.width-b.w);b.y=clamp(b.y+d[1]*f,0,copy.sheet.height-b.h);change(copy)
})
hook()

