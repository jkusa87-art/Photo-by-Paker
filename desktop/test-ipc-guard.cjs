'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {trustedPhotoSender,guardIPC}=require('./ipc-guard.cjs');
const frame={url:'app://photo/index.html',origin:'app://photo',parent:null};
const wc={mainFrame:frame,isDestroyed:()=>false};
const trusted={sender:wc,senderFrame:frame};
test('trusted main frame',()=>assert.equal(trustedPhotoSender(trusted,wc),true));
for(const [name,ev,w] of [
 ['wrong sender',{...trusted,sender:{}},wc],
 ['subframe',{...trusted,senderFrame:{...frame,parent:frame}},wc],
 ['missing frame',{...trusted,senderFrame:null},wc],
 ['missing window',trusted,null],
 ['destroyed window',trusted,{...wc,isDestroyed:()=>true}],
 ['throwing frame',{...trusted,get senderFrame(){throw Error('disposed')}},wc],
])test(name,()=>assert.equal(trustedPhotoSender(ev,w),false));
for(const [name,url,origin] of [
 ['remote','https://example.invalid/','https://example.invalid'],
 ['inherited','about:blank','app://photo'],
 ['opaque','app://photo/index.html','null'],
 ['wrong path','app://photo/other.html','app://photo'],
 ['wrong host','app://other/index.html','app://other'],
 ['unexpected query','app://photo/index.html?mode=1','app://photo'],
])test(name,()=>{const f={url,origin,parent:null};const w={...wc,mainFrame:f};assert.equal(trustedPhotoSender({sender:w,senderFrame:f},w),false)});
test('guard blocks untrusted event and handler; legitimate callbacks still run',()=>{
 const on={},handle={};
 const g=guardIPC({on:(c,h)=>on[c]=h,handle:(c,h)=>handle[c]=h},()=>wc);
 let calls=0;
 g.on('sync',(event,arg)=>{calls++;event.returnValue=arg});
 g.handle('read',(event,arg)=>{calls++;return arg});
 const bad={...trusted,sender:{}};
 on.sync(bad,'bad'); assert.equal(bad.returnValue,null); assert.equal(calls,0);
 assert.throws(()=>handle.read(bad,'bad'),/Unauthorized/);assert.equal(calls,0);
 const good={...trusted};
 on.sync(good,'ok');assert.equal(good.returnValue,'ok');
 assert.equal(handle.read(good,'ok'), 'ok');assert.equal(calls,2);
});
test('window teardown fails closed',()=>{
 const g=guardIPC({on(){},handle(){}},()=>{throw Error('destroyed')});
 assert.equal(g.authorize(trusted),false);
});
