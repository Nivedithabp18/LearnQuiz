require('./helpers/setup');
const root=require('path').join(__dirname,'..')+require('path').sep;
process.env.JWT_SECRET='test-secret';
const inject=(file,exp)=>{const k=require.resolve(root+file);require.cache[k]={id:k,filename:k,loaded:true,exports:exp};};

// ---- fake data
const hex=(n)=>String(n).padStart(24,'0');
const courses=[
 {_id:hex(1),slug:'python-programming',title:'Python',description:'d',category:'Programming',difficulty:'Beginner',instructor:'I',chapters:[{_id:'c1',title:'t',summary:'s',body:['b'],points:['p'],code:''}],createdAt:new Date()},
 {_id:hex(2),slug:'data-structures',title:'DS',description:'d',category:'CS',difficulty:'Intermediate',instructor:'I',chapters:[],createdAt:new Date()},
];
const users=[{_id:'u1',email:'a@x.com',role:'student'},{_id:'u2',email:'b@x.com',role:'student'},{_id:'t1',email:'t@x.com',role:'teacher'}];
inject('models/Quiz.js',{findOne:async()=>null});
inject('models/User.js',{findById:async(id)=>users.find(u=>u._id===id)||null});
inject('models/Course.js',{
  findById:async(id)=>courses.find(c=>c._id===id)||null,
  findOne:async({slug})=>courses.find(c=>c.slug===slug)||null});
const enrollments=[];let n=0;
inject('models/Enrollment.js',{
  findOne:async(q)=>enrollments.find(e=>e.userId===q.userId&&e.courseId===q.courseId)||null,
  create:async(d)=>{ if(enrollments.some(e=>e.userId===d.userId&&e.courseId===d.courseId)){const e=new Error('dup');e.code=11000;throw e;}
    const doc={_id:'e'+(++n),progress:0,completed:false,enrolledAt:new Date(2026,0,n),...d};enrollments.push(doc);return doc;},
  find:(q)=>{const rows=enrollments.filter(e=>e.userId===q.userId).map(e=>({...e}));
    const chain={populate(){rows.forEach(r=>{r.courseId=courses.find(c=>c._id===r.courseId)||null;});return chain;},
      sort:async()=>rows.sort((a,b)=>b.enrolledAt-a.enrolledAt)};return chain;}
});

const ctl=require(root+'controllers/enrollmentController.js');
const {protect}=require(root+'middleware/authMiddleware.js');
const jwt=require('jsonwebtoken');
const call=async(fn,req)=>{let out;const res={status(c){this.code=c;return this;},json(b){out={code:this.code||200,body:b};return this;}};await fn(req,res);return out;};
let fail=0;const ok=(c,m)=>{console.log((c?'ok  : ':'FAIL: ')+m);if(!c)fail=1;};
const as=(id)=>({user:users.find(u=>u._id===id)});

