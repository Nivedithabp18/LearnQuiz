// Fallback used by the tests ONLY when the real `jsonwebtoken` package is not installed.
const c=require('crypto');
const b=(o)=>Buffer.from(JSON.stringify(o)).toString('base64url');
const sig=(d,s)=>c.createHmac('sha256',s).update(d).digest('base64url');
module.exports={
 sign:(p,s,o={})=>{const body={...p,iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+(typeof o.expiresIn==='number'?o.expiresIn:3600)};const d=b({alg:'HS256',typ:'JWT'})+'.'+b(body);return d+'.'+sig(d,s);},
 verify:(t,s)=>{const [h,p,g]=t.split('.');if(!g||sig(h+'.'+p,s)!==g){const e=new Error('invalid signature');e.name='JsonWebTokenError';throw e;}
  const body=JSON.parse(Buffer.from(p,'base64url'));if(body.exp<Date.now()/1000){const e=new Error('jwt expired');e.name='TokenExpiredError';throw e;}return body;}
};
