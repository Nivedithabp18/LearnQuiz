require('./helpers/setup');
const root=require('path').join(__dirname,'..')+require('path').sep;
process.env.JWT_SECRET='test-secret';
const inject=(f,e)=>{const k=require.resolve(root+f);require.cache[k]={id:k,filename:k,loaded:true,exports:e};};
const hex=(n)=>String(n).padStart(24,'0');const S=String;
const snap=(x)=>JSON.stringify(x);

// ---------------- in-memory database ----------------
const users=[
 {_id:'t1',name:'Ms Rao',email:'t1@school.edu',role:'teacher',password:'HASH1'},
 {_id:'t2',name:'Mr Khan',email:'t2@school.edu',role:'teacher',password:'HASH2'},
 {_id:'s1',name:'Mia',email:'mia@x.com',role:'student',password:'H'},
 {_id:'s2',name:'Riya',email:'riya@x.com',role:'student',password:'H'},
 {_id:'s3',name:'Noor',email:'noor@x.com',role:'student',password:'H'}];
const mkCourse=(n,slug,extra={})=>({_id:hex(n),slug,title:slug.replace(/-/g,' ').toUpperCase(),description:'Seeded description text',category:'Programming',difficulty:'Beginner',instructor:'Dr Seed',createdAt:new Date(2026,0,n),
  chapters:Array.from({length:3},(_,i)=>({_id:hex(n*100+i+1),title:'Ch'+i,summary:'s',body:['text'],points:['p'],code:''})),...extra});
const courses=[mkCourse(1,'mongodb-fundamentals',{instructorId:'t1'}),mkCourse(2,'python-programming',{instructorId:'t1'}),mkCourse(3,'legacy-unowned')];
const enrollments=[
 {_id:'e1',userId:'s1',courseId:hex(2),progress:33,completed:false,completedChapters:[hex(201)],enrolledAt:new Date(2026,5,1,0,1)},
 {_id:'e2',userId:'s2',courseId:hex(2),progress:0,completed:false,completedChapters:[],enrolledAt:new Date(2026,5,1,0,2)}];
const quizzes=[{_id:hex(500),courseId:hex(2),title:'Python Quiz',duration:5,passMark:50,questions:[{_id:hex(600),questionText:'Q',options:['a','b','c','d'],correctAnswer:1}]}];
const attempts=[{_id:hex(900),userId:'s1',quizId:hex(500),courseId:hex(2),score:1,percentage:100,passed:true}];

const calls=[];let failNext=false,raceOnce=false,beforeUpdateHook=null,idc=1000;
const matches=(doc,f)=>Object.entries(f).every(([k,v])=>{
  if(v&&typeof v==='object'&&'$ne' in v)return S(doc[k])!==S(v.$ne);
  if(v&&typeof v==='object'&&'$in' in v)return v.$in.map(S).includes(S(doc[k]));
  if(v===null)return doc[k]==null;
  return S(doc[k])===S(v);});
const dup=()=>{const e=new Error('E11000 duplicate key');e.code=11000;return e;};
inject('models/User.js',{findById:async(id)=>{const u=users.find(x=>x._id===id);if(!u)return null;const {password,...r}=u;return r;}});
inject('models/Course.js',{
  find:(f={})=>{if(failNext){failNext=false;throw new Error('boom: internal secret detail');}
    const rows=()=>courses.filter(c=>matches(c,f));
    const ch={sort:async()=>rows().sort((a,b)=>a.createdAt-b.createdAt||(a._id<b._id?-1:1)),select(){return ch;},then(res,rej){return Promise.resolve(rows()).then(res,rej);}};return ch;},
  findOne:async(f)=>courses.find(c=>matches(c,f))||null,
  findById:async(id)=>courses.find(c=>c._id===id)||null,
  create:async(d)=>{calls.push(['create',d]);
    if(raceOnce){raceOnce=false;courses.push({_id:hex(++idc),createdAt:new Date(),chapters:[],title:'Competing',description:'x'.repeat(12),category:'c',difficulty:'Beginner',instructor:'i',instructorId:'t2',slug:d.slug});throw dup();}
    if(courses.some(c=>c.slug===d.slug))throw dup();
    const doc={_id:hex(++idc),createdAt:new Date(2026,1,1,0,0,idc),...d};if(!doc.chapters)doc.chapters=[];courses.push(doc);return doc;},
  findOneAndUpdate:async(f,u,o)=>{calls.push(['findOneAndUpdate',f,u,o]);if(beforeUpdateHook){const h=beforeUpdateHook;beforeUpdateHook=null;h();}
    const doc=courses.find(c=>matches(c,f));if(!doc)return null;Object.assign(doc,u.$set);return doc;}});
