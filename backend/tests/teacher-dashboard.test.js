require('./helpers/setup');
const root=require('path').join(__dirname,'..')+require('path').sep;
process.env.JWT_SECRET='test-secret';
const inject=(f,e)=>{const k=require.resolve(root+f);require.cache[k]={id:k,filename:k,loaded:true,exports:e};};
const hex=(n)=>String(n).padStart(24,'0');
const S=String;

// ---------------- data ----------------
const users=[
 {_id:'t1',name:'Ms Rao',email:'teacher1@school.edu',role:'teacher',password:'HASH1'},
 {_id:'t2',name:'Mr Khan',email:'teacher2@school.edu',role:'teacher',password:'HASH2'},
 {_id:'t3',name:'Dr Empty',email:'teacher3@school.edu',role:'teacher',password:'HASH3'},
 {_id:'s1',name:'Mia',email:'mia@x.com',role:'student',password:'H'},{_id:'s2',name:'Riya',email:'riya@x.com',role:'student',password:'H'},
 {_id:'s3',name:'Noor',email:'noor@x.com',role:'student',password:'H'},{_id:'s4',name:'Only-T2-Student',email:'t2only@x.com',role:'student',password:'H'},
];
const mkCourse=(n,slug,count,extra={})=>({_id:hex(n),slug,title:slug.toUpperCase(),description:'d',category:'Cat'+n,difficulty:'Beginner',instructor:'Dr Someone',createdAt:new Date(2026,0,n),
  chapters:Array.from({length:count},(_,i)=>({_id:hex(n*100+i+1),title:'C'+i,summary:'',body:[],points:[],code:''})),...extra});
// the 4 original courses: NO instructorId yet (before the migration)
const courses=[mkCourse(1,'mongodb-fundamentals',5),mkCourse(2,'javascript-essentials',5),mkCourse(3,'python-programming',5),mkCourse(4,'data-structures',5)];
const enrollments=[];let en=0;
const enroll=(u,c,minute)=>enrollments.push({_id:'e'+(++en),userId:u,courseId:hex(c),progress:0,completed:false,completedChapters:[hex(c*100+1)],enrolledAt:new Date(2026,5,1,0,minute)});
enroll('s1',1,1);enroll('s1',2,2);enroll('s2',1,3);enroll('s3',3,4);enroll('s2',3,5);
const quizzes=[{_id:hex(500),courseId:hex(1)}];const attempts=[{_id:hex(900),userId:'s1',quizId:hex(500),courseId:hex(1),score:4}];

// ---------------- fakes ----------------
const calls=[];
const idOf=(v)=>S(v&&v._id!==undefined?v._id:v);
let failNext=false;
const matches=(doc,f)=>Object.entries(f).every(([k,v])=>{
  if(v&&typeof v==='object'&&'$in' in v)return v.$in.map(S).includes(S(doc[k]));
  if(v&&typeof v==='object'&&'$nin' in v)return !v.$nin.some(x=>x===null?doc[k]==null:S(doc[k])===S(x));
  if(v===null)return doc[k]==null;
  return S(doc[k])===S(v);});
inject('models/User.js',{findOne:async({email})=>users.find(u=>u.email===email)||null,findById:async(id)=>{const u=users.find(x=>x._id===id);if(!u)return null;const {password,...r}=u;return r;}});
inject('models/Course.js',{
  find:(f)=>{if(failNext){failNext=false;throw new Error('boom: internal secret detail');}
    const rows=()=>courses.filter(c=>matches(c,f));
    const ch={sort:async()=>rows().sort((a,b)=>a.createdAt-b.createdAt),select(){return ch;},then(res,rej){return Promise.resolve(rows()).then(res,rej);}};return ch;},
  countDocuments:async(f)=>courses.filter(c=>matches(c,f)).length,
  updateMany:async(f,u)=>{calls.push(['updateMany',f,u]);let n=0;courses.forEach(c=>{if(matches(c,f)){Object.assign(c,u.$set);n++;}});return{modifiedCount:n};},
  deleteMany:async()=>{calls.push(['deleteMany']);},create:async()=>{calls.push(['create']);},insertMany:async()=>{calls.push(['insertMany']);},
  findById:async(id)=>courses.find(c=>c._id===id)||null,findOne:async({slug})=>courses.find(c=>c.slug===slug)||null});
