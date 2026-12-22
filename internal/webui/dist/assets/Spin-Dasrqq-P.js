import{Ar as e,Dn as t,Lr as n,Mr as r,Pr as i,Rr as a,Sn as o,Zr as s,_r as c,di as l,dr as u,fr as d,gn as f,hi as p,hr as m,in as h,jr as g,kt as _,nt as v,oi as y,rn as b,rt as x,v as S,xr as C,yn as w}from"./index-6tnULBUj.js";import{i as T}from"./text-BMnJVtRE.js";var E=u([u(`@keyframes spin-rotate`,`
 from {
 transform: rotate(0);
 }
 to {
 transform: rotate(360deg);
 }
 `),d(`spin-container`,`
 position: relative;
 `,[d(`spin-body`,`
 position: absolute;
 top: 50%;
 left: 50%;
 transform: translateX(-50%) translateY(-50%);
 `,[_()])]),d(`spin-body`,`
 display: inline-flex;
 align-items: center;
 justify-content: center;
 flex-direction: column;
 `),d(`spin`,`
 display: inline-flex;
 height: var(--n-size);
 width: var(--n-size);
 font-size: var(--n-size);
 color: var(--n-color);
 `,[m(`rotate`,`
 animation: spin-rotate 2s linear infinite;
 `)]),d(`spin-description`,`
 display: inline-block;
 font-size: var(--n-font-size);
 color: var(--n-text-color);
 transition: color .3s var(--n-bezier);
 margin-top: 8px;
 `),d(`spin-content`,`
 opacity: 1;
 transition: opacity .3s var(--n-bezier);
 pointer-events: all;
 `,[m(`spinning`,`
 user-select: none;
 -webkit-user-select: none;
 pointer-events: none;
 opacity: var(--n-opacity-spinning);
 `)])]),D={small:20,medium:18,large:16},O={...b.props,contentClass:String,contentStyle:[Object,String],description:String,size:{type:[String,Number],default:`medium`},show:{type:Boolean,default:!0},rotate:{type:Boolean,default:!0},spinning:{type:Boolean,validator:()=>!0,default:void 0},delay:Number,...x,strokeWidth:Number},k=a({name:`Spin`,props:O,slots:Object,setup(n){let{mergedClsPrefixRef:r,inlineThemeDisabled:i}=t(n),a=b(`Spin`,`-spin`,E,S,n,r),o=e(()=>{let{size:e}=n,{common:{cubicBezierEaseInOut:t},self:r}=a.value,{opacitySpinning:i,color:o,textColor:s}=r;return{"--n-bezier":t,"--n-opacity-spinning":i,"--n-size":typeof e==`number`?f(e):r[c(`size`,e)],"--n-color":o,"--n-text-color":s}}),s=i?h(`spin`,e(()=>{let{size:e}=n;return typeof e==`number`?String(e):e[0]}),o,n):void 0,u=T(n,[`spinning`,`show`]),d=l(!1);return y(e=>{let t;if(u.value){let{delay:r}=n;if(r){t=window.setTimeout(()=>{d.value=!0},r),e(()=>{clearTimeout(t)});return}}d.value=u.value}),{mergedClsPrefix:r,active:d,mergedStrokeWidth:e(()=>{let{strokeWidth:e}=n;if(e!==void 0)return e;let{size:t}=n;return D[typeof t==`number`?`medium`:t]}),cssVars:i?void 0:o,themeClass:s?.themeClass,onRender:s?.onRender}},render(){let{$slots:e,mergedClsPrefix:t,description:a}=this,c=e.icon&&this.rotate,l=(a||e.description)&&(s(),i(`div`,{class:w(`${t}-spin-description`)},[o(()=>a||e.description?.())],2)),u=e.icon?(s(),i(`div`,{key:1,class:w([`${t}-spin-body`,this.themeClass])},[g(`div`,{class:w([`${t}-spin`,c&&`${t}-spin--rotate`]),style:p(e.default?``:this.cssVars)},[o(()=>e.icon())],6),o(()=>l)],2)):(s(),i(`div`,{key:2,class:w([`${t}-spin-body`,this.themeClass])},[(s(),r(v,{clsPrefix:t,style:p(e.default?``:this.cssVars),stroke:this.stroke,"stroke-width":this.mergedStrokeWidth,radius:this.radius,scale:this.scale,class:w(`${t}-spin`)},null,8,[`clsPrefix`,`style`,`stroke`,`stroke-width`,`radius`,`scale`,`class`])),o(()=>l)],2));return this.onRender?.(),e.default?(s(),i(`div`,{key:3,class:w([`${t}-spin-container`,this.themeClass]),style:p(this.cssVars)},[g(`div`,{class:w([`${t}-spin-content`,this.active&&`${t}-spin-content--spinning`,this.contentClass]),style:p(this.contentStyle)},[o(()=>e.default?.())],6),n(C,{name:`fade-in-transition`},{default:()=>this.active?u:null},1024)],6)):u}});export{k as t};