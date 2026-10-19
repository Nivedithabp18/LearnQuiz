// Fallback used by the tests ONLY when the real `bcryptjs` package is not installed.
const c=require('crypto');
module.exports={
 hash: async (pw)=>{const salt=c.randomBytes(8).toString('hex');return '$2a$10$'+salt+'$'+c.scryptSync(pw,salt,24).toString('hex');},
 compare: async (pw,h)=>{const [, , , salt,hex]=h.split('$');return c.scryptSync(pw,salt,24).toString('hex')===hex;}
};