inject('models/Enrollment.js',{
  aggregate:async(p)=>{const ids=p[0].$match.courseId.$in.map(S);const m=new Map();
    enrollments.filter(e=>ids.includes(S(e.courseId))).forEach(e=>m.set(e.courseId,(m.get(e.courseId)||0)+1));
    calls.push(['aggregate',p]);return[...m].map(([k,c])=>({_id:k,count:c}));},
  distinct:async(field,f)=>[...new Set(enrollments.filter(e=>matches(e,f)).map(e=>e[field]))],
  find:(f)=>{let rows=enrollments.filter(e=>matches(e,f)).map(e=>({...e}));const pops=[];
    const ch={sort(s){const [k,d]=Object.entries(s)[0];rows.sort((a,b)=>(a[k]-b[k])*d);return ch;},limit(n){rows=rows.slice(0,n);return ch;},
      populate(path,select){pops.push([path,select]);return ch;},
      then(res,rej){const out=rows.map(r=>{pops.forEach(([path,select])=>{const src=path==='userId'?users:courses;const doc=src.find(x=>S(x._id)===S(r[path]));
          if(!doc){r[path]=null;return;}const keep=['_id',...select.split(' ')];const picked={};keep.forEach(k=>{if(k in doc)picked[k]=doc[k];});r[path]=picked;});return r;});return Promise.resolve(out).then(res,rej);}};
    return ch;}});
for(const m of ['Quiz','QuizAttempt'])inject('models/'+m+'.js',{});

const {assignUnownedCourses}=require(root+'utils/courseOwnership.js');
const ctl=require(root+'controllers/teacherController.js');
const {protect}=require(root+'middleware/authMiddleware.js');
const jwt=require('jsonwebtoken');
const call=async(fn,req)=>{let out;const res={status(c){this.code=c;return this;},json(b){out={code:this.code||200,body:b};return this;}};await fn(req,res);return out;};
const as=(id)=>({user:users.find(u=>u._id===id)});
let fail=0;const ok=(c,m)=>{console.log((c?'ok  : ':'FAIL: ')+m);if(!c)fail=1;};
const snap=(x)=>JSON.stringify(x);
const stripOwner=(cs)=>cs.map(c=>{const {instructorId,...r}=c;return r;});

