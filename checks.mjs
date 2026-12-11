import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const ctx={window:{}};vm.createContext(ctx);
vm.runInContext(fs.readFileSync('docs/content.js','utf8'),ctx);
const app=fs.readFileSync('docs/app.js','utf8');vm.runInContext(app,ctx);
const course=ctx.window.COURSE, core=ctx.window.StudyCore;
const all=course.modules.flatMap(m=>m.questions);
assert.equal(course.modules.length,8);assert.ok(all.length>=160);assert.equal(new Set(all.map(q=>q.id)).size,all.length);
for(const m of course.modules){assert.ok(m.sections.length>=9);for(const q of m.questions){assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);assert.ok(q.answer>=0&&q.answer<4);assert.ok(q.explanation.length>20);}}
for(let i=0;i<50;i++){const d=core.makeDeck(all,30);assert.equal(new Set(d.map(q=>q.id)).size,30);for(const q of d){const original=all.find(a=>a.id===q.id);assert.equal(q.options[q.answer],original.options[original.answer]);}assert.equal(core.grade(d,d.map(q=>q.answer)).score,10);assert.equal(core.grade(d,d.map(q=>(q.answer+1)%4)).score,0);assert.equal(core.grade(d,Array(30).fill(null)).blank,30);}
ctx.all=all;vm.runInContext(app.split('\n').find(l=>l.includes('function validSession(s)'))+';window.validSession=validSession;',ctx);
const session={mode:'exam',deck:core.makeDeck(all,30),answers:Array(30).fill(null),flags:[],index:0,startedAt:1000,deadline:1801000};
assert.equal(ctx.window.validSession(session),true);
for(const patch of [{flags:null},{flags:[30]},{startedAt:null},{answers:[null]},{answers:Array(30).fill(4)},{index:-1},{deadline:0}])assert.equal(ctx.window.validSession({...session,...patch}),false);
console.log('PASS: 8 modules, 72+ sections, 160+ questions; 50 shuffled decks; grading; 7 corrupt-session regressions.');
