require('./helpers/setup');
const root=require('path').join(__dirname,'..')+require('path').sep;
process.env.JWT_SECRET='test-secret';
const inject=(f,e)=>{const k=require.resolve(root+f);require.cache[k]={id:k,filename:k,loaded:true,exports:e};};
const hex=(n)=>String(n).padStart(24,'0');
const mkCourse=(n,slug,count)=>({_id:hex(n),slug,title:slug,description:'d',category:'c',difficulty:'Beginner',instructor:'i',createdAt:new Date(),
  chapters:Array.from({length:count},(_,i)=>({_id:hex(n*100+i+1),title:'Ch'+(i+1),summary:'s',body:['text'],points:['p'],code:''}))});
const courses=[mkCourse(1,'python-programming',5),mkCourse(2,'data-structures',3),mkCourse(3,'empty-course',0)];
const users=[{_id:'u1',email:'mia@x.com',role:'student'},{_id:'u2',email:'riya@x.com',role:'student'},{_id:'u3',email:'out@x.com',role:'student'}];
inject('models/Quiz.js',{findOne:async()=>null});
inject('models/User.js',{findById:async(id)=>users.find(u=>u._id===id)||null});
inject('models/Course.js',{findById:async(id)=>courses.find(c=>c._id===id)||null,findOne:async({slug})=>courses.find(c=>c.slug===slug)||null});
const enr=[];let n=0;
const add=(userId,courseId,extra={})=>{const e={_id:'e'+(++n),userId,courseId,progress:0,completed:false,enrolledAt:new Date(2026,0,n),...extra};enr.push(e);return e;};
inject('models/Enrollment.js',{
  findOne:async(q)=>enr.find(e=>e.userId===q.userId&&e.courseId===q.courseId)||null,
  find:(q)=>{const rows=enr.filter(e=>e.userId===q.userId).map(e=>({...e}));const ch={populate(){rows.forEach(x=>{x.courseId=courses.find(c=>c._id===x.courseId)||null;});return ch;},sort:async()=>rows.sort((a,b)=>b.enrolledAt-a.enrolledAt)};return ch;},
  findOneAndUpdate:async(f,u)=>{const e=enr.find(x=>x._id===f._id&&x.userId===f.userId);if(!e)return null;
    const id=u.$addToSet.completedChapters;e.completedChapters=e.completedChapters||[];if(!e.completedChapters.map(String).includes(String(id)))e.completedChapters.push(id);return e;},
  updateOne:async(f,u)=>{const e=enr.find(x=>x._id===f._id);Object.assign(e,u.$set);return{}}
});
const ctl=require(root+'controllers/learningController.js');
const enrollCtl=require(root+'controllers/enrollmentController.js');
const {calculateProgress}=require(root+'utils/progress.js');
const {protect}=require(root+'middleware/authMiddleware.js');
const jwt=require('jsonwebtoken');
const call=async(fn,req)=>{let out;const res={status(c){this.code=c;return this;},json(b){out={code:this.code||200,body:b};return this;}};await fn(req,res);return out;};
let fail=0;const ok=(c,m)=>{console.log((c?'ok  : ':'FAIL: ')+m);if(!c)fail=1;};
const as=(id)=>({user:users.find(u=>u._id===id)});
const complete=(uid,course,chapter)=>call(ctl.completeChapter,{...as(uid),params:{courseId:course,chapterId:chapter}});
const chap=(courseN,i)=>hex(courseN*100+i);

