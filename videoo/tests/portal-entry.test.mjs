import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const source=(await readFile(new URL('../portal.mjs',import.meta.url),'utf8'))
  .replace(/^import .*$/gm,'').replaceAll('import(','load(')
  .replace('void initPortal();','initPortal();');

function launch({access=async()=>({rights:['view'],username:'fixture'}),request=async()=>({}),manager=false}={}){
  const events=[], root={hidden:false,setAttribute(){}}, paused={hidden:true};
  const ready=vm.runInNewContext(source,{
    document:{getElementById:id=>id==='videoApp'?root:manager?null:paused},
    window:{},location:{pathname:manager?'/videoo/admin.html':'/videoo/'},
    accessFor:access,accessToken:async()=>'fixture-token',
    request:async(...args)=>{events.push(args[0]);return request(...args)},
    showAccessMessage:()=>events.push('message'),signInForCurrentPage:()=>events.push('login'),
    load:async()=>({VideoApp:class{async load(){events.push('library')}}})
  });
  return {events,root,paused,ready};
}

test('no catalogue request or paused screen while access is pending',async()=>{
  let resolve;
  const state=launch({access:()=>new Promise(r=>resolve=r)});
  assert.deepEqual(state.events,[]);assert.ok(state.paused.hidden);
  resolve(null);await state.ready;assert.deepEqual(state.events,['login']);
});
test('confirmed pause hides library and shows the paused state',async()=>{
  const state=launch({request:async()=>{throw {code:'NOT_RELEASED'}}});
  await state.ready;assert.deepEqual(state.events,['bootstrap']);
  assert.ok(state.root.hidden);assert.equal(state.paused.hidden,false);
});
test('temporary access failure does not sign out or display protected content',async()=>{
  const state=launch({access:async()=>{throw Error('offline')}});
  await state.ready;assert.deepEqual(state.events,['message']);assert.ok(state.paused.hidden);
});
test('valid session requests the authenticated catalogue exactly once',async()=>{
  const state=launch({request:async(action,data,token)=>{
    assert.equal(token,'academy:fixture-token');return {};
  }});
  await state.ready;assert.deepEqual(state.events,['bootstrap','library']);assert.ok(state.paused.hidden);
});
test('expired session returns to central login without flashing paused content',async()=>{
  const state=launch({request:async()=>{throw {status:401}}});
  await state.ready;assert.deepEqual(state.events,['bootstrap','login']);assert.ok(state.paused.hidden);
});
test('missing rights never load the catalogue even with a valid user',async()=>{
  for(const manager of [true,false]){
    const state=launch({manager,access:async()=>({rights:manager?['view']:[],owner:false})});
    await state.ready;assert.deepEqual(state.events,['message']);
  }
});
