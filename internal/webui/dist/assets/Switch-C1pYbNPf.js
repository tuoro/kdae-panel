import{Ar as e,G as t,Ht as n,J as r,Kn as i,Ot as a,Qn as o,Qr as s,Qt as c,Rr as l,Vt as u,Wt as d,X as f,Xn as p,Yn as m,Yt as h,Zn as g,_r as _,cn as v,ei as y,gr as b,hr as x,ii as S,q as C,qn as w,qt as T,rn as E,tn as D,v as O,wr as k,wt as A,xt as j,yr as M}from"./index-B_gAJm_P.js";import{C as N}from"./TrashOutline-CMDeQlzM.js";var P={name:`Switch`,common:d,self:function(e){let{primaryColor:t,opacityDisabled:n,borderRadius:r,textColor3:i}=e;return{...O,iconColor:i,textColor:`white`,loadingColor:t,opacityDisabled:n,railColor:`rgba(0, 0, 0, .14)`,railColorActive:t,buttonBoxShadow:`0 1px 4px 0 rgba(0, 0, 0, 0.3), inset 0 0 1px 0 rgba(0, 0, 0, 0.05)`,buttonColor:`#FFF`,railBorderRadiusSmall:r,railBorderRadiusMedium:r,railBorderRadiusLarge:r,buttonBorderRadiusSmall:r,buttonBorderRadiusMedium:r,buttonBorderRadiusLarge:r,boxShadowFocus:`0 0 0 2px ${T(t,{alpha:.2})}`}}},F=w(`switch`,`
 height: var(--n-height);
 min-width: var(--n-width);
 vertical-align: middle;
 user-select: none;
 -webkit-user-select: none;
 display: inline-flex;
 outline: none;
 justify-content: center;
 align-items: center;
`,[m(`children-placeholder`,`
 height: var(--n-rail-height);
 display: flex;
 flex-direction: column;
 overflow: hidden;
 pointer-events: none;
 visibility: hidden;
 `),m(`rail-placeholder`,`
 display: flex;
 flex-wrap: none;
 `),m(`button-placeholder`,`
 width: calc(1.75 * var(--n-rail-height));
 height: var(--n-rail-height);
 `),w(`base-loading`,`
 position: absolute;
 top: 50%;
 left: 50%;
 transform: translateX(-50%) translateY(-50%);
 font-size: calc(var(--n-button-width) - 4px);
 color: var(--n-loading-color);
 transition: color .3s var(--n-bezier);
 `,[C({left:`50%`,top:`50%`,originalTransform:`translateX(-50%) translateY(-50%)`})]),m(`checked, unchecked`,`
 transition: color .3s var(--n-bezier);
 color: var(--n-text-color);
 box-sizing: border-box;
 position: absolute;
 white-space: nowrap;
 top: 0;
 bottom: 0;
 display: flex;
 align-items: center;
 line-height: 1;
 `),m(`checked`,`
 right: 0;
 padding-right: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),m(`unchecked`,`
 left: 0;
 justify-content: flex-end;
 padding-left: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),i(`&:focus`,[m(`rail`,`
 box-shadow: var(--n-box-shadow-focus);
 `)]),p(`round`,[m(`rail`,`border-radius: calc(var(--n-rail-height) / 2);`,[m(`button`,`border-radius: calc(var(--n-button-height) / 2);`)])]),g(`disabled`,[g(`icon`,[p(`rubber-band`,[p(`pressed`,[m(`rail`,[m(`button`,`max-width: var(--n-button-width-pressed);`)])]),m(`rail`,[i(`&:active`,[m(`button`,`max-width: var(--n-button-width-pressed);`)])]),p(`active`,[p(`pressed`,[m(`rail`,[m(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])]),m(`rail`,[i(`&:active`,[m(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])])])])])]),p(`active`,[m(`rail`,[m(`button`,`left: calc(100% - var(--n-button-width) - var(--n-offset))`)])]),m(`rail`,`
 overflow: hidden;
 height: var(--n-rail-height);
 min-width: var(--n-rail-width);
 border-radius: var(--n-rail-border-radius);
 cursor: pointer;
 position: relative;
 transition:
 opacity .3s var(--n-bezier),
 background .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier);
 background-color: var(--n-rail-color);
 `,[m(`button-icon`,`
 color: var(--n-icon-color);
 transition: color .3s var(--n-bezier);
 font-size: calc(var(--n-button-height) - 4px);
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 display: flex;
 justify-content: center;
 align-items: center;
 line-height: 1;
 `,[C()]),m(`button`,`
 align-items: center; 
 top: var(--n-offset);
 left: var(--n-offset);
 height: var(--n-button-height);
 width: var(--n-button-width-pressed);
 max-width: var(--n-button-width);
 border-radius: var(--n-button-border-radius);
 background-color: var(--n-button-color);
 box-shadow: var(--n-button-box-shadow);
 box-sizing: border-box;
 cursor: inherit;
 content: "";
 position: absolute;
 transition:
 background-color .3s var(--n-bezier),
 left .3s var(--n-bezier),
 opacity .3s var(--n-bezier),
 max-width .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier);
 `)]),p(`active`,[m(`rail`,`background-color: var(--n-rail-color-active);`)]),p(`loading`,[m(`rail`,`
 cursor: wait;
 `)]),p(`disabled`,[m(`rail`,`
 cursor: not-allowed;
 opacity: .5;
 `)])]),I=[`aria-checked`,`tabindex`,`onClick`,`onFocus`,`onBlur`,`onKeyup`,`onKeydown`],L={...u.props,size:String,value:{type:[String,Number,Boolean],default:void 0},loading:Boolean,defaultValue:{type:[String,Number,Boolean],default:!1},disabled:{type:Boolean,default:void 0},round:{type:Boolean,default:!0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],checkedValue:{type:[String,Number,Boolean],default:!0},uncheckedValue:{type:[String,Number,Boolean],default:!1},railStyle:Function,rubberBand:{type:Boolean,default:!0},spinProps:Object,onChange:[Function,Array]},R,z=k({name:`Switch`,props:L,slots:Object,setup(e){R===void 0&&(R=typeof CSS<`u`?CSS.supports!==void 0&&CSS.supports(`width`,`max(1px)`):!0);let{mergedClsPrefixRef:t,inlineThemeDisabled:r,mergedComponentPropsRef:i}=v(e),l=u(`Switch`,`-switch`,F,P,e,t),d=f(e,{mergedSize(t){return e.size===void 0?t?t.mergedSize.value:i?.value?.Switch?.size||`medium`:e.size}}),{mergedSizeRef:p,mergedDisabledRef:m}=d,g=s(e.defaultValue),_=y(e,`value`),b=N(_,g),S=x(()=>b.value===e.checkedValue),C=s(!1),w=s(!1),T=x(()=>{let{railStyle:t}=e;if(t)return t({focused:w.value,checked:S.value})});function E(t){let{"onUpdate:value":n,onChange:r,onUpdateValue:i}=e,{nTriggerFormInput:o,nTriggerFormChange:s}=d;n&&a(n,t),i&&a(i,t),r&&a(r,t),g.value=t,o(),s()}let D=x(()=>{let{value:e}=p,{self:{opacityDisabled:t,railColor:n,railColorActive:r,buttonBoxShadow:i,buttonColor:a,boxShadowFocus:s,loadingColor:u,textColor:d,iconColor:f,[o(`buttonHeight`,e)]:m,[o(`buttonWidth`,e)]:g,[o(`buttonWidthPressed`,e)]:_,[o(`railHeight`,e)]:v,[o(`railWidth`,e)]:y,[o(`railBorderRadius`,e)]:b,[o(`buttonBorderRadius`,e)]:x},common:{cubicBezierEaseInOut:S}}=l.value,C,w,T;return R?(C=`calc((${v} - ${m}) / 2)`,w=`max(${v}, ${m})`,T=`max(${y}, calc(${y} + ${m} - ${v}))`):(C=c((h(v)-h(m))/2),w=c(Math.max(h(v),h(m))),T=h(v)>h(m)?y:c(h(y)+h(m)-h(v))),{"--n-bezier":S,"--n-button-border-radius":x,"--n-button-box-shadow":i,"--n-button-color":a,"--n-button-width":g,"--n-button-width-pressed":_,"--n-button-height":m,"--n-height":w,"--n-offset":C,"--n-opacity-disabled":t,"--n-rail-border-radius":b,"--n-rail-color":n,"--n-rail-color-active":r,"--n-rail-height":v,"--n-rail-width":y,"--n-width":T,"--n-box-shadow-focus":s,"--n-loading-color":u,"--n-text-color":d,"--n-icon-color":f}}),O=r?n(`switch`,x(()=>p.value[0]),D,e):void 0;return{handleClick:function(){e.loading||m.value||(b.value===e.checkedValue?E(e.uncheckedValue):E(e.checkedValue))},handleBlur:function(){w.value=!1,function(){let{nTriggerFormBlur:e}=d;e()}(),C.value=!1},handleFocus:function(){w.value=!0,function(){let{nTriggerFormFocus:e}=d;e()}()},handleKeyup:function(t){e.loading||m.value||t.key===` `&&(b.value===e.checkedValue?E(e.uncheckedValue):E(e.checkedValue),C.value=!1)},handleKeydown:function(t){e.loading||m.value||t.key===` `&&(t.preventDefault(),C.value=!0)},mergedRailStyle:T,pressed:C,mergedClsPrefix:t,mergedValue:b,checked:S,mergedDisabled:m,cssVars:r?void 0:D,themeClass:O?.themeClass,onRender:O?.onRender}},render(){let{mergedClsPrefix:n,mergedDisabled:i,checked:a,mergedRailStyle:o,onRender:s,$slots:c}=this;s?.();let{checked:u,unchecked:d,icon:f,"checked-icon":p,"unchecked-icon":m}=c,h=!(j(f)&&j(p)&&j(m));return l(),M(`div`,{role:`switch`,"aria-checked":a,class:D([`${n}-switch`,this.themeClass,h&&`${n}-switch--icon`,a&&`${n}-switch--active`,i&&`${n}-switch--disabled`,this.round&&`${n}-switch--round`,this.loading&&`${n}-switch--loading`,this.pressed&&`${n}-switch--pressed`,this.rubberBand&&`${n}-switch--rubber-band`]),tabindex:this.mergedDisabled?void 0:0,style:S(this.cssVars),onClick:this.handleClick,onFocus:this.handleFocus,onBlur:this.handleBlur,onKeyup:this.handleKeyup,onKeydown:this.handleKeydown},[b(`div`,{class:D(`${n}-switch__rail`),"aria-hidden":`true`,style:S(o)},[E(()=>A(u,e=>A(d,t=>e||t?(l(),M(`div`,{key:4,"aria-hidden":!0,class:D(`${n}-switch__children-placeholder`)},[b(`div`,{class:D(`${n}-switch__rail-placeholder`)},[b(`div`,{class:D(`${n}-switch__button-placeholder`)},null,2),E(()=>e)],2),b(`div`,{class:D(`${n}-switch__rail-placeholder`)},[b(`div`,{class:D(`${n}-switch__button-placeholder`)},null,2),E(()=>t)],2)],2)):null))),b(`div`,{class:D(`${n}-switch__button`)},[E(()=>A(f,i=>A(p,a=>A(m,o=>(l(),_(r,null,{default:()=>this.loading?(l(),_(t,e({key:`loading`,clsPrefix:n,strokeWidth:20},this.spinProps),null,16,[`clsPrefix`])):this.checked&&(a||i)?(l(),M(`div`,{class:D(`${n}-switch__button-icon`),key:a?`checked-icon`:`icon`},[E(()=>a||i)],2)):!this.checked&&(o||i)?(l(),M(`div`,{class:D(`${n}-switch__button-icon`),key:o?`unchecked-icon`:`icon`},[E(()=>o||i)],2)):null},1024)))))),E(()=>A(u,e=>e&&(l(),M(`div`,{key:`checked`,class:D(`${n}-switch__checked`)},[E(()=>e)],2)))),E(()=>A(d,e=>e&&(l(),M(`div`,{key:`unchecked`,class:D(`${n}-switch__unchecked`)},[E(()=>e)],2))))],2)],6)],46,I)}});export{z as t};