
"use strict";
self.onmessage=e=>{
 const {maxN,aMin,aMax,bMin,bMax,minHits}=e.data;
 const prime=new Uint8Array(maxN+1);prime.fill(1,2);
 for(let p=2;p*p<=maxN;p++)if(prime[p])for(let j=p*p;j<=maxN;j+=p)prime[j]=0;
 const curve=(a,b)=>{
  const bound=Math.floor(Math.sqrt(maxN))+Math.abs(a)+10,seen=new Set(),vals=[];
  for(let n=-bound;n<=bound;n++){const v=n*n+a*n+b;if(v>=2&&v<=maxN&&prime[v]&&!seen.has(v)){seen.add(v);vals.push(v)}}
  return vals;
 };
 const best=new Map(),total=(aMax-aMin+1)*(bMax-bMin+1);let done=0;
 for(let a=aMin;a<=aMax;a++)for(let b=bMin;b<=bMax;b++){
   const vals=curve(a,b);
   if(vals.length>=minHits){
     const D=a*a-4*b,old=best.get(D);
     if(!old||vals.length>old.count||(vals.length===old.count&&Math.abs(a)+Math.abs(b)<Math.abs(old.a)+Math.abs(old.b)))
       best.set(D,{a,b,D,count:vals.length,values:vals});
   }
   done++;if(done%25===0)self.postMessage({type:"progress",value:Math.floor(done*100/total)});
 }
 self.postMessage({type:"done",ranked:[...best.values()].sort((x,y)=>y.count-x.count||Math.abs(x.D)-Math.abs(y.D))});
};