inject('models/Quiz.js',{findOne:async({courseId})=>quizzes.find(q=>q.courseId===courseId)||null,findById:async(id)=>quizzes.find(q=>q._id===id)||null});
inject('models/QuizAttempt.js',{});
inject('models/Enrollment.js',{
  countDocuments:async(f)=>enrollments.filter(e=>matches(e,f)).length,
  findOne:async(f)=>enrollments.find(e=>matches(e,f))||null,
  create:async(d)=>{const e={_id:'e'+(enrollments.length+1),progress:0,completed:false,completedChapters:[],enrolledAt:new Date(),...d};enrollments.push(e);return e;},
  aggregate:async(p)=>{const ids=p[0].$match.courseId.$in.map(S);const m=new Map();enrollments.filter(e=>ids.includes(S(e.courseId))).forEach(e=>m.set(e.courseId,(m.get(e.courseId)||0)+1));return[...m].map(([k,c])=>({_id:k,count:c}));},
  distinct:async(f,q)=>[...new Set(enrollments.filter(e=>matches(e,q)).map(e=>e[f]))],
  find:(f)=>{let rows=enrollments.filter(e=>matches(e,f)).map(e=>({...e}));const pops=[];
    const ch={sort(s){const [k,d]=Object.entries(s)[0];rows.sort((a,b)=>(a[k]-b[k])*d);return ch;},limit(n){rows=rows.slice(0,n);return ch;},populate(p,sel){pops.push([p,sel]);return ch;},
      then(res,rej){const out=rows.map(r=>{pops.forEach(([p,sel])=>{const src=p==='userId'?users:courses;const d=src.find(x=>S(x._id)===S(r[p]));if(!d){r[p]=null;return;}if(!sel){r[p]=d;return;}const keep=['_id',...sel.split(' ')],pk={};keep.forEach(k=>{if(k in d)pk[k]=d[k];});r[p]=pk;});return r;});return Promise.resolve(out).then(res,rej);}};return ch;}});

const tc=require(root+'controllers/teacherCourseController.js');
const tctl=require(root+'controllers/teacherController.js');
const cc=require(root+'controllers/courseController.js');
const ec=require(root+'controllers/enrollmentController.js');
const lc=require(root+'controllers/learningController.js');
const {protect}=require(root+'middleware/authMiddleware.js');
const jwt=require('jsonwebtoken');
const {slugify}=require(root+'utils/slug.js');
const call=async(fn,req)=>{let out;const res={status(c){this.code=c;return this;},json(b){out={code:this.code||200,body:b};return this;}};await fn(req,res);return out;};
let fail=0;const ok=(c,m)=>{console.log((c?'ok  : ':'FAIL: ')+m);if(!c)fail=1;};
const U=(id)=>({user:users.find(u=>u._id===id)});
const create=(id,body)=>call(tc.createCourse,{...U(id),body});
const edit=(id,ref,body)=>call(tc.updateCourse,{...U(id),params:{courseId:ref},body});
const status=(id,ref,body)=>call(tc.setCourseStatus,{...U(id),params:{courseId:ref},body});
const getOwn=(id,ref)=>call(tc.getOwnedCourse,{...U(id),params:{courseId:ref}});
const pub=()=>call(cc.getCourses,{});
const valid={title:'Intro to Algorithms',description:'A friendly first course on algorithms.',category:'Computer Science'};

