'use strict';
const $ = id => document.getElementById(id);
function download(name, data, type='text/plain;charset=utf-8') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], {type}));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 15000);
}
function esc(s) {
  return String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

const example={"width":1000,"height":620,"wires":[{"id":"/analog:12","name":"VREF","points":[[15,360],[410,360]],"ports":["U3.2","C7.1"]},{"id":"/analog:22","name":"VIN","points":[[15,260],[410,260]],"ports":["R3.1"]},{"id":"/analog:25","name":"VOUT","points":[[590,310],[970,310]],"ports":["TP5.1","U2.3"]},{"id":"/analog:33","name":"+5VA","points":[[495,254],[495,16]],"ports":["L2.1"]},{"id":"","name":"SENSE","points":[[565,540],[565,470],[970,470]],"ports":[]}]};
let sheet,box,hits,photo,demo,origin,vertices=[],marking=false,nets=[];
const copy=x=>JSON.parse(JSON.stringify(x));
function mode(yes){
  marking=yes;origin=null;
  $('mark').classList.toggle('primary',yes);$('crop').classList.toggle('primary',!yes);
  render();
}
function render(){
  hits=NetClip.analyze(sheet,box);
  Sketch.draw($('page'),sheet,box,hits,photo,demo,true,vertices);
  $('status').textContent=sheet.width+' × '+sheet.height+' · '+sheet.wires.length+' 条线 · '+vertices.length+' 个待加点';
  $('hits').innerHTML=hits.map((p,i)=>'<p><b>'+(i+1)+'</b>'+esc(p.name)+'　'+esc(p.side)+'<small>'+esc(p.id||'人工标记')+'　'+esc(p.ports.join(' · ')||'端点待确认')+'</small></p>').join('')||'未切到已标注导线';
  $('total').textContent=hits.length+' 处';
  Object.entries(box).forEach(([k,x])=>$('coord'+k).value=+x.toFixed(2));
  $('add').disabled=vertices.length<2;$('undo').disabled=!sheet.wires.length;
  if($('output').parentElement.open)preview();
}
function preview(){Sketch.draw($('output'),sheet,box,hits,photo,demo)}
function guard(fn){return async e=>{try{$('error').textContent='';await fn(e)}catch(err){$('error').textContent=err.message}}}
function change(next,rect){
  const crop=NetClip.validate(rect,next.width,next.height);
  NetClip.analyze(next,crop);
  sheet=next;box=crop;vertices=[];render();
}
function reset(){
  photo=null;demo=true;clearNets();
  change(copy(example),{x:300,y:120,w:415,h:400});mode(false);
}
function point(e){
  const canvas=$('page'),style=getComputedStyle(canvas);
  return NetClip.imagePoint(e.clientX,e.clientY,canvas.getBoundingClientRect(),
    parseFloat(style.borderLeftWidth),parseFloat(style.borderTopWidth),sheet.width,sheet.height);
}
$('page').onpointerdown=e=>{
  if(marking){vertices.push(point(e));render();return}
  origin=point(e);e.target.setPointerCapture(e.pointerId);
};
$('page').onpointermove=guard(e=>{
  if(!origin||!e.target.hasPointerCapture(e.pointerId))return;
  const [x,y]=point(e),w=Math.abs(x-origin[0]),h=Math.abs(y-origin[1]);
  if(w<12||h<12)return;
  const proposed={x:Math.min(x,origin[0]),y:Math.min(y,origin[1]),w,h};
  NetClip.analyze(sheet,proposed);box=proposed;render();
});
$('page').onlostpointercapture=()=>origin=null;
for(const [k,name] of Object.entries({x:'X',y:'Y',w:'宽',h:'高'})){
  const label=document.createElement('label');label.textContent=name;
  const input=document.createElement('input');input.type='number';input.id='coord'+k;
  input.onchange=guard(()=>{
    const next={...box,[k]:input.valueAsNumber};
    try{NetClip.analyze(sheet,next);box=next}finally{render()}
  });
  label.append(input);$('coords').append(label);
}
function clearNets(){
  nets=[];$('name').value='';$('nets').length=1;$('name').disabled=false;
}
function onFile(id,fn){
  $(id).onchange=guard(async e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;
    if(f.size>12000000)throw Error('请选择 12 MB 以内的文件');
    await fn(f);
  });
}
onFile('photo',async f=>{
  const img=new Image(),url=URL.createObjectURL(f);
  try{
    img.src=url;await img.decode();
    const width=img.naturalWidth,height=img.naturalHeight;
    if(width<20||height<20||width*height>40000000||Math.max(width,height)>16000)throw Error('图片尺寸超限');
    photo=img;demo=false;clearNets();change({width,height,wires:[]},{x:width*.15,y:height*.15,w:width*.7,h:height*.7});mode(true);
  }finally{URL.revokeObjectURL(url)}
});
onFile('json',async f=>{
  const n=JSON.parse(await f.text());
  if(n.width!==sheet.width||n.height!==sheet.height)throw Error('坐标系不一致，请先载入对应图片');
  change(n,Object.hasOwn(n,'box')?n.box:box);
});
onFile('xml',async f=>{
  const text=await f.text();
  if(/<!DOCTYPE/i.test(text))throw Error('不加载 DTD');
  const doc=new DOMParser().parseFromString(text,'application/xml');
  const found=[...doc.querySelectorAll('nets > net')].map(n=>({
    id:f.name+'#'+(n.getAttribute('code')||''),name:n.getAttribute('name'),
    ports:[...n.querySelectorAll('node[ref][pin]')].map(x=>x.getAttribute('ref')+'.'+x.getAttribute('pin'))
  }));
  if(doc.querySelector('parsererror')||!found.length||found.some(n=>!n.name||n.id.endsWith('#'))||new Set(found.map(x=>x.id)).size!==found.length)throw Error('请检查 KiCad XML 网络名和唯一编号');
  clearNets();nets=found;
  nets.forEach((n,i)=>$('nets').add(new Option(n.name+' · '+n.id,i+1)));
});
$('nets').onchange=()=>{$('name').disabled=!!$('nets').value;$('name').value=nets[+$('nets').value-1]?.name||''};
$('add').onclick=guard(()=>{
  const picked=nets[+$('nets').value-1]||{id:'',name:$('name').value.trim(),ports:[]};
  change({...sheet,wires:[...sheet.wires,{...picked,points:vertices}]},box);
});
$('pop').onclick=()=>{vertices.pop();render()};
$('undo').onclick=()=>change({...sheet,wires:sheet.wires.slice(0,-1)},box);
$('mark').onclick=()=>mode(true);$('crop').onclick=()=>mode(false);
$('reset').onclick=reset;
$('output').parentElement.ontoggle=()=>{if($('output').parentElement.open)preview()};
$('png').onclick=()=>{preview();$('output').toBlob(blob=>download('crop.png',blob))};
$('save').onclick=()=>download('sheet.json',JSON.stringify({...sheet,box},null,2),'application/json');
$('share').onclick=()=>download('edges.json',JSON.stringify({version:1,box,hits},null,2),'application/json');
reset();