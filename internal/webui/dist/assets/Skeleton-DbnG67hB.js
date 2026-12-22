import{Er as e,Lr as t,Nr as n,Ur as r,Zr as i,cr as a,et as o,in as s,kr as c,lr as l,mr as u,on as d,pn as f,tn as p,wn as m,yn as h,zr as g}from"./index-VZRT3hLq.js";var _=!1,v={name:`Skeleton`,common:s,self:function(e){let{heightSmall:t,heightMedium:n,heightLarge:r,borderRadius:i}=e;return{color:`#eee`,colorEnd:`#ddd`,borderRadius:i,heightSmall:t,heightMedium:n,heightLarge:r}}},y=a([l(`skeleton`,`
 height: 1em;
 width: 100%;
 transition:
 --n-color-start .3s var(--n-bezier),
 --n-color-end .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 animation: 2s skeleton-loading infinite cubic-bezier(0.36, 0, 0.64, 1);
 background-color: var(--n-color-start);
 `),a(`@keyframes skeleton-loading`,`
 0% {
 background: var(--n-color-start);
 }
 40% {
 background: var(--n-color-end);
 }
 80% {
 background: var(--n-color-start);
 }
 100% {
 background: var(--n-color-start);
 }
 `)]),b={...p.props,text:Boolean,round:Boolean,circle:Boolean,height:[String,Number],width:[String,Number],size:String,repeat:{type:Number,default:1},animated:{type:Boolean,default:!0},sharp:{type:Boolean,default:!0}},x=t({name:`Skeleton`,inheritAttrs:!1,props:b,setup(e){if(o&&window.CSS&&!_&&(_=!0,`registerProperty`in window?.CSS))try{CSS.registerProperty({name:`--n-color-start`,syntax:`<color>`,inherits:!1,initialValue:`#0000`}),CSS.registerProperty({name:`--n-color-end`,syntax:`<color>`,inherits:!1,initialValue:`#0000`})}catch{}let{mergedClsPrefixRef:t,mergedComponentPropsRef:n}=m(e),r=c(()=>e.size||n?.value?.Skeleton?.size),i=p(`Skeleton`,`-skeleton`,y,v,e,t);return{mergedClsPrefix:t,style:c(()=>{let t=i.value,{common:{cubicBezierEaseInOut:n}}=t,a=t.self,{color:o,colorEnd:s,borderRadius:c}=a,l,{circle:d,sharp:p,round:m,width:h,height:g,text:_,animated:v}=e,y=r.value;y!==void 0&&(l=a[u(`height`,y)]);let b=d?h??g??l:h,x=(d?h??g:g)??l;return{display:_?`inline-block`:``,verticalAlign:_?`-0.125em`:``,borderRadius:d?`50%`:m?`4096px`:p?``:c,width:typeof b==`number`?f(b):b,height:typeof x==`number`?f(x):x,animation:v?``:`none`,"--n-bezier":n,"--n-color-start":o,"--n-color-end":s}})}},render(){let{repeat:t,style:a,mergedClsPrefix:o,$attrs:s}=this,c=g(`div`,r({class:`${o}-skeleton`,style:a},s));return t>1?(i(),n(e,{key:1},[h(()=>d(t,null).map(e=>[c,`
`]))],64)):c}});export{x as t};