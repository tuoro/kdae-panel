import{$ as e,Cn as t,Ir as n,Mr as r,Or as i,Rr as a,Tr as o,Vr as s,Yr as c,an as l,cr as u,en as d,fn as f,pr as p,rn as m,sr as h,vn as g}from"./index-DERPgnUh.js";var _=!1,v={name:`Skeleton`,common:m,self:function(e){let{heightSmall:t,heightMedium:n,heightLarge:r,borderRadius:i}=e;return{color:`#eee`,colorEnd:`#ddd`,borderRadius:i,heightSmall:t,heightMedium:n,heightLarge:r}}},y=h([u(`skeleton`,`
 height: 1em;
 width: 100%;
 transition:
 --n-color-start .3s var(--n-bezier),
 --n-color-end .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 animation: 2s skeleton-loading infinite cubic-bezier(0.36, 0, 0.64, 1);
 background-color: var(--n-color-start);
 `),h(`@keyframes skeleton-loading`,`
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
 `)]),b={...d.props,text:Boolean,round:Boolean,circle:Boolean,height:[String,Number],width:[String,Number],size:String,repeat:{type:Number,default:1},animated:{type:Boolean,default:!0},sharp:{type:Boolean,default:!0}},x=n({name:`Skeleton`,inheritAttrs:!1,props:b,setup(n){if(e&&window.CSS&&!_&&(_=!0,`registerProperty`in window?.CSS))try{CSS.registerProperty({name:`--n-color-start`,syntax:`<color>`,inherits:!1,initialValue:`#0000`}),CSS.registerProperty({name:`--n-color-end`,syntax:`<color>`,inherits:!1,initialValue:`#0000`})}catch{}let{mergedClsPrefixRef:r,mergedComponentPropsRef:a}=t(n),o=i(()=>n.size||a?.value?.Skeleton?.size),s=d(`Skeleton`,`-skeleton`,y,v,n,r);return{mergedClsPrefix:r,style:i(()=>{let e=s.value,{common:{cubicBezierEaseInOut:t}}=e,r=e.self,{color:i,colorEnd:a,borderRadius:c}=r,l,{circle:u,sharp:d,round:m,width:h,height:g,text:_,animated:v}=n,y=o.value;y!==void 0&&(l=r[p(`height`,y)]);let b=u?h??g??l:h,x=(u?h??g:g)??l;return{display:_?`inline-block`:``,verticalAlign:_?`-0.125em`:``,borderRadius:u?`50%`:m?`4096px`:d?``:c,width:typeof b==`number`?f(b):b,height:typeof x==`number`?f(x):x,animation:v?``:`none`,"--n-bezier":t,"--n-color-start":i,"--n-color-end":a}})}},render(){let{repeat:e,style:t,mergedClsPrefix:n,$attrs:i}=this,u=a(`div`,s({class:`${n}-skeleton`,style:t},i));return e>1?(c(),r(o,{key:1},[g(()=>l(e,null).map(e=>[u,`
`]))],64)):u}});export{x as t};