// Records the routes a route file registers, so the tests can check which guards each route has.
// Records what the route file registers (sandbox stand-in for express.Router)
module.exports={Router:()=>{const r={calls:[],use(...a){r.calls.push(['USE',null,a]);},get(p,...h){r.calls.push(['GET',p,h]);},post(p,...h){r.calls.push(['POST',p,h]);},patch(p,...h){r.calls.push(['PATCH',p,h]);},put(p,...h){r.calls.push(['PUT',p,h]);},delete(p,...h){r.calls.push(['DELETE',p,h]);}};return r;}};
