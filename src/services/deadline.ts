export async function fetchWithDeadline(fetcher:typeof fetch,input:RequestInfo|URL,init:RequestInit = {}):Promise<Response> {
 const controller = new AbortController();
 const abort=()=>controller.abort(init.signal?.reason);
 if(init.signal?.aborted) abort(); else init.signal?.addEventListener('abort',abort,{once:true});
 const timer=setTimeout(()=>controller.abort(new DOMException('Network timeout','TimeoutError')),15000);
 try {
  const response=await fetcher(input,Object.assign({},init,{signal:controller.signal}));
  const bytes=await response.arrayBuffer();
  return new Response([204,205,304].includes(response.status)?null:bytes,{status:response.status,statusText:response.statusText,headers:response.headers});
 } finally {clearTimeout(timer);init.signal?.removeEventListener('abort',abort);}
}
