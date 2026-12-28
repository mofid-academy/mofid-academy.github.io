import test from 'node:test';
import assert from 'node:assert/strict';
import {VideoApp} from '../admin-board.mjs';
import {VideoApp as Original} from '../app.mjs?v=compact-1227';
import {seedCatalog} from '../draft-store.mjs';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const view=()=>Object.assign(Object.create(VideoApp.prototype),{catalog:{...seedCatalog(),revision:2},username:'test',recent:[],compact:false,recentOpen:true,progress:{},storage:{connected:false},view:'library',query:'',category:'همه',preview:false,previewOnly:false,dirty:false});
test('all original management actions, search and preview remain accessible',()=>{
 const app=view();app.cards=true;
 for(const mode of ['library','manage','settings','player']){
   app.courseId=app.courses[0].id;app.view=mode;
   const before=Original.prototype.shell.call(app,Original.prototype[mode].call(app));
   const after=app.shell(app[mode]());
   for(const action of before.match(/data-action="[^"]+"/g)||[]) assert.ok(after.includes(action),mode+' '+action);
 }
 app.view='library';
 assert.match(app.library(),/data-search/);
 for(const key of ['preview','studentMode']){
   app[key]=true;
   assert.equal(app.shell(app.library()),Original.prototype.shell.call(app,Original.prototype.library.call(app)));
   app[key]=false;
 }
});
test('statistics respect catalog revision and do not invent values on denied access',async()=>{
 const app=view();const host={isConnected:true,setAttribute(){},removeAttribute(){}};
 app.root={querySelector(){return host}};
 app.courses[0].title='<bad>';app.api=async action=>{assert.equal(action,'video_overview');return {revision:2,courses:[{id:app.courses[0].id,viewers:19,seconds:3660}]}};
 await app.refreshOverview();assert.match(host.innerHTML,/۱۹ نفر/);assert.match(host.innerHTML,/۱ ساعت و ۱ دقیقه/);assert.doesNotMatch(host.innerHTML,/<bad>/);
 app.catalog.revision++;await app.refreshOverview();assert.doesNotMatch(host.innerHTML,/۱۹ نفر/);
 app.api=async()=>{throw {status:403}};await app.refreshOverview();
 assert.match(host.innerHTML,/مجوز گزارش/);assert.doesNotMatch(host.innerHTML,/۱۹ نفر/);
});
test('both rail buttons expand and collapse without resetting the editor',async()=>{
 const app=view();let opened=false;
 const frame={dataset:{},querySelector(){return null},querySelectorAll(){return []},classList:{toggle(){opened=!opened},contains(){return opened}}};
 app.root={querySelector:()=>frame};app.render=()=>assert.fail();
 for(const mobile of [false,true]){
   globalThis.window={matchMedia:()=>({matches:mobile})};
   for(const expected of [true,false]){
     await app.click({target:{closest:()=>({dataset:{action:'vb-toggle'}})},preventDefault(){}});
     assert.equal(mobile?opened:app.compact,expected);
   }
 }
 delete globalThis.window;
});
test('central session routes admin and student independently even without a home placeholder',async()=>{
 let source=await readFile(new URL('../portal.mjs',import.meta.url),'utf8');
 source=source.replace(/^import .*$/gm,'').replaceAll("import(","load(").replace("void initPortal();","initPortal();");
 for(const [path,rights,expected] of [['admin.html',['view','report'],'admin-board'],['admin.html',['view'],'denied'],['index.html',['view','report'],'app.mjs']]){
   const root={setAttribute(){}};let result='';
   const ctx={document:{getElementById:id=>id==='videoApp'?root:null},window:{},location:{pathname:'/videoo/'+path},accessFor:async()=>({rights,username:'test'}),accessToken:async()=>'test',request:async()=>({}),showAccessMessage:()=>{result='denied'},load:async name=>({VideoApp:class{async load(){result=name}}})};
   await runInNewContext(source,ctx);assert.ok(result.includes(expected),path+' '+result);
 }
});
