const {analyze,crossings}=require('../src/clip');
const test=require('node:test'), assert=require('node:assert/strict');
const r={x:20,y:20,w:60,h:60};
const wire={name:'VREF',id:'/a:1',points:[[0,50],[50,50]],ports:['A.4']};
const sheet={width:100,height:100,wires:[wire]};
test('oblique segment crosses twice and reverses in order',()=>{
 const p=[[0,10],[100,90]],h=crossings(p,r);
 assert.deepEqual(h.map(x=>x.side),['L','R']);
 assert.deepEqual(crossings([...p].reverse(),r),[...h].reverse());
});
test('corner tangency, endpoint on the frame and collinear edges',()=>{
 for(const p of [[[0,40],[40,0]],[[0,20],[100,20]],[[20,50],[50,50]]])assert.deepEqual(crossings(p,r),[]);
 assert.equal(crossings([[0,30],[20,30],[20,30],[40,30]],r).length,1);
 assert.equal(crossings([[0,30],[20,30],[40,30]],r).length,1);
});
test('never merge same name across sheets or infer a terminal without id',()=>{
 const h=analyze({...sheet,wires:[wire,{...wire,id:'/b:1',ports:['B.3']},{...wire,id:''}]},r);
 assert.deepEqual(h.map(x=>x.ports),[['A.4'],['B.3'],[]]);
});
test('invalid data rejected and coincident points of the same id deduplicated',()=>{
 assert.equal(analyze({...sheet,wires:[wire,wire]},r).length,1);
 assert.throws(()=>analyze(sheet,{...r,w:100}));
 assert.throws(()=>analyze({...sheet,wires:[{...wire,points:[[42,51]]}]},r));
});
test('a shared net identity must agree before crossing deduplication',()=>{
  for(const conflicting of [{name:'VDD'},{ports:['A.5']},{ports:[]}]){
    assert.throws(()=>analyze({...sheet,wires:[wire,{...wire,...conflicting}]},r),/网络 ID/);
  }
  const sameA={...wire,ports:['R1.4','A.4']};
  const sameB={...wire,ports:['A.4','R1.4']};
  assert.equal(analyze({...sheet,wires:[sameA,sameB]},r).length,1);
});

test('zero length wires cannot be saved as annotations',()=>{
  const same={...wire,points:[[2,2],[2,2],[2,2]]};
  assert.throws(()=>analyze({...sheet,wires:[same]},r),/不同/);
  assert.equal(analyze({...sheet,wires:[{...wire,points:[[0,50],[0,50],[50,50]]}]},r).length,1);
});

test('the crop contains exactly four coordinates even with extra metadata',()=>{
  const {validate}=require('../src/clip');
  assert.deepEqual(validate({...r,unit:'px',caption:'demo'},100,100),r);
  assert.throws(()=>validate({...r,w:'60'},100,100));
});

test('pick coordinates exclude the canvas border and clamp to the sheet',()=>{
  const {imagePoint}=require('../src/clip');
  const rect={left:4,top:7,width:502,height:402};
  assert.deepEqual(imagePoint(15,168,rect,1,1,5000,4000),[100,1600]);
  assert.deepEqual(imagePoint(1,7,rect,1,1,5000,4000),[0,0]);
  assert.deepEqual(imagePoint(900,900,rect,1,1,5000,4000),[5000,4000]);
});
