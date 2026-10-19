require('./helpers/setup');
const root=require('path').join(__dirname,'..')+require('path').sep;
process.env.JWT_SECRET='test-secret';
const inject=(f,e)=>{const k=require.resolve(root+f);require.cache[k]={id:k,filename:k,loaded:true,exports:e};};
const hex=(n)=>String(n).padStart(24,'0');const S=String;
const mk=(n,slug,extra={})=>({_id:hex(n),slug,title:slug,description:'d',category:'c',difficulty:'Beginner',instructor:'i',createdAt:new Date(2026,0,n),chapters:[{_id:hex(n*100+1),title:'t',summary:'',body:[],points:[],code:''}],...extra});
const courses=[mk(1,'old-course'),mk(2,'published-course',{status:'published'}),mk(3,'draft-course',{status:'draft'})]; // old-course has NO status
const enr=[];
const ne=(v,f)=>f&&typeof f==='object'&&'$ne' in f?S(v)!==S(f.$ne):S(v)===S(f);
inject('models/Course.js',{
  find:(f={})=>({sort:async()=>courses.filter(c=>Object.entries(f).every(([k,v])=>ne(c[k],v))).sort((a,b)=>a.createdAt-b.createdAt)}),
  findById:async(id)=>courses.find(c=>c._id===id)||null,findOne:async({slug})=>courses.find(c=>c.slug===slug)||null});
inject('models/Quiz.js',{findOne:async()=>null});
inject('models/Enrollment.js',{findOne:async(q)=>enr.find(e=>e.userId===q.userId&&e.courseId===q.courseId)||null,
  create:async(d)=>{const e={_id:'e'+enr.length,progress:0,completed:false,completedChapters:[],enrolledAt:new Date(),...d};enr.push(e);return e;}});
const cc=require(root+'controllers/courseController.js'),ec=require(root+'controllers/enrollmentController.js');
const call=async(fn,req)=>{let out;const res={status(c){this.code=c;return this;},json(b){out={code:this.code||200,body:b};return this;}};await fn(req,res);return out;};
let fail=0;const ok=(c,m)=>{console.log((c?'ok  : ':'FAIL: ')+m);if(!c)fail=1;};
const stu={_id:'s1',role:'student'};
(async()=>{
 let r=await call(cc.getCourses,{});
 ok(r.body.courses.map(c=>c.slug).join()==='old-course,published-course'&&r.body.count===2,'public course list: draft hidden; the course with NO status (existing data) and the published one are shown');
 r=await call(cc.getCourseById,{params:{id:'draft-course'}});ok(r.code===404&&r.body.message==='Course not found','public course details: draft -> 404');
 r=await call(cc.getCourseById,{params:{id:hex(3)}});ok(r.code===404,'... also by ObjectId');
 r=await call(cc.getCourseById,{params:{id:'old-course'}});ok(r.code===200&&r.body.course.slug==='old-course','course without a status still opens (existing courses unaffected)');
 r=await call(cc.getCourseById,{params:{id:'published-course'}});ok(r.code===200,'published course opens');
 ok(!JSON.stringify(r.body).includes('status')&&Object.keys(r.body.course).sort().join()==='category,chapters,createdAt,description,difficulty,id,instructor,quiz,slug,title','student course response format unchanged (no status/owner fields added)');
 r=await call(ec.enrollInCourse,{user:stu,params:{courseId:'draft-course'}});ok(r.code===404&&enr.length===0,'enrolling in a draft -> 404, nothing stored');
 r=await call(ec.enrollInCourse,{user:stu,params:{courseId:'old-course'}});ok(r.code===201,'enrolling in an old course (no status) still works');
 r=await call(ec.enrollInCourse,{user:stu,params:{courseId:'published-course'}});ok(r.code===201,'enrolling in a published course still works');
 enr.push({_id:'x',userId:'s1',courseId:hex(3),progress:0,completed:false,completedChapters:[],enrolledAt:new Date()}); // enrolled before it became a draft
 r=await call(ec.checkEnrollment,{user:stu,params:{courseId:'draft-course'}});ok(r.code===200&&r.body.enrolled===true,'a student ALREADY enrolled keeps access to the check endpoint when the course becomes a draft');
 process.exit(fail);
})();
