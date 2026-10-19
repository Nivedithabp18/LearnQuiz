process.env.JWT_SECRET='test-secret-from-env';
const path=require('path');
require('./helpers/setup');
const root=require('path').join(__dirname,'..')+require('path').sep;
// Fake in-memory User model
const store=[];let n=0;
const q=(rows)=>({select:(f)=>Promise.resolve(rows[0]?(f==='+password'?rows[0]:strip(rows[0])):null),then:(res,rej)=>Promise.resolve(rows[0]?strip(rows[0]):null).then(res,rej)});
const strip=(u)=>{if(!u)return u;const {password,...rest}=u;return rest;};
const User={
 findOne:({email})=>q(store.filter(u=>u.email===email)),
 findById:async(id)=>strip(store.find(u=>String(u._id)===String(id))||null),
 create:async(d)=>{if(store.some(u=>u.email===d.email)){const e=new Error('dup');e.code=11000;throw e;}const u={_id:'id'+(++n),role:'student',createdAt:new Date(),...d};store.push(u);return u;}
};
const key=require.resolve(root+'models/User.js');
require.cache[key]={id:key,filename:key,loaded:true,exports:User};

const {register,login,getMe}=require(root+'controllers/authController.js');
const {protect}=require(root+'middleware/authMiddleware.js');
const jwt=require('jsonwebtoken');
const call=async(fn,req)=>{let out;const res={status(c){this.code=c;return this;},json(b){out={code:this.code||200,body:b};return this;}};await fn(req,res);return out;};
let fail=0;const ok=(c,m)=>{console.log((c?'ok  : ':'FAIL: ')+m);if(!c)fail=1;};

(async()=>{
 let r=await call(register,{body:{email:'a@b.com',password:'password123'}});ok(r.code===400,'register without name -> 400');
 r=await call(register,{body:{name:'N',email:'bad',password:'password123'}});ok(r.code===400,'register bad email -> 400');
 r=await call(register,{body:{name:'N',email:'n@x.com',password:'123'}});ok(r.code===400,'register short password -> 400');
 r=await call(register,{body:{name:'N',email:'n@x.com',password:'password123',role:'admin'}});ok(r.code===201&&r.body.user.role==='student','register with role admin -> role ignored, created as student (changed in 8.1)');
 r=await call(register,{body:{name:' Niveditha ',email:'Niveditha@Example.com',password:'password123',role:'student'}});
 ok(r.code===201&&r.body.user.email==='niveditha@example.com'&&!('password' in r.body.user)&&r.body.token,'register ok, email lowercased, no password in response, token returned');
 ok(store[0].password!=='password123'&&store[0].password.startsWith('$2a$'),'stored password is a hash, not plain text');
 r=await call(register,{body:{name:'N',email:'niveditha@example.com',password:'password123'}});ok(r.code===409,'duplicate email -> 409');
 r=await call(login,{body:{email:'niveditha@example.com',password:'password123'}});
 ok(r.code===200&&r.body.token&&r.body.user.role==='student'&&!('password' in r.body.user),'login ok returns token + safe user');
 const token=r.body.token;
 r=await call(login,{body:{email:'niveditha@example.com',password:'wrong'}});ok(r.code===401&&r.body.message==='Invalid email or password','wrong password -> 401');
 r=await call(login,{body:{email:'nobody@example.com',password:'password123'}});ok(r.code===401&&r.body.message==='Invalid email or password','unknown email -> same 401 message');
 r=await call(login,{body:{}});ok(r.code===400,'login empty -> 400');
 // protect + me
 const run=async(auth)=>{const req={headers:auth?{authorization:auth}:{}};let nextCalled=false;const out=await call(async(rq,rs)=>{await protect(rq,rs,()=>{nextCalled=true;});},req);return {out,nextCalled,req};};
 let p=await run(null);ok(p.out.code===401&&!p.nextCalled,'no token -> 401');
 p=await run('Bearer garbage');ok(p.out.code===401&&!p.nextCalled,'bad token -> 401');
 p=await run('Bearer '+jwt.sign({id:'id1'},'other-secret'));ok(p.out.code===401,'token signed with other secret -> 401');
 p=await run('Bearer '+jwt.sign({id:'id1'},process.env.JWT_SECRET,{expiresIn:-10}));ok(p.out.code===401,'expired token -> 401');
 p=await run('Bearer '+jwt.sign({id:'ghost'},process.env.JWT_SECRET));ok(p.out.code===401,'token for deleted user -> 401');
 p=await run('Bearer '+token);ok(p.nextCalled&&p.req.user.email==='niveditha@example.com','valid token -> next(), req.user set');
 r=await call(getMe,p.req);ok(r.code===200&&r.body.user.name==='Niveditha'&&!('password' in r.body.user),'/me returns safe user');
 process.exit(fail);
})();
