require('./helpers/setup');
const root=require('path').join(__dirname,'..')+require('path').sep;
const inject=(f,e)=>{const k=require.resolve(root+f);require.cache[k]={id:k,filename:k,loaded:true,exports:e};};
let idc=0;const nid=()=>String(++idc).padStart(24,'0');
let disconnected=0;
// stub mongoose + db (the real packages are not installed in this sandbox)
require('mongoose').disconnect=async()=>{disconnected++;};
inject('config/db.js',async()=>{});

const mkArray=(items=[])=>{const arr=[];items.forEach(d=>Array.prototype.push.call(arr,sub(d)));
  arr.push=(d)=>Array.prototype.push.call(arr,sub(d));return arr;};
const sub=(d)=>({_id:nid(),...d,set(o){Object.assign(this,o);}});
const courses=[];const quizzes=[];
// fake models shared by both seed scripts
const mkDoc=(data,arrKey)=>{const d={_id:nid(),...data};d[arrKey]=mkArray(data[arrKey]||[]);d.set=function(o){Object.assign(this,o);};d.save=async function(){};return d;};
inject('models/Course.js',{findOne:async({slug})=>courses.find(c=>c.slug===slug)||null,create:async(d)=>{const c=mkDoc(d,'chapters');courses.push(c);return c;}});
inject('models/Quiz.js',{findOne:async({courseId})=>quizzes.find(q=>q.courseId===courseId)||null,create:async(d)=>{const q=mkDoc(d,'questions');quizzes.push(q);return q;}});

const run=async(file)=>{const k=require.resolve(root+file);delete require.cache[k];const before=disconnected;require(k);while(disconnected===before)await new Promise(r=>setTimeout(r,5));};
let fail=0;const ok=(c,m)=>{console.log((c?'ok  : ':'FAIL: ')+m);if(!c)fail=1;};
(async()=>{
 // quizzes before courses exist -> skipped, nothing created
 await run('seed/seedQuizzes.js');ok(quizzes.length===0,'quiz seed without courses: skips safely, creates nothing');
 await run('seed/seedCourses.js');ok(courses.length===4,'course seed: 4 courses');
 await run('seed/seedQuizzes.js');
 ok(quizzes.length===4&&quizzes.every(q=>q.questions.length===5),'quiz seed run 1: 4 quizzes x 5 questions');
 const ids1=quizzes.map(q=>q.questions.map(x=>x._id).join());const quizIds1=quizzes.map(q=>q._id).join();
 const chapterIds1=courses.map(c=>c.chapters.map(x=>x._id).join()).join('|');
 ok(quizzes.every(q=>courses.some(c=>c._id===q.courseId)),'every quiz is linked to a seeded course by id');
 await run('seed/seedQuizzes.js');
 ok(quizzes.length===4,'quiz seed run 2: still 4 quizzes (no duplicates)');
 ok(quizzes.map(q=>q._id).join()===quizIds1&&quizzes.map(q=>q.questions.map(x=>x._id).join()).join('|')===ids1.join('|'),'quiz and question ids unchanged after re-run (old attempts stay valid)');
 // edit data in db, re-seed restores text but keeps ids
 quizzes[0].questions[0].questionText='CHANGED';quizzes[0].questions.pop();
 await run('seed/seedQuizzes.js');
 ok(quizzes[0].questions.length===5&&quizzes[0].questions[0].questionText!=='CHANGED','re-seed restores edited/removed questions');
 await run('seed/seedCourses.js');
 ok(courses.length===4&&courses.map(c=>c.chapters.map(x=>x._id).join()).join('|')===chapterIds1,'course re-seed: no duplicates, chapter ids unchanged');
 courses.forEach((c,i)=>{c.instructorId='teacher-'+i;});
 const ownerBefore=courses.map(c=>c.instructorId).join();
 await run('seed/seedCourses.js');
 ok(courses.length===4&&courses.map(c=>c.instructorId).join()===ownerBefore,'course re-seed keeps each course\'s instructorId (ownership is not erased)');
 process.exit(fail);
})();