(async()=>{
 // route wiring: protect first, correct methods/paths
 const router=require(root+'routes/enrollmentRoutes.js');
 const calls=router.calls;
 ok(calls[0][0]==='USE'&&calls[0][2][0]===protect,'router.use(protect) is registered before any route');
 const has=(m,p,h)=>calls.some(c=>c[0]===m&&c[1]===p&&c[2][0]===h);
 ok(has('POST','/:courseId',ctl.enrollInCourse),'POST /:courseId -> enroll');
 ok(has('GET','/my',ctl.getMyEnrollments),'GET /my -> my enrollments');
 ok(has('GET','/check/:courseId',ctl.checkEnrollment),'GET /check/:courseId -> check');
 const srv=require('fs').readFileSync(root+'server.js','utf8');
 ok(srv.includes("app.use('/api/enrollment', enrollmentRoutes)"),'server mounts /api/enrollment');

 // protect middleware: unauthenticated requests never reach handlers
 const run=async(auth)=>{let next=false;const out=await call(async(rq,rs)=>{await protect(rq,rs,()=>{next=true;});},{headers:auth?{authorization:auth}:{}});return{out,next};};
 let p=await run(null);ok(p.out.code===401&&!p.next,'no token -> 401, handler not reached');
 p=await run('Bearer junk');ok(p.out.code===401&&!p.next,'bad token -> 401, handler not reached');
 p=await run('Bearer '+jwt.sign({id:'u1'},'test-secret'));ok(p.next,'valid token -> passes');

 // enroll
 let r=await call(ctl.enrollInCourse,{...as('u1'),params:{courseId:'python-programming'}});
 ok(r.code===201&&r.body.enrollment.course.slug==='python-programming'&&r.body.enrollment.enrolledAt&&!('userId' in r.body.enrollment),'enroll by slug -> 201 with course + enrolledAt');
 ok(enrollments.length===1&&enrollments[0].userId==='u1'&&enrollments[0].courseId===hex(1),'stored with student id + course ObjectId (not slug)');
 r=await call(ctl.enrollInCourse,{...as('u1'),params:{courseId:'python-programming'}});
 ok(r.code===409&&/already enrolled/.test(r.body.message),'duplicate enrollment (slug) -> 409');
 r=await call(ctl.enrollInCourse,{...as('u1'),params:{courseId:hex(1)}});
 ok(r.code===409,'duplicate enrollment (ObjectId form) -> 409');
 ok(enrollments.length===1,'still only one enrollment record');
 r=await call(ctl.enrollInCourse,{...as('u2'),params:{courseId:hex(1)}});ok(r.code===201,'a different student can enroll in the same course');
 r=await call(ctl.enrollInCourse,{...as('u1'),params:{courseId:'no-such-course'}});ok(r.code===404&&r.body.message==='Course not found','unknown slug -> 404');
 r=await call(ctl.enrollInCourse,{...as('u1'),params:{courseId:hex(99)}});ok(r.code===404,'unknown ObjectId -> 404');
 r=await call(ctl.enrollInCourse,{...as('u1'),params:{courseId:'bad id!'}});ok(r.code===400&&r.body.message==='Invalid course id','malformed id -> 400');
 r=await call(ctl.enrollInCourse,{...as('u1'),params:{courseId:'$ne'}});ok(r.code===400,'operator-looking input -> 400');
 r=await call(ctl.enrollInCourse,{...as('t1'),params:{courseId:'data-structures'}});ok(r.code===403,'teacher cannot enroll -> 403');
 // concurrent duplicate (unique index path): simulate by clearing the pre-check
 // my
 await call(ctl.enrollInCourse,{...as('u1'),params:{courseId:'data-structures'}});
 r=await call(ctl.getMyEnrollments,as('u1'));
 ok(r.code===200&&r.body.count===2&&r.body.enrollments.map(e=>e.course.slug).join()==='data-structures,python-programming','my: u1 sees own 2 enrollments, newest first');
 r=await call(ctl.getMyEnrollments,as('u2'));
 ok(r.body.count===1&&r.body.enrollments[0].course.slug==='python-programming','my: u2 sees only own enrollment');
 r=await call(ctl.getMyEnrollments,as('t1'));ok(r.body.count===0,'my: user with none -> empty list');
 ok(!JSON.stringify(r.body).includes('password'),'no password fields anywhere');
 // check
 r=await call(ctl.checkEnrollment,{...as('u2'),params:{courseId:'python-programming'}});ok(r.body.enrolled===true&&r.body.enrollment.course.slug==='python-programming','check: enrolled -> true');
 r=await call(ctl.checkEnrollment,{...as('u2'),params:{courseId:'data-structures'}});ok(r.body.enrolled===false&&r.body.enrollment===null,"check: other student's enrollment is not visible -> false");
 r=await call(ctl.checkEnrollment,{...as('u1'),params:{courseId:'nope'}});ok(r.code===404,'check: unknown course -> 404');
 r=await call(ctl.checkEnrollment,{...as('u1'),params:{courseId:'a b'}});ok(r.code===400,'check: malformed id -> 400');
 process.exit(fail);
})();
