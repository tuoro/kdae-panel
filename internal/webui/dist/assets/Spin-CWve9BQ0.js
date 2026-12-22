import{Ar as e,Cn as t,Dt as n,Ir as r,Lr as i,Mr as a,Or as o,Zr as s,_r as c,b as l,cr as u,dr as d,en as f,et as p,fn as m,hn as h,kr as g,pi as _,pr as v,si as y,sr as b,tn as x,tt as S,vn as C,yi as w}from"./index-DOFOXb2E.js";import{i as T}from"./text-DYVsHF_C.js";var E=b([b(`@keyframes spin-rotate`,`
 from {
 transform: rotate(0);
 }
 to {
 transform: rotate(360deg);
 }
 `),u(`spin-container`,`
 position: relative;
 `,[u(`spin-body`,`
 position: absolute;
 top: 50%;
 left: 50%;
 transform: translateX(-50%) translateY(-50%);
 `,[n()])]),u(`spin-body`,`
 display: inline-flex;
 align-items: center;
 justify-content: center;
 flex-direction: column;
 `),u(`spin`,`
 display: inline-flex;
 height: var(--n-size);
 width: var(--n-size);
 font-size: var(--n-size);
 color: var(--n-color);
 `,[d(`rotate`,`
 animation: spin-rotate 2s linear infinite;
 `)]),u(`spin-description`,`
 display: inline-block;
 font-size: var(--n-font-size);
 color: var(--n-text-color);
 transition: color .3s var(--n-bezier);
 margin-top: 8px;
 `),u(`spin-content`,`
 opacity: 1;
 transition: opacity .3s var(--n-bezier);
 pointer-events: all;
 `,[d(`spinning`,`
 user-select: none;
 -webkit-user-select: none;
 pointer-events: none;
 opacity: var(--n-opacity-spinning);
 `)])]),D={small:20,medium:18,large:16},O={...f.props,contentClass:String,contentStyle:[Object,String],description:String,size:{type:[String,Number],default:`medium`},show:{type:Boolean,default:!0},rotate:{type:Boolean,default:!0},spinning:{type:Boolean,validator:()=>!0,default:void 0},delay:Number,...S,strokeWidth:Number},k=i({name:`Spin`,props:O,slots:Object,setup(e){let{mergedClsPrefixRef:n,inlineThemeDisabled:r}=t(e),i=f(`Spin`,`-spin`,E,l,e,n),a=o(()=>{let{size:t}=e,{common:{cubicBezierEaseInOut:n},self:r}=i.value,{opacitySpinning:a,color:o,textColor:s}=r;return{"--n-bezier":n,"--n-opacity-spinning":a,"--n-size":typeof t==`number`?m(t):r[v(`size`,t)],"--n-color":o,"--n-text-color":s}}),s=r?x(`spin`,o(()=>{let{size:t}=e;return typeof t==`number`?String(t):t[0]}),a,e):void 0,c=T(e,[`spinning`,`show`]),u=_(!1);return y(t=>{let n;if(c.value){let{delay:r}=e;if(r){n=window.setTimeout(()=>{u.value=!0},r),t(()=>{clearTimeout(n)});return}}u.value=c.value}),{mergedClsPrefix:n,active:u,mergedStrokeWidth:o(()=>{let{strokeWidth:t}=e;if(t!==void 0)return t;let{size:n}=e;return D[typeof n==`number`?`medium`:n]}),cssVars:r?void 0:a,themeClass:s?.themeClass,onRender:s?.onRender}},render(){let{$slots:t,mergedClsPrefix:n,description:i}=this,o=t.icon&&this.rotate,l=(i||t.description)&&(s(),a(`div`,{class:h(`${n}-spin-description`)},[C(()=>i||t.description?.())],2)),u=t.icon?(s(),a(`div`,{key:1,class:h([`${n}-spin-body`,this.themeClass])},[g(`div`,{class:h([`${n}-spin`,o&&`${n}-spin--rotate`]),style:w(t.default?``:this.cssVars)},[C(()=>t.icon())],6),C(()=>l)],2)):(s(),a(`div`,{key:2,class:h([`${n}-spin-body`,this.themeClass])},[(s(),e(p,{clsPrefix:n,style:w(t.default?``:this.cssVars),stroke:this.stroke,"stroke-width":this.mergedStrokeWidth,radius:this.radius,scale:this.scale,class:h(`${n}-spin`)},null,8,[`clsPrefix`,`style`,`stroke`,`stroke-width`,`radius`,`scale`,`class`])),C(()=>l)],2));return this.onRender?.(),t.default?(s(),a(`div`,{key:3,class:h([`${n}-spin-container`,this.themeClass]),style:w(this.cssVars)},[g(`div`,{class:h([`${n}-spin-content`,this.active&&`${n}-spin-content--spinning`,this.contentClass]),style:w(this.contentStyle)},[C(()=>t.default?.())],6),r(c,{name:`fade-in-transition`},{default:()=>this.active?u:null},1024)],6)):u}});export{k as t};