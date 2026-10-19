require('./helpers/setup');
const root=require('path').join(__dirname,'..')+require('path').sep;
process.env.JWT_SECRET='test-secret';
const inject=(f,e)=>{const k=require.resolve(root+f);require.cache[k]={id:k,filename:k,loaded:true,exports:e};};
const hex=(n)=>String(n).padStart(24,'0');

// ---- fake data: python course (5 chapters) with a 5-question quiz, DS course (3 chapters) with NO quiz
const mkCourse=(n,slug,count)=>({_id:hex(n),slug,title:slug.toUpperCase(),description:'d',category:'c',difficulty:'Beginner',instructor:'i',createdAt:new Date(),
  chapters:Array.from({length:count},(_,i)=>({_id:hex(n*100+i+1),title:'C'+i,summary:'',body:[],points:[],code:''}))});
const courses=[mkCourse(1,'python-programming',5),mkCourse(2,'data-structures',3),mkCourse(3,'deleted-soon',1)];
const correct=[1,2,3,0,2]; // right answers by position
const quizzes=[{_id:hex(500),courseId:hex(1),title:'Python Quiz',duration:5,passMark:50,
  questions:correct.map((c,i)=>({_id:hex(600+i),questionText:'Q'+i,options:['a','b','c','d'],correctAnswer:c}))}];
const users=['mia','riya','nora','dan'].map((n,i)=>({_id:'u'+(i+1),email:n+'@x.com',role:'student'}));
inject('models/User.js',{findById:async(id)=>users.find(u=>u._id===id)||null});
inject('models/Course.js',{findById:async(id)=>courses.find(c=>c._id===id)||null,findOne:async({slug})=>courses.find(c=>c.slug===slug)||null});
inject('models/Quiz.js',{findOne:async({courseId})=>quizzes.find(q=>q.courseId===courseId)||null,findById:async(id)=>quizzes.find(q=>q._id===id)||null});
const enr=[];const done=(n)=>Array.from({length:n},(_,i)=>hex(100+i+1)); // chapter ids of python
const enroll=(u,c,n)=>enr.push({_id:'e'+enr.length,userId:u,courseId:c,completedChapters:n?done(n):[]});
inject('models/Enrollment.js',{findOne:async(q)=>enr.find(e=>e.userId===q.userId&&e.courseId===q.courseId)||null});
const attempts=[];let an=0;
inject('models/QuizAttempt.js',{
  create:async(d)=>{const a={_id:hex(9000+(++an)),submittedAt:new Date(2026,0,1,0,0,an),...d};attempts.push(a);return a;},
  find:(q)=>{const rows=attempts.filter(a=>a.userId===q.userId).map(a=>({...a}));
    const ch={populate(){rows.forEach(r=>{r.courseId=courses.find(c=>c._id===r.courseId)||null;});return ch;},sort:async()=>rows.sort((a,b)=>b.submittedAt-a.submittedAt)};return ch;},
  findOne:(q)=>{const a=attempts.find(x=>x._id===q._id&&x.userId===q.userId);const r=a?{...a}:null;
    return {populate:async()=>{if(r)r.courseId=courses.find(c=>c._id===r.courseId)||null;return r;}};}
});
const ctl=require(root+'controllers/quizController.js');
const {protect}=require(root+'middleware/authMiddleware.js');
const jwt=require('jsonwebtoken');
const call=async(fn,req)=>{let out;const res={status(c){this.code=c;return this;},json(b){out={code:this.code||200,body:b};return this;}};await fn(req,res);return out;};
let fail=0;const ok=(c,m)=>{console.log((c?'ok  : ':'FAIL: ')+m);if(!c)fail=1;};
const as=(id)=>({user:users.find(u=>u._id===id)});
const get=(u,course)=>call(ctl.getQuizForCourse,{...as(u),params:{courseId:course}});
const submit=(u,quizId,body)=>call(ctl.submitQuiz,{...as(u),params:{quizId},body});
const qid=(i)=>hex(600+i);
const answersFor=(picks)=>picks.map((p,i)=>({questionId:qid(i),selectedOption:p}));

