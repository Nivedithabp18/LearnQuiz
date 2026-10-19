require('./helpers/setup');
const root=require('path').join(__dirname,'..')+require('path').sep;
const seed=require(root+'seed/courses.json');
// fake model holding seeded docs with _id and subdoc _ids
let i=0;const docs=seed.map(c=>({_id:(++i).toString(16).padStart(24,'a'),createdAt:new Date(2026,0,1,0,0,i),...c,chapters:c.chapters.map(ch=>({_id:'c'+(++i).toString(16).padStart(23,'0'),...ch}))}));
const Course={
 find:()=>({sort:async()=>docs}),
 findById:async(id)=>docs.find(d=>d._id===id)||null,
 findOne:async({slug})=>docs.find(d=>d.slug===slug)||null,
};
{const qk=require.resolve(root+'models/Quiz.js');require.cache[qk]={id:qk,filename:qk,loaded:true,exports:{findOne:async()=>null}};}
const key=require.resolve(root+'models/Course.js');
require.cache[key]={id:key,filename:key,loaded:true,exports:Course};
const {getCourses,getCourseById}=require(root+'controllers/courseController.js');
const call=async(fn,req)=>{let out;const res={status(c){this.code=c;return this;},json(b){out={code:this.code||200,body:b};return this;}};await fn(req,res);return out;};
let fail=0;const ok=(c,m)=>{console.log((c?'ok  : ':'FAIL: ')+m);if(!c)fail=1;};
(async()=>{
 let r=await call(getCourses,{});
 ok(r.code===200&&r.body.count===4&&r.body.courses.length===4,'list returns 4 courses');
 ok(r.body.courses[0].slug==='mongodb-fundamentals'&&r.body.courses[3].slug==='data-structures','order preserved');
 ok(r.body.courses.every(c=>c.chapters.length===5&&!('body' in c.chapters[0])),'list has 5 light chapters (no lesson text)');
 ok(!JSON.stringify(r.body).includes('__v'),'no __v leaked');
 r=await call(getCourseById,{params:{id:'python-programming'}});
 ok(r.code===200&&r.body.course.title==='Python Programming'&&r.body.course.chapters[0].body.length>0&&r.body.course.chapters[0].points.length>0,'detail by slug has full chapters');
 const oid=docs[1]._id; r=await call(getCourseById,{params:{id:oid}});
 ok(r.code===200&&r.body.course.slug==='javascript-essentials','detail by 24-hex id works');
 r=await call(getCourseById,{params:{id:'Data-Structures'}});ok(r.code===200,'slug lookup is case-insensitive');
 r=await call(getCourseById,{params:{id:'nope'}});ok(r.code===404&&r.body.message==='Course not found','unknown -> 404');
 r=await call(getCourseById,{params:{id:'bbbbbbbbbbbbbbbbbbbbbbbb'}});ok(r.code===404,'unknown objectid -> 404');
 ok(seed.every(c=>c.slug&&c.title&&c.description&&c.category&&c.difficulty&&c.instructor&&c.chapters.every(x=>x.title&&x.body.length&&x.points.length)),'seed data complete');
 ok(seed.map(c=>c.difficulty).join()==='Beginner,Beginner,Beginner,Intermediate','difficulties match spec');
 process.exit(fail);
})();
