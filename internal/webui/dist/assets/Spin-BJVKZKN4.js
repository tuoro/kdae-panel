import{Ar as e,Dt as t,Fr as n,Ir as r,Mr as i,Or as a,Tn as o,Yr as s,_n as c,bn as l,et as u,g as d,hr as f,ii as p,kr as m,li as h,lr as g,mn as _,nn as v,pi as y,pr as b,tn as x,tt as S,ur as C,yr as w}from"./index-OSJaNWuD.js";import{i as T}from"./text-CFhAcuiv.js";var E=g([g(`@keyframes spin-rotate`,`
 from {
 transform: rotate(0);
 }
 to {
 transform: rotate(360deg);
 }
 `),C(`spin-container`,`
 position: relative;
 `,[C(`spin-body`,`
 position: absolute;
 top: 50%;
 left: 50%;
 transform: translateX(-50%) translateY(-50%);
 `,[t()])]),C(`spin-body`,`
 display: inline-flex;
 align-items: center;
 justify-content: center;
 flex-direction: column;
 `),C(`spin`,`
 display: inline-flex;
 height: var(--n-size);
 width: var(--n-size);
 font-size: var(--n-size);
 color: var(--n-color);
 `,[b(`rotate`,`
 animation: spin-rotate 2s linear infinite;
 `)]),C(`spin-description`,`
 display: inline-block;
 font-size: var(--n-font-size);
 color: var(--n-text-color);
 transition: color .3s var(--n-bezier);
 margin-top: 8px;
 `),C(`spin-content`,`
 opacity: 1;
 transition: opacity .3s var(--n-bezier);
 pointer-events: all;
 `,[b(`spinning`,`
 user-select: none;
 -webkit-user-select: none;
 pointer-events: none;
 opacity: var(--n-opacity-spinning);
 `)])]),D={small:20,medium:18,large:16},O={...x.props,contentClass:String,contentStyle:[Object,String],description:String,size:{type:[String,Number],default:`medium`},show:{type:Boolean,default:!0},rotate:{type:Boolean,default:!0},spinning:{type:Boolean,validator:()=>!0,default:void 0},delay:Number,...S,strokeWidth:Number},k=r({name:`Spin`,props:O,slots:Object,setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:n}=o(e),r=x(`Spin`,`-spin`,E,d,e,t),i=a(()=>{let{size:t}=e,{common:{cubicBezierEaseInOut:n},self:i}=r.value,{opacitySpinning:a,color:o,textColor:s}=i;return{"--n-bezier":n,"--n-opacity-spinning":a,"--n-size":typeof t==`number`?_(t):i[f(`size`,t)],"--n-color":o,"--n-text-color":s}}),s=n?v(`spin`,a(()=>{let{size:t}=e;return typeof t==`number`?String(t):t[0]}),i,e):void 0,c=T(e,[`spinning`,`show`]),l=h(!1);return p(t=>{let n;if(c.value){let{delay:r}=e;if(r){n=window.setTimeout(()=>{l.value=!0},r),t(()=>{clearTimeout(n)});return}}l.value=c.value}),{mergedClsPrefix:t,active:l,mergedStrokeWidth:a(()=>{let{strokeWidth:t}=e;if(t!==void 0)return t;let{size:n}=e;return D[typeof n==`number`?`medium`:n]}),cssVars:n?void 0:i,themeClass:s?.themeClass,onRender:s?.onRender}},render(){let{$slots:t,mergedClsPrefix:r,description:a}=this,o=t.icon&&this.rotate,d=(a||t.description)&&(s(),i(`div`,{class:c(`${r}-spin-description`)},[l(()=>a||t.description?.())],2)),f=t.icon?(s(),i(`div`,{key:1,class:c([`${r}-spin-body`,this.themeClass])},[m(`div`,{class:c([`${r}-spin`,o&&`${r}-spin--rotate`]),style:y(t.default?``:this.cssVars)},[l(()=>t.icon())],6),l(()=>d)],2)):(s(),i(`div`,{key:2,class:c([`${r}-spin-body`,this.themeClass])},[(s(),e(u,{clsPrefix:r,style:y(t.default?``:this.cssVars),stroke:this.stroke,"stroke-width":this.mergedStrokeWidth,radius:this.radius,scale:this.scale,class:c(`${r}-spin`)},null,8,[`clsPrefix`,`style`,`stroke`,`stroke-width`,`radius`,`scale`,`class`])),l(()=>d)],2));return this.onRender?.(),t.default?(s(),i(`div`,{key:3,class:c([`${r}-spin-container`,this.themeClass]),style:y(this.cssVars)},[m(`div`,{class:c([`${r}-spin-content`,this.active&&`${r}-spin-content--spinning`,this.contentClass]),style:y(this.contentStyle)},[l(()=>t.default?.())],6),n(w,{name:`fade-in-transition`},{default:()=>this.active?f:null},1024)],6)):f}});export{k as t};