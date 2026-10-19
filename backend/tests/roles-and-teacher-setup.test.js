require('./helpers/setup');
const root=require('path').join(__dirname,'..')+require('path').sep;
process.env.JWT_SECRET='test-secret';
const inject=(f,e)=>{const k=require.resolve(root+f);require.cache[k]={id:k,filename:k,loaded:true,exports:e};};

// ---- in-memory User collection (shared by auth, middleware and teacher setup)
const store=[];let n=0;
const strip=(u)=>{if(!u)return u;const {password,...rest}=u;return rest;};
const q=(rows)=>({select:(f)=>Promise.resolve(rows[0]?(f==='+password'?rows[0]:strip(rows[0])):null),then:(a,b)=>Promise.resolve(rows[0]?strip(rows[0]):null).then(a,b)});
let raceOnce=false;
inject('models/User.js',{
  findOne:({email})=>q(store.filter(u=>u.email===email)),
  findById:async(id)=>strip(store.find(u=>String(u._id)===String(id))||null),
  create:async(d)=>{ if(raceOnce){raceOnce=false;const e=new Error('dup');e.code=11000;throw e;}
    if(store.some(u=>u.email===d.email)){const e=new Error('dup');e.code=11000;throw e;}
    const u={_id:'id'+(++n),createdAt:new Date(),...d};
    if(!u.role)u.role='student'; store.push(u);return u;}
});
for(const m of ['Enrollment','Course','Quiz','QuizAttempt'])inject('models/'+m+'.js',{});
const {register,login,getMe}=require(root+'controllers/authController.js');
const {protect}=require(root+'middleware/authMiddleware.js');
const {requireRole}=require(root+'middleware/roleMiddleware.js');
const {readTeacherEnv,ensureTeacher}=require(root+'utils/teacherSetup.js');
const jwt=require('jsonwebtoken');
const call=async(fn,req)=>{let out;const res={status(c){this.code=c;return this;},json(b){out={code:this.code||200,body:b};return this;}};await fn(req,res);return out;};
let fail=0;const ok=(c,m)=>{console.log((c?'ok  : ':'FAIL: ')+m);if(!c)fail=1;};

// runs middleware handlers in order (like Express). Returns {out, reached}
const chain=async(handlers,token)=>{const req={headers:token?{authorization:'Bearer '+token}:{}};let out=null,reached=false;
  const res={status(c){this.code=c;return this;},json(b){out={code:this.code||200,body:b};return this;}};
  for(const h of handlers){let nextCalled=false;await h(req,res,()=>{nextCalled=true;});if(!nextCalled)return{out,reached:false,req};}
  return{out,reached:true,req};};
const useHandlers=(file)=>{const r=require(root+'routes/'+file);return r.calls.find(c=>c[0]==='USE')[2];};