(async()=>{
 // wiring
 const router=require(root+'routes/quizRoutes.js');const c=router.calls;
 ok(c[0][0]==='USE'&&c[0][2][0]===protect,'router.use(protect) first');
 const order=c.filter(x=>x[0]!=='USE').map(x=>x[0]+' '+x[1]);
 ok(order.join('|')==='GET /attempts/my|GET /attempts/:attemptId|GET /course/:courseId|POST /:quizId/submit','4 routes registered; /attempts/my is before /attempts/:attemptId');
 ok(require('fs').readFileSync(root+'server.js','utf8').includes("app.use('/api/quizzes', quizRoutes)"),'server mounts /api/quizzes');
 const rr=async(a)=>{let next=false;const out=await call(async(rq,rs)=>{await protect(rq,rs,()=>{next=true;});},{headers:a?{authorization:a}:{}});return{out,next};};
 let p=await rr(null);ok(p.out.code===401&&!p.next,'no token -> 401, handler never reached');

 // users: mia+riya enrolled in python and finished all chapters; nora enrolled, 3/5 chapters; dan not enrolled; mia also in DS (3/3 done) which has no quiz
 enroll('u1',hex(1),5);enroll('u2',hex(1),5);enroll('u3',hex(1),3);enroll('u1',hex(2),0);

 // ---------- GET quiz
 let r=await get('u4','python-programming');ok(r.code===403&&r.body.reason==='not_enrolled','get quiz: not enrolled -> 403 not_enrolled');
 r=await get('u3','python-programming');ok(r.code===403&&r.body.reason==='chapters_incomplete'&&r.body.progress.completedCount===3&&r.body.progress.totalChapters===5&&r.body.course.title==='PYTHON-PROGRAMMING','get quiz: 3/5 chapters -> 403 chapters_incomplete with progress');
 ok(!JSON.stringify(r.body).includes('correct'),'403 body has no answer data');
 r=await get('u1','no-such');ok(r.code===404,'get quiz: unknown course -> 404');
 r=await get('u1','bad id');ok(r.code===400,'get quiz: malformed course id -> 400');
 r=await get('u1','data-structures');ok(r.code===403,'get quiz: DS enrolled but 0 chapters done -> 403 (gate applies)');
 // give mia all DS chapters so only "no quiz" remains
 enr.find(e=>e.userId==='u1'&&e.courseId===hex(2)).completedChapters=[hex(201),hex(202),hex(203)];
 r=await get('u1','data-structures');ok(r.code===404&&/does not have a quiz/.test(r.body.message),'get quiz: course without a quiz -> 404');
 r=await get('u1','python-programming');
 const json=JSON.stringify(r.body);
 ok(r.code===200&&r.body.quiz.questions.length===5&&r.body.quiz.duration===5&&r.body.quiz.passMark===50&&r.body.quiz.questions[0].options.length===4,'get quiz: enrolled + finished -> questions, 4 options each, duration, pass mark');
 ok(!/correctAnswer|correctIndex|correct/i.test(json),'get quiz: response contains NO correct-answer field (checked the whole JSON)');
 ok(r.body.quiz.questions.every(q=>Object.keys(q).sort().join()==='id,options,questionText'),'get quiz: each question has exactly id, questionText, options');
 const slugNoId=await get('u1',hex(1));ok(slugNoId.code===200,'get quiz: works with the course ObjectId too');

 // ---------- submit: scoring
 const all=await submit('u1',hex(500),{answers:answersFor(correct)});
 ok(all.code===201&&all.body.attempt.score===5&&all.body.attempt.percentage===100&&all.body.attempt.passed===true&&all.body.attempt.totalQuestions===5&&all.body.attempt.incorrectAnswers===0,'5/5 -> 100%, passed');
 ok(!/"correctAnswer"|correctIndex|"answers"/.test(JSON.stringify(all.body)),'submit response has no answers / correct-answer field (the count "correctAnswers" is fine)');
 ok(all.body.attempt.courseSlug==='python-programming','attempt response carries course slug for navigation');
 const six=await submit('u1',hex(500),{answers:answersFor([1,2,3,3,3])});ok(six.body.attempt.correctAnswers===3&&six.body.attempt.percentage===60&&six.body.attempt.passed===true,'3/5 -> 60%, passed (>= 50)');
 const two=await submit('u1',hex(500),{answers:answersFor([1,2,0,1,1])});ok(two.body.attempt.correctAnswers===2&&two.body.attempt.percentage===40&&two.body.attempt.passed===false,'2/5 -> 40%, failed');
 const blank=await submit('u1',hex(500),{});ok(blank.code===201&&blank.body.attempt.correctAnswers===0&&blank.body.attempt.incorrectAnswers===5&&blank.body.attempt.passed===false,'no answers at all (timer ran out) -> 0/5, failed');
 const partial=await submit('u1',hex(500),{answers:[{questionId:qid(0),selectedOption:1},{questionId:qid(1),selectedOption:null}]});ok(partial.body.attempt.correctAnswers===1&&partial.body.attempt.incorrectAnswers===4,'blank + missing answers count as incorrect');
 // not trusted
 const cheat=await submit('u1',hex(500),{answers:answersFor([0,0,0,1,1]),score:5,percentage:100,passed:true,correctAnswers:5,totalQuestions:1,userId:'u2',passMark:1});
 ok(cheat.code===201&&cheat.body.attempt.score===0&&cheat.body.attempt.percentage===0&&cheat.body.attempt.passed===false&&cheat.body.attempt.totalQuestions===5&&cheat.body.attempt.passMark===50,'browser-sent score/percentage/passed/pass mark are ignored');
 ok(attempts[attempts.length-1].userId==='u1','attempt belongs to the token user, not a userId in the body');
 // pass mark comes from the quiz
 quizzes[0].passMark=80;const strict=await submit('u1',hex(500),{answers:answersFor([1,2,3,3,3])});ok(strict.body.attempt.percentage===60&&strict.body.attempt.passed===false&&strict.body.attempt.passMark===80,'pass mark is read from the quiz (80% -> 60% fails)');quizzes[0].passMark=50;
 // time
 const t1=await submit('u1',hex(500),{answers:[],timeTakenSeconds:99999,autoSubmitted:true});ok(t1.body.attempt.timeTakenSeconds===300&&t1.body.attempt.autoSubmitted===true,'time taken clamped to the time limit; autoSubmitted kept');
 const t2=await submit('u1',hex(500),{answers:[],timeTakenSeconds:'abc',autoSubmitted:'yes'});ok(t2.body.attempt.timeTakenSeconds===null&&t2.body.attempt.autoSubmitted===false,'junk time / autoSubmitted ignored');

 // ---------- submit: validation + access
 const before=attempts.length;
 r=await submit('u1','not-an-id',{answers:[]});ok(r.code===400&&r.body.message==='Invalid quiz id','malformed quiz id -> 400');
 r=await submit('u1',hex(999),{answers:[]});ok(r.code===404,'unknown quiz -> 404');
 r=await submit('u1',hex(500),{answers:'abc'});ok(r.code===400,'answers not a list -> 400');
 r=await submit('u1',hex(500),{answers:[{questionId:hex(1234),selectedOption:1}]});ok(r.code===400,'question not in this quiz -> 400');
 r=await submit('u1',hex(500),{answers:[{questionId:qid(0),selectedOption:1},{questionId:qid(0),selectedOption:2}]});ok(r.code===400,'same question answered twice -> 400');
 r=await submit('u1',hex(500),{answers:[{questionId:qid(0),selectedOption:7}]});ok(r.code===400,'option out of range (7) -> 400');
 r=await submit('u1',hex(500),{answers:[{questionId:qid(0),selectedOption:-1}]});ok(r.code===400,'negative option -> 400');
 r=await submit('u1',hex(500),{answers:[{questionId:qid(0),selectedOption:'1'}]});ok(r.code===400,'option as string -> 400');
 r=await submit('u1',hex(500),{answers:[{questionId:qid(0),selectedOption:1.5}]});ok(r.code===400,'fractional option -> 400');
 r=await submit('u1',hex(500),{answers:[{selectedOption:1}]});ok(r.code===400,'answer without questionId -> 400');
 r=await submit('u1',hex(500),{answers:answersFor([0,0,0,0,0]).concat([{questionId:qid(0),selectedOption:0}])});ok(r.code===400,'more answers than questions -> 400');
 r=await submit('u4',hex(500),{answers:[]});ok(r.code===403&&r.body.reason==='not_enrolled','submit: not enrolled -> 403');
 r=await submit('u3',hex(500),{answers:[]});ok(r.code===403&&r.body.reason==='chapters_incomplete','submit: chapters not finished -> 403');
 ok(attempts.length===before,'no invalid or forbidden request created an attempt');
 quizzes[0].questions=[];r=await submit('u1',hex(500),{answers:[]});ok(r.code===400&&/no questions/.test(r.body.message),'quiz with no questions -> 400 (no divide by zero)');
 quizzes[0].questions=correct.map((c,i)=>({_id:hex(600+i),questionText:'Q'+i,options:['a','b','c','d'],correctAnswer:c}));
 quizzes.push({_id:hex(501),courseId:hex(777),title:'Orphan',duration:5,passMark:50,questions:quizzes[0].questions});
 r=await submit('u1',hex(501),{answers:[]});ok(r.code===404&&r.body.message==='Course not found','quiz whose course is gone -> 404');

 // ---------- history isolation
 const submitted=attempts.length; 
 await submit('u2',hex(500),{answers:answersFor(correct)});await submit('u2',hex(500),{answers:answersFor([0,0,0,0,0])});
 const mia=await call(ctl.getMyAttempts,as('u1'));const riya=await call(ctl.getMyAttempts,as('u2'));const nora=await call(ctl.getMyAttempts,as('u3'));
 ok(riya.body.count===2&&riya.body.attempts.map(a=>a.percentage).join()==='20,100','Riya sees exactly her 2 attempts, newest first');
 ok(mia.body.count===attempts.filter(a=>a.userId==='u1').length&&mia.body.count===9,"Mia sees only her own attempts");
 ok(nora.body.count===0&&nora.body.attempts.length===0,'a student who never attempted a quiz has 0 attempts / empty history');
 ok(mia.body.attempts.every(a=>a.courseSlug==='python-programming')&&!mia.body.attempts.some(a=>riya.body.attempts.some(b=>b.id===a.id)),'no attempt appears in both histories');
 ok(!/"correctAnswer"|correctIndex|"answers"|userId/.test(JSON.stringify([mia.body,riya.body])),'history responses expose no answers, correct answers or user ids');
 // single attempt
 const rid=riya.body.attempts[0].id;
 r=await call(ctl.getAttempt,{...as('u2'),params:{attemptId:rid}});ok(r.code===200&&r.body.attempt.id===rid,'Riya opens her own attempt');
 r=await call(ctl.getAttempt,{...as('u1'),params:{attemptId:rid}});ok(r.code===404,"Mia cannot open Riya's attempt (404, existence not revealed)");
 r=await call(ctl.getAttempt,{...as('u3'),params:{attemptId:rid}});ok(r.code===404,"Nora cannot open Riya's attempt");
 r=await call(ctl.getAttempt,{...as('u1'),params:{attemptId:'zzz'}});ok(r.code===400,'malformed attempt id -> 400');
 r=await call(ctl.getAttempt,{...as('u1'),params:{attemptId:hex(1)}});ok(r.code===404,'unknown attempt id -> 404');
 // deleted course still listed safely
 courses.splice(courses.findIndex(x=>x._id===hex(1)),1);
 const after=await call(ctl.getMyAttempts,as('u2'));ok(after.code===200&&after.body.attempts[0].courseSlug===null&&after.body.attempts[0].courseTitle===null,'attempt of a deleted course still listed (no crash)');

 // ---------- seed data integrity
 const seed=require(root+'seed/quizzes.json');const cseed=require(root+'seed/courses.json');
 ok(seed.length===4&&seed.every(q=>q.questions.length===5&&q.questions.every(x=>x.options.length===4&&Number.isInteger(x.correctAnswer)&&x.correctAnswer>=0&&x.correctAnswer<4)),'seed: 4 quizzes x 5 questions x 4 options, valid correctAnswer');
 ok(seed.every(q=>cseed.some(c=>c.slug===q.courseSlug))&&new Set(seed.map(q=>q.courseSlug)).size===4,'seed: one quiz per existing sample course slug');
 ok(seed.every(q=>q.passMark===50&&q.duration===5),'seed: 50% pass mark and 5 minutes (same as before)');
 process.exit(fail);
})();
