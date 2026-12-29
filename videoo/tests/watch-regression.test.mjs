import test from 'node:test';
import assert from 'node:assert/strict';
import {VideoApp} from '../app.mjs';
import {seedCatalog} from '../draft-store.mjs';

test('watching past a heartbeat keeps accumulating real watch time and ignores seeks',async t=>{
  const previous=globalThis.document, handlers={}, saves=[];
  const video={currentTime:0,duration:100,playbackRate:1,setAttribute(){},
    addEventListener(name,fn){handlers[name]=fn},play:async()=>{}};
  globalThis.document={createElement:()=>video};
  const stage={replaceChildren(){}};
  const app=Object.assign(Object.create(VideoApp.prototype),{
    catalog:seedCatalog(),progress:{},playbackRate:1,updateProgressUI(){},
    root:{querySelector:s=>s==='[data-stage]'?stage:null},
    api:async(action,data)=>{
      if(action==='video_play')return {url:'https://media.invalid/demo'};
      saves.push(data);return {progress:{revision:saves.length,updated_at:new Date().toISOString()}};
    }
  });
  t.after(()=>{clearInterval(app.heartbeat);if(previous===undefined)delete globalThis.document;else globalThis.document=previous});
  app.courseId=app.courses[2].id;app.lessonId=app.course.sections[0].lessons[0].id;
  await app.startVideo();clearInterval(app.heartbeat);
  handlers.loadedmetadata();handlers.playing();
  for(let second=1;second<=20;second++){
    video.currentTime=second;handlers.timeupdate();
    if(second%10===0)await app.flushProgress();
  }
  assert.equal(saves.at(-1).position,20);
  assert.deepEqual(saves.at(-1).ranges,[[0,20]]);
  handlers.seeking();video.currentTime=60;handlers.seeked();
  video.currentTime=61;handlers.timeupdate();await app.flushProgress();
  assert.deepEqual(saves.at(-1).ranges,[[0,20],[60,61]]);
});