(async()=>{
 // ===== 0. static checks
 const model=require('fs').readFileSync(root+'models/Course.js','utf8');
 ok(/instructorId:\s*\{[^}]*ref:\s*'User'/s.test(model)&&/index\(\{\s*instructorId:\s*1\s*\}\)/.test(model)&&/instructor:\s*\{/.test(model),'Course model: instructorId references User (indexed); the display-name `instructor` field is kept');
 ok(/status:\s*\{[^}]*enum:\s*\['published',\s*'draft'\][^}]*default:\s*'published'/s.test(model),"Course model: new `status` field (published|draft) defaults to 'published', so existing courses are unaffected");

 // ===== 1. migration
 const before={courses:snap(stripOwner(courses)),enrollments:snap(enrollments),quizzes:snap(quizzes),attempts:snap(attempts),ids:snap(courses.map(c=>[c._id,c.slug,c.chapters.map(x=>x._id)]))};
 let r=await assignUnownedCourses('missing@school.edu');ok(r.status==='no_teacher'&&courses.every(c=>c.instructorId==null),'migration: unknown email -> no_teacher, nothing changed');
 r=await assignUnownedCourses('mia@x.com');ok(r.status==='not_teacher'&&courses.every(c=>c.instructorId==null),'migration: a STUDENT email -> refused, nothing changed');
 r=await assignUnownedCourses('not-an-email');ok(r.status==='invalid_email','migration: invalid email -> invalid_email');
 r=await assignUnownedCourses('  Teacher1@School.EDU ',{dryRun:true});
 ok(r.status==='dry_run'&&r.unownedSlugs.join()==='mongodb-fundamentals,javascript-essentials,python-programming,data-structures'&&r.total===4&&r.unowned===4&&r.alreadyMine===0&&courses.every(c=>c.instructorId==null)&&!calls.some(c=>c[0]==='updateMany'),'dry run: reports 4 unowned, writes nothing (email trimmed + case-insensitive)');
 r=await assignUnownedCourses('Teacher1@School.EDU');
 ok(r.status==='assigned'&&r.assigned===4&&courses.every(c=>c.instructorId==='t1'),'migration run 1: all 4 courses assigned to teacher 1');
 const um=calls.filter(c=>c[0]==='updateMany');
 ok(um.length===1&&snap(um[0][1])===snap({instructorId:null})&&snap(um[0][2])===snap({$set:{instructorId:'t1'}}),'the ONLY write is one updateMany({instructorId:null}, {$set:{instructorId}}), so no other field can change');
 ok(!calls.some(c=>['deleteMany','create','insertMany'].includes(c[0])),'no delete / create / insert calls were made');
 ok(snap(stripOwner(courses))===before.courses&&snap(courses.map(c=>[c._id,c.slug,c.chapters.map(x=>x._id)]))===before.ids,'course ids, slugs, chapter ids and every other field are identical after migration');
 ok(snap(enrollments)===before.enrollments&&snap(quizzes)===before.quizzes&&snap(attempts)===before.attempts,'enrollments (incl. completed chapters), quizzes and quiz attempts are untouched');
 r=await assignUnownedCourses('teacher1@school.edu');ok(r.status==='assigned'&&r.assigned===0&&r.alreadyMine===4&&calls.filter(c=>c[0]==='updateMany').length===1,'migration run 2: assigns 0, issues no further writes (repeatable)');
 // another teacher's course is never stolen by a later run
 courses.push(mkCourse(5,'teacher2-course',2,{instructorId:'t2'}));courses.push(mkCourse(6,'orphan-course',1));
 enroll('s4',5,10);enroll('s1',5,11);
 r=await assignUnownedCourses('teacher1@school.edu');
 ok(r.ownedByOthersList.length===1&&r.ownedByOthersList[0].slug==='teacher2-course'&&r.ownedByOthersList[0].ownerId==='t2','migration REPORTS the course owned by another teacher (slug, title, owner id)');
 ok(r.assigned===1&&r.ownedByOthers===1&&courses.find(c=>c.slug==='teacher2-course').instructorId==='t2'&&courses.find(c=>c.slug==='orphan-course').instructorId==='t1','later run: picks up only the new unowned course; teacher 2\'s course is NOT reassigned');
 courses.pop(); // remove the orphan again to keep the counts below simple
 // seeding again must not erase ownership (it only sets fields from courses.json)
 ok(!/instructorId/.test(require('fs').readFileSync(root+'seed/courses.json','utf8')),'seed data has no instructorId, so re-running seed:courses cannot overwrite ownership');

 // ===== 2. teacher stats / courses: ownership + counts
 const manualCount=(courseNums)=>enrollments.filter(e=>courseNums.map(n=>hex(n)).includes(e.courseId)).length;
 let st=await call(ctl.getStats,as('t1')),cs=await call(ctl.getMyCourses,as('t1'));
 ok(st.code===200&&cs.code===200,'teacher 1: stats and courses respond 200');
 ok(cs.body.count===4&&cs.body.courses.map(c=>c.slug).join()==='mongodb-fundamentals,javascript-essentials,python-programming,data-structures','teacher 1 sees exactly their 4 courses, in order');
 ok(st.body.stats.totalCourses===4&&st.body.stats.publishedCourses===4&&st.body.stats.draftCourses===0,'totalCourses = 4; published 4, drafts 0 (courses with no status count as published)');
 ok(st.body.stats.totalEnrollments===manualCount([1,2,3,4])&&st.body.stats.totalEnrollments===5,'totalEnrollments (5) equals the number of enrollment records on teacher 1\'s courses');
 ok(cs.body.courses.map(c=>c.enrollmentCount).join()==='2,1,2,0'&&cs.body.courses.reduce((s,c)=>s+c.enrollmentCount,0)===st.body.stats.totalEnrollments,'per-course counts 2,1,2,0 match the records and add up to the total (no double counting)');
 ok(st.body.stats.totalStudents===3,'totalStudents = 3: Mia and Riya are each in two courses but counted once as students');
 ok(!JSON.stringify([st.body,cs.body]).includes('teacher2-course')&&!JSON.stringify(st.body).includes('Only-T2-Student'),"teacher 1's responses contain nothing of teacher 2 (course, or a student enrolled only there)");
 ok(!JSON.stringify([st.body,cs.body]).match(/password|HASH|@x\.com|email/i),'no password hashes and no student emails anywhere in the responses');
 ok(cs.body.courses.every(c=>Object.keys(c).sort().join()==='category,chapterCount,createdAt,difficulty,enrollmentCount,id,slug,status,title')&&cs.body.courses.every(c=>c.status==='published'),'each course has exactly the expected fields incl. status (no instructorId / enrollments list)');
 const rec=st.body.recentEnrollments;
 ok(rec.length===5&&rec.map(x=>x.studentName+'>'+x.courseSlug).join()==='Riya>python-programming,Noor>python-programming,Riya>mongodb-fundamentals,Mia>javascript-essentials,Mia>mongodb-fundamentals','recent activity: newest first, names + course only');
 ok(rec.every(x=>Object.keys(x).sort().join()==='courseSlug,courseTitle,enrolledAt,id,studentName'),'recent activity items expose only id, studentName, course title/slug, date');

 // teacher 2
 st=await call(ctl.getStats,as('t2'));cs=await call(ctl.getMyCourses,as('t2'));
 ok(cs.body.count===1&&cs.body.courses[0].slug==='teacher2-course'&&cs.body.courses[0].enrollmentCount===2&&cs.body.courses[0].chapterCount===2,'teacher 2 sees only their own course with its own count (2)');
 ok(st.body.stats.totalCourses===1&&st.body.stats.totalEnrollments===2&&st.body.stats.totalStudents===2&&st.body.recentEnrollments.length===2,'teacher 2 stats: 1 course, 2 enrollments, 2 students (independent of teacher 1)');
 ok(!JSON.stringify([st.body,cs.body]).match(/mongodb-fundamentals|python-programming|Noor|"Riya"/),"teacher 2's responses contain none of teacher 1's courses or students (Riya/Noor)");
 ok(st.body.recentEnrollments.some(x=>x.studentName==='Mia')&&cs.body.courses[0].enrollmentCount===2,'a student enrolled with BOTH teachers shows up for each, only for that teacher\'s course');

 // teacher with no courses
 st=await call(ctl.getStats,as('t3'));cs=await call(ctl.getMyCourses,as('t3'));
 ok(st.code===200&&JSON.stringify(st.body)===JSON.stringify({stats:{totalCourses:0,publishedCourses:0,draftCourses:0,totalEnrollments:0,totalStudents:0},recentEnrollments:[]}),'teacher with no courses: zeros and an empty recent list');
 ok(cs.code===200&&cs.body.count===0&&cs.body.courses.length===0,'teacher with no courses: empty course list');
 // a course with zero enrollments / zero chapters does not break anything
 courses.push(mkCourse(7,'zero-course',0,{instructorId:'t3'}));
 st=await call(ctl.getStats,as('t3'));cs=await call(ctl.getMyCourses,as('t3'));
 ok(st.body.stats.totalCourses===1&&st.body.stats.totalEnrollments===0&&st.body.stats.totalStudents===0&&cs.body.courses[0].enrollmentCount===0&&cs.body.courses[0].chapterCount===0,'owned course with 0 enrollments and 0 chapters -> zeros, no errors');
 // recent list capped at 10
 for(let i=0;i<14;i++){enroll('s'+(1+i%4),4,20+i);}
 st=await call(ctl.getStats,as('t1'));ok(st.body.recentEnrollments.length===10,'recent activity is capped at 10 items');
 const t1total=enrollments.filter(e=>['1','2','3','4'].map(n=>hex(n)).includes(e.courseId)).length;
 ok(st.body.stats.totalEnrollments===t1total,`after 14 more enrollments the total still equals the records (${t1total})`);

 // ----- status counts
 courses.find(c=>c.slug==='data-structures').status='draft';courses.find(c=>c.slug==='python-programming').status='published';
 st=await call(ctl.getStats,as('t1'));cs=await call(ctl.getMyCourses,as('t1'));
 ok(st.body.stats.totalCourses===4&&st.body.stats.publishedCourses===3&&st.body.stats.draftCourses===1&&st.body.stats.publishedCourses+st.body.stats.draftCourses===st.body.stats.totalCourses,'one course set to draft -> published 3, drafts 1, and they add up to the total');
 ok(cs.body.courses.map(c=>c.status).join()==='published,published,published,draft','per-course status: published x3, draft for data-structures');
 delete courses.find(c=>c.slug==='data-structures').status;
 // ----- a teacher cannot choose another teacher through the request
 let tamper=await call(ctl.getStats,{...as('t1'),query:{teacherId:'t2',instructorId:'t2'},params:{teacherId:'t2'},body:{teacherId:'t2',instructorId:'t2'}});
 let tamperC=await call(ctl.getMyCourses,{...as('t1'),query:{teacherId:'t2'},params:{id:'t2'},body:{instructorId:'t2'}});
 ok(tamper.body.stats.totalCourses===4&&!JSON.stringify([tamper.body,tamperC.body]).includes('teacher2-course'),'teacherId / instructorId in the query, URL params or body is ignored: teacher 1 still gets only teacher 1 data');
 ok(!/req\.(query|params|body)|=\s*req\s*;|\}\s*=\s*req\b(?!\.user)/.test(require('fs').readFileSync(root+'controllers/teacherController.js','utf8').replace(/\/\/.*$/gm,'')),'teacherController never reads req.query / req.params / req.body (ownership comes only from req.user)');
 // ----- database errors
 failNext=true;let dbErr=await call(ctl.getStats,as('t1'));
 ok(dbErr.code===500&&dbErr.body.message==='Server error. Please try again.'&&!JSON.stringify(dbErr.body).includes('boom'),'database error on /stats -> 500 with a generic message (no internal detail leaked)');
 failNext=true;dbErr=await call(ctl.getMyCourses,as('t1'));ok(dbErr.code===500&&!JSON.stringify(dbErr.body).includes('boom'),'database error on /courses -> 500, nothing leaked');

 // ===== 3. authorization on the routes
 const router=require(root+'routes/teacherRoutes.js');const use=router.calls.find(c=>c[0]==='USE')[2];
 const chain=async(handlers,token)=>{const req={headers:token?{authorization:'Bearer '+token}:{}};let out=null;const res={status(c){this.code=c;return this;},json(b){out={code:this.code||200,body:b};return this;}};
   for(const h of handlers){let nx=false;await h(req,res,()=>{nx=true;});if(!nx)return out;}return out;};
 const route=(p)=>router.calls.find(c=>c[0]==='GET'&&c[1]===p)[2];
 const tokFor=(id)=>jwt.sign({id},'test-secret');
 for(const p of ['/stats','/courses','/dashboard']){
   let o=await chain([...use,...route(p)],null);ok(o.code===401,`GET /api/teacher${p}: no token -> 401`);
   o=await chain([...use,...route(p)],'garbage');ok(o.code===401,`GET /api/teacher${p}: bad token -> 401`);
   o=await chain([...use,...route(p)],tokFor('s1'));ok(o.code===403,`GET /api/teacher${p}: STUDENT token -> 403`);
   o=await chain([...use,...route(p)],tokFor('t1'));ok(o.code===200,`GET /api/teacher${p}: teacher token -> 200`);
 }
 const forged=jwt.sign({id:'s1',role:'teacher'},'test-secret');let o=await chain([...use,...route('/stats')],forged);ok(o.code===403,'student token CLAIMING role=teacher -> still 403 (role is read from the database)');
 o=await chain([...use,...route('/stats')],tokFor('t2'));ok(o.body.stats.totalCourses===1,'the data returned follows the TOKEN\'s teacher: teacher 2 token -> teacher 2 data');
 o=await chain([...use,...route('/dashboard')],tokFor('t1'));ok(o.body.message==='Teacher area'&&o.body.teacher.role==='teacher'&&!JSON.stringify(o.body).includes('HASH'),'/api/teacher/dashboard unchanged from Stage 8.1');

 // ===== 4. student-facing course format unchanged
 const {shapeCourse}=require(root+'utils/courseHelpers.js');
 courses[0].instructorId='OWNER-ID-XYZ';
 const shaped=shapeCourse(courses[0],{full:true});
 ok(Object.keys(shaped).sort().join()==='category,chapters,createdAt,description,difficulty,id,instructor,slug,title'&&!JSON.stringify(shaped).includes('instructorId')&&!JSON.stringify(shaped).includes('OWNER-ID-XYZ'),'student course response has exactly the same fields as before; the owner id is not exposed');
 process.exit(fail);
})();