(async()=>{
 // wiring
 const router=require(root+'routes/learningRoutes.js');const c=router.calls;
 ok(c[0][0]==='USE'&&c[0][2][0]===protect,'router.use(protect) first on learning routes');
 const has=(m,p,h)=>c.some(x=>x[0]===m&&x[1]===p&&x[2][0]===h);
 ok(has('GET','/:courseId',ctl.getLearningCourse)&&has('GET','/:courseId/progress',ctl.getCourseProgress)&&has('POST','/:courseId/chapters/:chapterId/complete',ctl.completeChapter),'3 routes registered');
 ok(require('fs').readFileSync(root+'server.js','utf8').includes("app.use('/api/learning', learningRoutes)"),'server mounts /api/learning');
 const run=async(a)=>{let next=false;const out=await call(async(rq,rs)=>{await protect(rq,rs,()=>{next=true;});},{headers:a?{authorization:a}:{}});return{out,next};};
 let p=await run(null);ok(p.out.code===401&&!p.next,'no token -> 401 before any handler');

 // enrollments: Mia + Riya in python; Mia also in data-structures; one in zero-chapter course; Riya has a LEGACY doc without completedChapters
 const mia=add('u1',hex(1)); const riya=add('u2',hex(1)); delete riya.completedChapters;
 add('u1',hex(2)); add('u1',hex(3));

 // not enrolled / invalid
 let r=await call(ctl.getLearningCourse,{...as('u3'),params:{courseId:'python-programming'}});ok(r.code===403&&/not enrolled/.test(r.body.message),'content: not enrolled -> 403');
 r=await call(ctl.getCourseProgress,{...as('u3'),params:{courseId:'python-programming'}});ok(r.code===403,'progress: not enrolled -> 403');
 r=await complete('u3','python-programming',chap(1,1));ok(r.code===403,'complete: not enrolled -> 403');
 ok(!enr.some(e=>e.userId==='u3'),'nothing was written for the non-enrolled student');
 r=await complete('u2','data-structures',chap(2,1));ok(r.code===403,'complete: enrolled in python only, tries data-structures -> 403');
 r=await complete('u1','no-such-course',chap(1,1));ok(r.code===404,'unknown course -> 404');
 r=await complete('u1','bad id!',chap(1,1));ok(r.code===400&&r.body.message==='Invalid course id','malformed course id -> 400');
 r=await complete('u1','python-programming','not-an-id');ok(r.code===400&&r.body.message==='Invalid chapter id','malformed chapter id -> 400');
 r=await complete('u1','python-programming','$ne');ok(r.code===400,'operator-like chapter id -> 400');
 r=await complete('u1','python-programming',hex(99999));ok(r.code===404&&/Chapter not found/.test(r.body.message),'well-formed but unknown chapter -> 404');
 r=await complete('u1','python-programming',chap(2,1));ok(r.code===404,"chapter of a DIFFERENT course (data-structures) -> 404");
 ok((mia.completedChapters||[]).length===0,'no invalid request changed any progress');

 // content endpoint
 r=await call(ctl.getLearningCourse,{...as('u1'),params:{courseId:'python-programming'}});
 ok(r.code===200&&r.body.course.chapters.length===5&&r.body.course.chapters[0].body[0]==='text'&&r.body.progress.percent===0&&r.body.progress.totalChapters===5,'content: enrolled student gets full chapters + 0% progress');

 // progress changes
 const expect=[20,40,60,80,100];
 for(let i=1;i<=5;i++){r=await complete('u1','python-programming',chap(1,i));
   ok(r.code===200&&r.body.progress.percent===expect[i-1]&&r.body.progress.completedCount===i&&r.body.alreadyCompleted===false,`Mia completes chapter ${i} -> ${expect[i-1]}%`);}
 ok(r.body.progress.completed===true&&mia.completed===true&&mia.progress===100,'100% -> completed flag true, saved on enrollment');
 // duplicates
 r=await complete('u1','python-programming',chap(1,3));
 ok(r.code===200&&r.body.alreadyCompleted===true&&r.body.progress.completedCount===5&&mia.completedChapters.length===5,'completing again: no duplicate stored, still 5');
 r=await complete('u1',hex(1),chap(1,3));ok(mia.completedChapters.length===5,'same chapter via course ObjectId: still no duplicate');

 // independence
 r=await call(ctl.getCourseProgress,{...as('u2'),params:{courseId:'python-programming'}});
 ok(r.code===200&&r.body.progress.percent===0&&r.body.progress.completedCount===0,"Riya's progress unaffected by Mia (and her legacy doc without the field works)");
 r=await complete('u2','python-programming',chap(1,2));
 ok(r.body.progress.percent===20&&mia.completedChapters.length===5,'Riya completes ch2 -> 20%, Mia still 5');
 r=await call(ctl.getCourseProgress,{...as('u1'),params:{courseId:'python-programming'}});
 ok(r.body.progress.percent===100,"Mia still 100% (survives 'logout/login': progress comes from the database)");
 ok(!JSON.stringify(r.body).includes('userId'),'responses do not expose user ids');

 // pure calculator edge cases
 ok(JSON.stringify(calculateProgress(courses[2],{completedChapters:[]}))===JSON.stringify({completedChapterIds:[],completedCount:0,totalChapters:0,percent:0,completed:false}),'zero-chapter course: 0%, no NaN/Infinity, not completed');
 r=await call(ctl.getLearningCourse,{...as('u1'),params:{courseId:'empty-course'}});ok(r.code===200&&r.body.course.chapters.length===0&&r.body.progress.percent===0,'zero-chapter course endpoint works');
 ok(calculateProgress(courses[1],{completedChapters:[hex(201),hex(201),hex(5)]}).completedCount===1,'duplicates + unknown ids ignored in calculation');
 const three=calculateProgress(courses[1],{completedChapters:[hex(201)]});ok(three.percent===33&&!three.completed,'1 of 3 -> 33%');
 ok(calculateProgress(courses[1],{completedChapters:[hex(201),hex(202)]}).percent===67,'2 of 3 -> 67%');
 const big=mkCourse(9,'big',200);ok(calculateProgress(big,{completedChapters:big.chapters.slice(0,199).map(c=>c._id)}).percent===99,'199 of 200 shows 99%, never 100% early');

 // existing enrollment API keeps working and now reports real progress
 r=await call(enrollCtl.getMyEnrollments,{...as('u1')});
 const py=r.body.enrollments.find(e=>e.course.slug==='python-programming');
 ok(r.code===200&&py.progress===100&&py.completed===true&&py.completedCount===5&&py.totalChapters===5&&py.completedChapterIds.length===5,'GET /api/enrollment/my reports real progress for Mia');
 const ds=r.body.enrollments.find(e=>e.course.slug==='data-structures');ok(ds.progress===0&&ds.totalChapters===3,'other enrolled course: 0% of 3');
 const empty=r.body.enrollments.find(e=>e.course.slug==='empty-course');ok(empty.progress===0&&empty.totalChapters===0,'zero-chapter enrollment in /my: 0%, no crash');
 r=await call(enrollCtl.getMyEnrollments,{...as('u2')});ok(r.body.enrollments[0].progress===20,"Riya's /my shows her own 20%");
 process.exit(fail);
})();
