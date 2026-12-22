import{$ as e,Br as t,Cn as n,Dr as r,Fr as i,Jr as a,Lr as o,an as s,cr as c,en as l,fn as u,jr as d,pr as f,rn as p,sr as m,vn as h,wr as g}from"./index-B-WChpzn.js";var _=!1,v={name:`Skeleton`,common:p,self:function(e){let{heightSmall:t,heightMedium:n,heightLarge:r,borderRadius:i}=e;return{color:`#eee`,colorEnd:`#ddd`,borderRadius:i,heightSmall:t,heightMedium:n,heightLarge:r}}},y=m([c(`skeleton`,`
 height: 1em;
 width: 100%;
 transition:
 --n-color-start .3s var(--n-bezier),
 --n-color-end .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 animation: 2s skeleton-loading infinite cubic-bezier(0.36, 0, 0.64, 1);
 background-color: var(--n-color-start);
 `),m(`@keyframes skeleton-loading`,`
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
 `)]),b={...l.props,text:Boolean,round:Boolean,circle:Boolean,height:[String,Number],width:[String,Number],size:String,repeat:{type:Number,default:1},animated:{type:Boolean,default:!0},sharp:{type:Boolean,default:!0}},x=i({name:`Skeleton`,inheritAttrs:!1,props:b,setup(t){if(e&&window.CSS&&!_&&(_=!0,`registerProperty`in window?.CSS))try{CSS.registerProperty({name:`--n-color-start`,syntax:`<color>`,inherits:!1,initialValue:`#0000`}),CSS.registerProperty({name:`--n-color-end`,syntax:`<color>`,inherits:!1,initialValue:`#0000`})}catch{}let{mergedClsPrefixRef:i,mergedComponentPropsRef:a}=n(t),o=r(()=>t.size||a?.value?.Skeleton?.size),s=l(`Skeleton`,`-skeleton`,y,v,t,i);return{mergedClsPrefix:i,style:r(()=>{let e=s.value,{common:{cubicBezierEaseInOut:n}}=e,r=e.self,{color:i,colorEnd:a,borderRadius:c}=r,l,{circle:d,sharp:p,round:m,width:h,height:g,text:_,animated:v}=t,y=o.value;y!==void 0&&(l=r[f(`height`,y)]);let b=d?h??g??l:h,x=(d?h??g:g)??l;return{display:_?`inline-block`:``,verticalAlign:_?`-0.125em`:``,borderRadius:d?`50%`:m?`4096px`:p?``:c,width:typeof b==`number`?u(b):b,height:typeof x==`number`?u(x):x,animation:v?``:`none`,"--n-bezier":n,"--n-color-start":i,"--n-color-end":a}})}},render(){let{repeat:e,style:n,mergedClsPrefix:r,$attrs:i}=this,c=o(`div`,t({class:`${r}-skeleton`,style:n},i));return e>1?(a(),d(g,{key:1},[h(()=>s(e,null).map(e=>[c,`
`]))],64)):c}});export{x as t};