(async()=>{
 // ===== 1. public registration can never create a teacher
 for(const [label,role] of [['"teacher"','teacher'],['"TEACHER"','TEACHER'],['"admin"','admin'],['object','{"$ne":"x"}'],['array',['teacher']],['null',null]]){
   const body={name:'Eve',email:`eve${n}@x.com`,password:'password123',role:label==='object'?{$ne:'x'}:role};
   const r=await call(register,{body});
   const doc=store.find(u=>u.email===body.email);
   ok(r.code===201&&r.body.user.role==='student'&&doc&&doc.role==='student',`register with role ${label} -> account is a student`);
 }
 let r=await call(register,{body:{name:'Sam',email:'sam@x.com',password:'password123',role:'teacher'}});
 ok(jwt.verify(r.body.token,'test-secret').role==='student','token issued at registration carries the student role');
 r=await call(register,{body:{name:'Sam',email:'sam@x.com',password:'password123'}});ok(r.code===409,'duplicate email still rejected (409)');
 r=await call(register,{body:{name:'Max',email:'max@x.com',password:'password123'}});ok(r.code===201&&r.body.user.role==='student','normal registration (no role) still works');
 ok(store.every(u=>u.role==='student'),'after all those attempts, the database holds ZERO teachers');
 const authSrc=require('fs').readFileSync(root+'controllers/authController.js','utf8');
 const destructured=authSrc.match(/const\s*\{([^}]*)\}\s*=\s*req\.body/)[1];
 ok(!/\brole\b/.test(destructured)&&/role:\s*'student'/.test(authSrc)&&!/ALLOWED_ROLES/.test(authSrc),"authController: `role` is not read from req.body, and the user is created with role: 'student'");

 // ===== 2. requireRole middleware
 const mw=requireRole('teacher');
 let o=await call(async(rq,rs)=>mw(rq,rs,()=>{}),{});ok(o.code===401,'requireRole: no user -> 401');
 o=await call(async(rq,rs)=>mw(rq,rs,()=>{}),{user:{role:'student'}});ok(o.code===403,'requireRole: student on teacher-only -> 403');
 let nx=false;await mw({user:{role:'teacher'}},{},()=>{nx=true;});ok(nx,'requireRole: teacher on teacher-only -> allowed');
 o=await call(async(rq,rs)=>requireRole('student')(rq,rs,()=>{}),{user:{role:'teacher'}});ok(o.code===403,'requireRole: teacher on student-only -> 403');
 nx=false;await requireRole('student','teacher')({user:{role:'teacher'}},{},()=>{nx=true;});ok(nx,'requireRole accepts several roles');

 // ===== 3. set up a teacher with the real setup code, then log in as them
 const env={TEACHER_EMAIL:' Teacher@School.Edu ',TEACHER_PASSWORD:'S3cure-teacher-pass',TEACHER_NAME:'Ms Rao'};
 const d=readTeacherEnv(env);ok(!d.error&&d.email==='teacher@school.edu'&&d.name==='Ms Rao','env: email trimmed + lowercased, name read');
 ok(readTeacherEnv({}).error&&readTeacherEnv({TEACHER_EMAIL:'bad',TEACHER_PASSWORD:'longenough1'}).error&&readTeacherEnv({TEACHER_EMAIL:'a@b.co',TEACHER_PASSWORD:'short'}).error,'env: missing / invalid email / short password rejected');
 ok(readTeacherEnv({TEACHER_EMAIL:'a@b.co',TEACHER_PASSWORD:'change_me_before_running'}).error&&readTeacherEnv({TEACHER_EMAIL:'a@b.co',TEACHER_PASSWORD:'password'}).error,'env: placeholder password from .env.example is refused');
 ok(!JSON.stringify(readTeacherEnv({TEACHER_EMAIL:'a@b.co',TEACHER_PASSWORD:'short'})).includes('short'),'error messages never contain the password');
 ok(readTeacherEnv({TEACHER_EMAIL:'a@b.co',TEACHER_PASSWORD:'longenough1'}).name==='Teacher','name defaults to "Teacher"');
 const example=require('fs').readFileSync(root+'.env.example','utf8');
 ok(/TEACHER_PASSWORD=change_me_before_running/.test(example)&&readTeacherEnv({TEACHER_EMAIL:'teacher@example.com',TEACHER_PASSWORD:'change_me_before_running'}).error,'.env.example holds only a placeholder, which the script refuses to use');
 ok(!/S3cure|password\s*[:=]\s*['"][^'"]{6,}/i.test(require('fs').readFileSync(root+'seed/seedTeacher.js','utf8')+require('fs').readFileSync(root+'utils/teacherSetup.js','utf8')),'no hardcoded password in the setup code');

 let s1=await ensureTeacher(d);const t=store.find(u=>u.email==='teacher@school.edu');
 ok(s1.status==='created'&&t.role==='teacher'&&t.name==='Ms Rao','setup run 1: teacher created');
 ok(t.password!==env.TEACHER_PASSWORD&&t.password.startsWith('$2a$'),'teacher password is stored as a bcrypt hash, not plain text');
 const hash1=t.password;const count1=store.length;
 let s2=await ensureTeacher({...d,password:'A-different-password-9'});
 ok(s2.status==='exists'&&store.length===count1&&t.password===hash1,'setup run 2 (even with a different password): no duplicate, existing password NOT reset');
 store.push({_id:'stu1',email:'student@school.edu',name:'Stu',role:'student',password:'$2a$10$stu$hash',createdAt:new Date()});
 let s3=await ensureTeacher({name:'X',email:'student@school.edu',password:'Another-pass-123'});
 const stu=store.find(u=>u.email==='student@school.edu');
 ok(s3.status==='conflict'&&stu.role==='student'&&stu.password==='$2a$10$stu$hash','setup with a STUDENT email: refused, student not promoted, password untouched');
 raceOnce=true;let s4=await ensureTeacher({name:'R',email:'race@school.edu',password:'Race-pass-12345'});ok(s4.status==='exists','two setups at once: unique index error handled safely');

 // login as the seeded teacher via the normal login endpoint
 r=await call(login,{body:{email:'teacher@school.edu',password:env.TEACHER_PASSWORD}});
 ok(r.code===200&&r.body.user.role==='teacher'&&!('password' in r.body.user),'teacher logs in through the existing login endpoint, role = teacher, no password returned');
 const teacherToken=r.body.token;
 r=await call(login,{body:{email:'teacher@school.edu',password:'wrong-password-1'}});ok(r.code===401,'teacher with wrong password -> 401');
 r=await call(login,{body:{email:'sam@x.com',password:'password123'}});const studentToken=r.body.token;ok(r.body.user.role==='student','student login still works, role = student');
 ok(jwt.verify(teacherToken,'test-secret').role==='teacher','teacher token carries the teacher role');

 // ===== 4. teacher-only API route
 const th=useHandlers('teacherRoutes.js');
 const teacherRoute=require(root+'routes/teacherRoutes.js').calls.find(c=>c[0]==='GET'&&c[1]==='/dashboard');
 ok(th[0]===protect&&typeof th[1]==='function'&&!!teacherRoute,'teacher routes: protect + requireRole registered before /dashboard');
 let c=await chain([...th,...teacherRoute[2]],null);ok(c.out.code===401&&!c.reached,'GET /api/teacher/dashboard without a token -> 401');
 c=await chain([...th,...teacherRoute[2]],'garbage');ok(c.out.code===401,'... with a garbage token -> 401');
 c=await chain([...th,...teacherRoute[2]],studentToken);ok(c.out.code===403&&!c.reached,'... with a STUDENT token -> 403');
 c=await chain([...th,...teacherRoute[2]],teacherToken);ok(c.out.code===200&&c.out.body.teacher.role==='teacher'&&c.out.body.teacher.email==='teacher@school.edu'&&!JSON.stringify(c.out.body).includes('password'),'... with a TEACHER token -> 200, teacher info, no password');
 // role is read from the database, not from the token
 const forged=jwt.sign({id:store.find(u=>u.email==='sam@x.com')._id,role:'teacher'},'test-secret');
 c=await chain([...th,...teacherRoute[2]],forged);ok(c.out.code===403,'student whose token CLAIMS role=teacher is still refused (role comes from the database)');
 const wrongSecret=jwt.sign({id:t._id,role:'teacher'},'attacker-secret');
 c=await chain([...th,...teacherRoute[2]],wrongSecret);ok(c.out.code===401,'token signed with another secret -> 401');

 // ===== 5. existing student-only routers now also reject teachers (and still reject anonymous users)
 for(const f of ['enrollmentRoutes.js','learningRoutes.js','quizRoutes.js']){
   const h=useHandlers(f);ok(h[0]===protect&&typeof h[1]==='function',`${f}: protect + requireRole('student')`);
   c=await chain(h,null);ok(c.out.code===401,`${f}: no token -> 401`);
   c=await chain(h,teacherToken);ok(c.out.code===403&&!c.reached,`${f}: TEACHER token -> 403`);
   c=await chain(h,studentToken);ok(c.reached,`${f}: student token still passes the guards`);
 }
 // /api/auth/me works for both roles
 const meRoute=require(root+'routes/authRoutes.js').calls.find(x=>x[0]==='GET'&&x[1]==='/me');
 c=await chain(meRoute[2],teacherToken);ok(c.out.code===200&&c.out.body.user.role==='teacher','/api/auth/me works for a teacher');
 c=await chain(meRoute[2],studentToken);ok(c.out.code===200&&c.out.body.user.role==='student','/api/auth/me works for a student');
 ok(require('fs').readFileSync(root+'server.js','utf8').includes("app.use('/api/teacher', teacherRoutes)"),'server mounts /api/teacher');
 process.exit(fail);
})();
