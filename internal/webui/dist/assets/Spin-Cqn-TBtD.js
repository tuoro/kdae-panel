import{Cn as e,Dr as t,Dt as n,Fr as r,Jr as i,Or as a,Pr as o,_r as s,cr as c,dr as l,en as u,et as d,fn as f,hn as p,jr as m,kr as h,li as g,pi as _,pr as v,ri as y,sr as b,tn as x,tt as S,vn as C,y as w}from"./index-B-WChpzn.js";import{n as T}from"./text-CwUMYzn9.js";var E=b([b(`@keyframes spin-rotate`,`
 from {
 transform: rotate(0);
 }
 to {
 transform: rotate(360deg);
 }
 `),c(`spin-container`,`
 position: relative;
 `,[c(`spin-body`,`
 position: absolute;
 top: 50%;
 left: 50%;
 transform: translateX(-50%) translateY(-50%);
 `,[n()])]),c(`spin-body`,`
 display: inline-flex;
 align-items: center;
 justify-content: center;
 flex-direction: column;
 `),c(`spin`,`
 display: inline-flex;
 height: var(--n-size);
 width: var(--n-size);
 font-size: var(--n-size);
 color: var(--n-color);
 `,[l(`rotate`,`
 animation: spin-rotate 2s linear infinite;
 `)]),c(`spin-description`,`
 display: inline-block;
 font-size: var(--n-font-size);
 color: var(--n-text-color);
 transition: color .3s var(--n-bezier);
 margin-top: 8px;
 `),c(`spin-content`,`
 opacity: 1;
 transition: opacity .3s var(--n-bezier);
 pointer-events: all;
 `,[l(`spinning`,`
 user-select: none;
 -webkit-user-select: none;
 pointer-events: none;
 opacity: var(--n-opacity-spinning);
 `)])]),D={small:20,medium:18,large:16},O={...u.props,contentClass:String,contentStyle:[Object,String],description:String,size:{type:[String,Number],default:`medium`},show:{type:Boolean,default:!0},rotate:{type:Boolean,default:!0},spinning:{type:Boolean,validator:()=>!0,default:void 0},delay:Number,...S,strokeWidth:Number},k=r({name:`Spin`,props:O,slots:Object,setup(n){let{mergedClsPrefixRef:r,inlineThemeDisabled:i}=e(n),a=u(`Spin`,`-spin`,E,w,n,r),o=t(()=>{let{size:e}=n,{common:{cubicBezierEaseInOut:t},self:r}=a.value,{opacitySpinning:i,color:o,textColor:s}=r;return{"--n-bezier":t,"--n-opacity-spinning":i,"--n-size":typeof e==`number`?f(e):r[v(`size`,e)],"--n-color":o,"--n-text-color":s}}),s=i?x(`spin`,t(()=>{let{size:e}=n;return typeof e==`number`?String(e):e[0]}),o,n):void 0,c=T(n,[`spinning`,`show`]),l=g(!1);return y(e=>{let t;if(c.value){let{delay:r}=n;if(r){t=window.setTimeout(()=>{l.value=!0},r),e(()=>{clearTimeout(t)});return}}l.value=c.value}),{mergedClsPrefix:r,active:l,mergedStrokeWidth:t(()=>{let{strokeWidth:e}=n;if(e!==void 0)return e;let{size:t}=n;return D[typeof t==`number`?`medium`:t]}),cssVars:i?void 0:o,themeClass:s?.themeClass,onRender:s?.onRender}},render(){let{$slots:e,mergedClsPrefix:t,description:n}=this,r=e.icon&&this.rotate,c=(n||e.description)&&(i(),m(`div`,{class:p(`${t}-spin-description`)},[C(()=>n||e.description?.())],2)),l=e.icon?(i(),m(`div`,{key:1,class:p([`${t}-spin-body`,this.themeClass])},[a(`div`,{class:p([`${t}-spin`,r&&`${t}-spin--rotate`]),style:_(e.default?``:this.cssVars)},[C(()=>e.icon())],6),C(()=>c)],2)):(i(),m(`div`,{key:2,class:p([`${t}-spin-body`,this.themeClass])},[(i(),h(d,{clsPrefix:t,style:_(e.default?``:this.cssVars),stroke:this.stroke,"stroke-width":this.mergedStrokeWidth,radius:this.radius,scale:this.scale,class:p(`${t}-spin`)},null,8,[`clsPrefix`,`style`,`stroke`,`stroke-width`,`radius`,`scale`,`class`])),C(()=>c)],2));return this.onRender?.(),e.default?(i(),m(`div`,{key:3,class:p([`${t}-spin-container`,this.themeClass]),style:_(this.cssVars)},[a(`div`,{class:p([`${t}-spin-content`,this.active&&`${t}-spin-content--spinning`,this.contentClass]),style:_(this.contentStyle)},[C(()=>e.default?.())],6),o(s,{name:`fade-in-transition`},{default:()=>this.active?l:null},1024)],6)):l}});export{k as t};