(async()=>{
 // ---- baseline snapshot of everything that already existed
 const base={courses:snap(courses),enrollments:snap(enrollments),quizzes:snap(quizzes),attempts:snap(attempts)};

 // ===== A. wiring + authorization on every new endpoint
 const router=require(root+'routes/teacherRoutes.js');const use=router.calls.find(c=>c[0]==='USE')[2];
 const route=(m,p)=>{const c=router.calls.find(x=>x[0]===m&&x[1]===p);return c&&c[2];};
 const table=[['POST','/courses',tc.createCourse],['GET','/courses/:courseId',tc.getOwnedCourse],['PATCH','/courses/:courseId',tc.updateCourse],['PATCH','/courses/:courseId/status',tc.setCourseStatus]];
 ok(use[0]===protect&&typeof use[1]==='function'&&table.every(([m,p,h])=>route(m,p)&&route(m,p)[0]===h),'all 4 new routes are registered after protect + requireRole(teacher)');
 const chain=async(handlers,token,extra={})=>{const req={headers:token?{authorization:'Bearer '+token}:{},params:{courseId:'python-programming'},body:{...valid},...extra};let out=null;const res={status(c){this.code=c;return this;},json(b){out={code:this.code||200,body:b};return this;}};
   for(const h of handlers){let nx=false;await h(req,res,()=>{nx=true;});if(!nx)return out;}return out;};
 const tok=(id)=>jwt.sign({id},'test-secret');
 const before=courses.length;
 for(const [m,p] of table){const h=[...use,...route(m,p)];
   const label=`${m} /api/teacher${p}`;
   let o=await chain(h,null);ok(o.code===401,`${label}: no token -> 401`);
   o=await chain(h,tok('s1'));ok(o.code===403,`${label}: STUDENT token -> 403`);
   o=await chain(h,jwt.sign({id:'s1',role:'teacher'},'test-secret'));ok(o.code===403,`${label}: student token claiming role=teacher -> 403`);}
 ok(courses.length===before&&snap(courses)===base.courses,'none of those unauthorized requests created or changed anything');

 // ===== B. create
 let r=await create('t1',{...valid});
 const c1=courses.find(c=>c.title==='Intro to Algorithms');
 ok(r.code===201&&r.body.course.status==='draft'&&r.body.course.slug==='intro-to-algorithms'&&r.body.course.chapterCount===0&&r.body.course.enrollmentCount===0,'create: 201, defaults to draft, slug generated from the title, no chapters');
 ok(c1.instructorId==='t1'&&c1.instructor==='Ms Rao'&&c1.difficulty==='Beginner','owner is the logged-in teacher (from the token); instructor name defaults to their name; difficulty defaults to Beginner');
 ok(!JSON.stringify(r.body).includes('instructorId')&&!JSON.stringify(r.body).includes('t1')&&!JSON.stringify(r.body).match(/password|HASH/),'response does not expose the owner id or any password data');
 // mass-assignment attempt
 r=await create('t1',{title:'Hack Attempt Course',description:'Trying to set protected fields.',category:'Security',instructorId:'t2',slug:'hacked-slug',_id:hex(1),chapters:[{title:'x'}],createdAt:'2000-01-01',status:'draft',role:'teacher'});
 const hacked=courses.find(c=>c.title==='Hack Attempt Course');
 ok(r.code===201&&hacked.instructorId==='t1'&&hacked.slug==='hack-attempt-course'&&hacked._id!==hex(1)&&hacked.chapters.length===0&&hacked.createdAt.getFullYear()===2026,'a client-supplied instructorId / slug / _id / chapters / createdAt is ignored: owner is still the token teacher');
 ok(courses.find(c=>c._id===hex(1)).title==='MONGODB FUNDAMENTALS','the _id supplied in the body did not overwrite the existing course');
 // create as published
 r=await create('t1',{title:'Published From Start',description:'Created already published.',category:'Programming',difficulty:'Advanced',status:'published',instructor:'  Prof   Ada  '});
 ok(r.code===201&&r.body.course.status==='published'&&r.body.course.difficulty==='Advanced'&&r.body.course.instructor==='Prof Ada','create as published works; difficulty and instructor name saved (extra spaces collapsed)');
 // other teacher
 r=await create('t2',{...valid});
 ok(r.code===201&&r.body.course.slug==='intro-to-algorithms-2'&&courses.filter(c=>c.title==='Intro to Algorithms').length===2,"another teacher may use the same title; the slug stays unique ('-2')");
 ok(courses.find(c=>c.slug==='intro-to-algorithms-2').instructorId==='t2','... and that course belongs to teacher 2');
 // duplicate title
 const n0=courses.length;
 r=await create('t1',{...valid,title:'  intro  TO algorithms '});
 ok(r.code===409&&r.body.errors.title&&courses.length===n0,'same teacher, same title (case/spacing ignored) -> 409, no duplicate stored');
 // validation
 const bad=[
  ['missing everything',{}],['title missing',{description:valid.description,category:'c1'}],['description missing',{title:'Valid title',category:'cat'}],['category missing',{title:'Valid title',description:valid.description}],
  ['title too short',{...valid,title:'ab'}],['title too long',{...valid,title:'x'.repeat(121)}],['title whitespace only',{...valid,title:'    '}],
  ['description too short',{...valid,description:'too short'}],['description too long',{...valid,description:'x'.repeat(2001)}],
  ['category too long',{...valid,category:'x'.repeat(61)}],['difficulty invalid',{...valid,difficulty:'Expert'}],['status invalid',{...valid,status:'archived'}],
  ['title is a number',{...valid,title:123}],['title is an object',{...valid,title:{$ne:'x'}}],['title is an array',{...valid,title:['a','b','c']}],
  ['description is a number',{...valid,description:1234567890123}],['control character in title',{...valid,title:'Bad\u0000Title'}],['instructor too short',{...valid,instructor:'x'}],
  ['body is an array',[valid]],['body is a string','title=x'],['body is null',null],['body missing',undefined]];
 for(const [label,body] of bad){const before=courses.length;const o=await create('t1',body);
   ok(o.code===400&&o.body.errors&&Object.keys(o.body.errors).length>0&&courses.length===before,`invalid: ${label} -> 400 with field errors, nothing stored`);}
 r=await create('t1',{});ok(r.body.errors.title&&r.body.errors.description&&r.body.errors.category,'missing fields: an error message for each of title, description, category');
 // slug rules
 ok(slugify('Intro to C++!')==='intro-to-c'&&slugify('Café Basics')==='cafe-basics'&&slugify('!!!')==='course'&&slugify('aaaaaaaaaaaaaaaaaaaaaaaa')==='aaaaaaaaaaaaaaaaaaaaaaaa-course'&&slugify('  Hello   World  ')==='hello-world'&&slugify('x'.repeat(100)).length<=60,'slug rules: lowercase-dashes, accents removed, empty -> "course", 24-hex look-alike avoided, max 60');
 r=await create('t2',{title:'Python Programming',description:'Another take on Python.',category:'Programming'});
 ok(r.body.course.slug==='python-programming-2'&&courses.find(c=>c._id===hex(2)).slug==='python-programming','slug collision with a seeded course -> "-2"; the seeded course is untouched');
 r=await create('t1',{title:'Python  Programming ',description:'Teacher 1 already owns the seeded one.',category:'x'+'y'});
 ok(r.code===409,"a title matching the teacher's own SEEDED course is also treated as a duplicate (409)");
 raceOnce=true;r=await create('t1',{title:'Race Condition Course',description:'Two requests at the same moment.',category:'Testing'});
 ok(r.code===201&&r.body.course.slug==='race-condition-course-2'&&courses.filter(c=>c.title==='Race Condition Course').length===1,'two creates racing for the same slug: the unique-index error is retried with the next free slug');
 failNext=true;r=await create('t1',{title:'Database Failure Course',description:'The database throws an error.',category:'Testing'});
 ok(r.code===500&&r.body.message==='Server error. Please try again.'&&!JSON.stringify(r.body).includes('boom'),'database error -> 500 with a generic message (nothing leaked)');

 // ===== C. view own course
 r=await getOwn('t1','intro-to-algorithms');
 ok(r.code===200&&r.body.course.description===valid.description&&r.body.course.status==='draft'&&Array.isArray(r.body.course.chapters),'teacher views their own course by slug (full details)');
 r=await getOwn('t1',c1._id);ok(r.code===200&&r.body.course.slug==='intro-to-algorithms','... and by MongoDB id');
 r=await getOwn('t1','python-programming');ok(r.code===200&&r.body.course.chapterCount===3&&r.body.course.enrollmentCount===2&&r.body.course.chapters[0].id===hex(201)&&!JSON.stringify(r.body.course.chapters).match(/"body"|"code"|"points"/)&&Object.keys(r.body.course.chapters[0]).sort().join()==='id,summary,title','seeded course: 3 chapters (titles only, no lesson text) and enrollmentCount 2 from the enrollments');
 r=await getOwn('t2','intro-to-algorithms');ok(r.code===404&&r.body.message==='Course not found','teacher 2 asking for teacher 1\'s course -> 404 (existence not revealed)');
 r=await getOwn('t2',c1._id);ok(r.code===404,'... also by MongoDB id');
 r=await getOwn('t1','legacy-unowned');ok(r.code===404,'a course with no owner is not available to any teacher');
 r=await getOwn('t1','no-such-course');ok(r.code===404,'unknown course -> 404');
 for(const bad of ['bad id!','a/b','$ne','','x'.repeat(101)]){r=await getOwn('t1',bad);ok(r.code===400&&r.body.message==='Invalid course id',`invalid course id ${JSON.stringify(bad.slice(0,12))} -> 400`);}

 // ===== D. edit
 const idsBefore=snap(courses.find(c=>c._id===hex(2)).chapters.map(x=>x._id));
 const seededBefore=snap(courses.find(c=>c._id===hex(2)));
 const countBefore=courses.length;
 r=await edit('t1','intro-to-algorithms',{title:'Algorithms Made Easy',description:'Rewritten description of the course.',category:'Computer Science',difficulty:'Intermediate',instructor:'Ms R. Rao'});
 const edited=courses.find(c=>c._id===c1._id);
 ok(r.code===200&&edited.title==='Algorithms Made Easy'&&edited.difficulty==='Intermediate'&&edited.instructor==='Ms R. Rao'&&edited.description==='Rewritten description of the course.','teacher edits their own course: all five fields updated');
 ok(edited._id===c1._id&&edited.slug==='intro-to-algorithms'&&edited.instructorId==='t1'&&edited.status==='draft'&&courses.length===countBefore,'same _id, slug UNCHANGED by a title edit, same owner, same status, no new course created');
 r=await edit('t1','intro-to-algorithms',{description:'Only the description changes this time.'});
 ok(r.code===200&&edited.description==='Only the description changes this time.'&&edited.title==='Algorithms Made Easy','partial edit changes only the fields sent');
 // forbidden fields
 const forb={instructorId:'t2',slug:'stolen',status:'published',chapters:[],_id:hex(77),createdAt:'1999-01-01',enrollments:[],title:'Title Plus Forbidden'};
 r=await edit('t1','intro-to-algorithms',forb);
 ok(r.code===200&&edited.title==='Title Plus Forbidden'&&edited.instructorId==='t1'&&edited.slug==='intro-to-algorithms'&&edited.status==='draft'&&edited._id===c1._id&&edited.createdAt.getFullYear()===2026,'instructorId / slug / status / chapters / _id / createdAt in an edit are ignored; only the allowed field changed');
 const fou=calls.filter(c=>c[0]==='findOneAndUpdate').pop();
 ok(Object.keys(fou[2].$set).join()==='title'&&fou[1].instructorId==='t1'&&fou[3].runValidators===true,"the database write sets ONLY the allowed field, is filtered by the logged-in teacher's id, and runs schema validation");
 r=await edit('t1','intro-to-algorithms',{instructorId:'t2',slug:'x',status:'published'});ok(r.code===400&&/No changes/.test(r.body.message)&&edited.slug==='intro-to-algorithms'&&edited.instructorId==='t1','a body with only forbidden fields -> 400 "No changes", nothing changed');
 r=await edit('t1','intro-to-algorithms',{});ok(r.code===400,'empty edit -> 400');
 for(const [label,body] of [['title too short',{title:'ab'}],['invalid difficulty',{difficulty:'Hard'}],['description too short',{description:'short'}],['title not text',{title:5}],['blank category',{category:'   '}]]){
   const o=await edit('t1','intro-to-algorithms',body);ok(o.code===400&&edited.title==='Title Plus Forbidden',`edit invalid: ${label} -> 400, course unchanged`);}
 // duplicate title among own courses
 r=await edit('t1','intro-to-algorithms',{title:'PYTHON programming'});ok(r.code===409&&edited.title==='Title Plus Forbidden','editing to the title of another of my courses (case-insensitive) -> 409');
 r=await edit('t1','intro-to-algorithms',{title:'title plus forbidden'});ok(r.code===200,'changing only the capitalisation of my own title is fine');
 r=await edit('t1','intro-to-algorithms',{title:valid.title});ok(r.code===200,'title restored');
 // ownership
 const doc0=snap(edited);
 for(const ref of ['intro-to-algorithms',c1._id]){r=await edit('t2',ref,{title:'Taken Over By Teacher 2',description:'Not allowed to edit this.'});ok(r.code===404&&snap(edited)===doc0,`teacher 2 cannot edit teacher 1's course (${ref.length===24?'by id':'by slug'}) -> 404, document unchanged`);}
 r=await edit('t2','python-programming',{title:'Stolen Seeded Course'});ok(r.code===404&&snap(courses.find(c=>c._id===hex(2)))===seededBefore,"teacher 2 cannot edit teacher 1's seeded course either");
 r=await edit('t1','legacy-unowned',{title:'Claiming Unowned'});ok(r.code===404&&courses.find(c=>c._id===hex(3)).instructorId===undefined,'a teacher cannot claim an unowned course by editing it');
 r=await edit('t1','bad id!',{title:'Valid New Title'});ok(r.code===400,'edit with malformed id -> 400');
 r=await edit('t1','no-such-course',{title:'Valid New Title'});ok(r.code===404,'edit unknown course -> 404');
 // ownership checked again at write time
 beforeUpdateHook=()=>{edited.instructorId='t2';};
 r=await edit('t1','intro-to-algorithms',{title:'Raced Edit Attempt'});
 ok(r.code===404&&edited.title===valid.title,'if the owner changes between the check and the write, the write still fails (owner is part of the update filter)');
 edited.instructorId='t1';
 // chapters / enrollments / quizzes untouched
 r=await edit('t1','python-programming',{description:'Updated description for the seeded course.',difficulty:'Intermediate'});
 const seeded=courses.find(c=>c._id===hex(2));
 ok(r.code===200&&seeded.difficulty==='Intermediate'&&snap(seeded.chapters.map(x=>x._id))===idsBefore&&seeded.slug==='python-programming'&&seeded._id===hex(2),'editing a SEEDED course keeps its _id, slug and every chapter _id');
 ok(snap(enrollments)===base.enrollments&&snap(quizzes)===base.quizzes&&snap(attempts)===base.attempts,'enrollments (with completed chapters), quizzes and quiz attempts are byte-for-byte unchanged');

 // ===== E. publish / unpublish + student visibility
 let list=await pub();
 ok(!list.body.courses.some(c=>c.slug==='intro-to-algorithms'),'a draft is NOT in the public catalogue');
 r=await call(cc.getCourseById,{params:{id:'intro-to-algorithms'}});ok(r.code===404,'a draft is NOT available from the public course page');
 r=await call(ec.enrollInCourse,{...U('s3'),params:{courseId:'intro-to-algorithms'}});ok(r.code===404&&!enrollments.some(e=>e.userId==='s3'),'a draft cannot be newly enrolled in');
 r=await status('t1','intro-to-algorithms',{status:'published'});
 ok(r.code===200&&r.body.course.status==='published'&&r.body.message==='Course published'&&courses.find(c=>c._id===c1._id).status==='published','publish: status -> published');
 list=await pub();ok(list.body.courses.some(c=>c.slug==='intro-to-algorithms'),'after publishing, the course IS in the public catalogue');
 ok(!JSON.stringify(list.body).match(/instructorId|HASH/)&&Object.keys(list.body.courses[0]).sort().join()==='category,chapters,createdAt,description,difficulty,id,instructor,slug,title','public catalogue format unchanged (no owner id, no status field)');
 r=await call(cc.getCourseById,{params:{id:'intro-to-algorithms'}});ok(r.code===200&&r.body.course.title===valid.title,'the public course page now works');
 r=await call(ec.enrollInCourse,{...U('s3'),params:{courseId:'intro-to-algorithms'}});ok(r.code===201,'students can now enroll');
 r=await call(lc.getLearningCourse,{...U('s3'),params:{courseId:'intro-to-algorithms'}});ok(r.code===200&&r.body.course.chapters.length===0&&r.body.progress.percent===0&&r.body.progress.totalChapters===0,'a published course with no chapters opens for the student (0 chapters, 0%, no errors)');
 r=await status('t1','intro-to-algorithms',{status:'published'});ok(r.code===200&&r.body.course.status==='published','publishing again is harmless');
 r=await status('t1','intro-to-algorithms',{status:'draft'});
 ok(r.code===200&&r.body.course.status==='draft'&&r.body.message==='Course moved to drafts','unpublish: status -> draft');
 list=await pub();ok(!list.body.courses.some(c=>c.slug==='intro-to-algorithms'),'after unpublishing, it disappears from the public catalogue');
 r=await call(cc.getCourseById,{params:{id:'intro-to-algorithms'}});ok(r.code===404,'... and from the public course page');
 r=await call(ec.enrollInCourse,{...U('s2'),params:{courseId:'intro-to-algorithms'}});ok(r.code===404,'... and nobody new can enroll');
 r=await call(lc.getLearningCourse,{...U('s3'),params:{courseId:'intro-to-algorithms'}});ok(r.code===200,'the student who was ALREADY enrolled keeps access to learning after the course is unpublished');
 r=await call(lc.getCourseProgress,{...U('s3'),params:{courseId:'intro-to-algorithms'}});ok(r.code===200,'... and to their progress');
 r=await call(ec.checkEnrollment,{...U('s3'),params:{courseId:'intro-to-algorithms'}});ok(r.code===200&&r.body.enrolled===true,'... and the enrollment check still reports enrolled');
 r=await call(ec.getMyEnrollments,U('s3'));ok(r.body.enrollments.some(e=>e.course.slug==='intro-to-algorithms'),"... and it still appears in the student's enrolled courses");
 // status validation + ownership
 for(const [label,body] of [['archived',{status:'archived'}],['missing',{}],['null',{status:null}],['object',{status:{$ne:'draft'}}],['array',{status:['published']}],['empty body',undefined]]){
   const o=await status('t1','intro-to-algorithms',body);ok(o.code===400&&o.body.errors.status&&courses.find(c=>c._id===c1._id).status==='draft',`status ${label} -> 400, status unchanged`);}
 r=await status('t2','intro-to-algorithms',{status:'published'});ok(r.code===404&&courses.find(c=>c._id===c1._id).status==='draft','teacher 2 cannot publish teacher 1\'s course -> 404, still a draft');
 r=await status('t2','python-programming',{status:'draft'});ok(r.code===404&&(courses.find(c=>c._id===hex(2)).status||'published')==='published',"teacher 2 cannot unpublish teacher 1's seeded course");
 r=await status('t1','legacy-unowned',{status:'draft'});ok(r.code===404,'an unowned course cannot be published/unpublished by a teacher');
 r=await status('t1','bad id!',{status:'draft'});ok(r.code===400,'status change with malformed id -> 400');
 r=await status('t1','no-such-course',{status:'draft'});ok(r.code===404,'status change unknown course -> 404');
 const fou2=calls.filter(c=>c[0]==='findOneAndUpdate').pop();ok(fou2[1].instructorId==='t1'&&Object.keys(fou2[2].$set).join()==='status','status writes are filtered by owner and set only `status`');

 // ===== F. teacher lists + dashboard reflect the new courses
 r=await call(tctl.getMyCourses,U('t1'));
 ok(r.body.courses.some(c=>c.slug==='intro-to-algorithms'&&c.status==='draft')&&!r.body.courses.some(c=>c.slug==='intro-to-algorithms-2'),"teacher 1's list shows their new draft and none of teacher 2's courses");
 r=await call(tctl.getStats,U('t1'));ok(r.body.stats.totalCourses===courses.filter(c=>c.instructorId==='t1').length&&r.body.stats.draftCourses===courses.filter(c=>c.instructorId==='t1'&&c.status==='draft').length,'dashboard totals and draft count match the courses teacher 1 owns');
 r=await call(tctl.getStats,U('t2'));ok(r.body.stats.totalCourses===courses.filter(c=>c.instructorId==='t2').length,"teacher 2's dashboard counts only their own courses");

 // ===== G. everything that existed before is intact
 const nowIds=(c)=>c.chapters.map(x=>x._id).join();
 const orig=JSON.parse(base.courses);
 ok(['mongodb-fundamentals','legacy-unowned'].every(slug=>{const a=courses.find(c=>c.slug===slug),b=orig.find(c=>c.slug===slug);return nowIds(a)===b.chapters.map(x=>x._id).join()&&a.title===b.title&&a._id===b._id;}),'the other seeded courses are completely unchanged (ids, chapter ids, titles)');
 ok(orig.every(o=>courses.some(c=>c._id===o._id)),'no pre-existing course was removed or recreated');
 ok(snap(enrollments.slice(0,2))===JSON.stringify(JSON.parse(base.enrollments))&&snap(quizzes)===base.quizzes&&snap(attempts)===base.attempts,'the two pre-existing enrollments, the quiz and the quiz attempt are exactly as before');
 process.exit(fail);
})();
