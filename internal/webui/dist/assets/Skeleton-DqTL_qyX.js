import{$ as e,Ir as t,Mr as n,Or as r,Rr as i,Tn as a,Tr as o,Vr as s,Yr as c,an as l,bn as u,hr as d,lr as f,mn as p,sn as m,tn as h,ur as g}from"./index-OSJaNWuD.js";var _=!1,v={name:`Skeleton`,common:l,self:function(e){let{heightSmall:t,heightMedium:n,heightLarge:r,borderRadius:i}=e;return{color:`#eee`,colorEnd:`#ddd`,borderRadius:i,heightSmall:t,heightMedium:n,heightLarge:r}}},y=f([g(`skeleton`,`
 height: 1em;
 width: 100%;
 transition:
 --n-color-start .3s var(--n-bezier),
 --n-color-end .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 animation: 2s skeleton-loading infinite cubic-bezier(0.36, 0, 0.64, 1);
 background-color: var(--n-color-start);
 `),f(`@keyframes skeleton-loading`,`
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
 `)]),b={...h.props,text:Boolean,round:Boolean,circle:Boolean,height:[String,Number],width:[String,Number],size:String,repeat:{type:Number,default:1},animated:{type:Boolean,default:!0},sharp:{type:Boolean,default:!0}},x=t({name:`Skeleton`,inheritAttrs:!1,props:b,setup(t){if(e&&window.CSS&&!_&&(_=!0,`registerProperty`in window?.CSS))try{CSS.registerProperty({name:`--n-color-start`,syntax:`<color>`,inherits:!1,initialValue:`#0000`}),CSS.registerProperty({name:`--n-color-end`,syntax:`<color>`,inherits:!1,initialValue:`#0000`})}catch{}let{mergedClsPrefixRef:n,mergedComponentPropsRef:i}=a(t),o=r(()=>t.size||i?.value?.Skeleton?.size),s=h(`Skeleton`,`-skeleton`,y,v,t,n);return{mergedClsPrefix:n,style:r(()=>{let e=s.value,{common:{cubicBezierEaseInOut:n}}=e,r=e.self,{color:i,colorEnd:a,borderRadius:c}=r,l,{circle:u,sharp:f,round:m,width:h,height:g,text:_,animated:v}=t,y=o.value;y!==void 0&&(l=r[d(`height`,y)]);let b=u?h??g??l:h,x=(u?h??g:g)??l;return{display:_?`inline-block`:``,verticalAlign:_?`-0.125em`:``,borderRadius:u?`50%`:m?`4096px`:f?``:c,width:typeof b==`number`?p(b):b,height:typeof x==`number`?p(x):x,animation:v?``:`none`,"--n-bezier":n,"--n-color-start":i,"--n-color-end":a}})}},render(){let{repeat:e,style:t,mergedClsPrefix:r,$attrs:a}=this,l=i(`div`,s({class:`${r}-skeleton`,style:t},a));return e>1?(c(),n(o,{key:1},[u(()=>m(e,null).map(e=>[l,`
`]))],64)):l}});export{x as t};