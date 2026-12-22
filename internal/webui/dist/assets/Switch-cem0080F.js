import{Ar as e,At as t,Cn as n,Ir as r,Mr as i,Nt as a,Or as o,Rt as s,Vr as c,Yr as l,at as u,cr as d,dr as f,en as p,et as m,fn as h,fr as g,hn as _,kr as v,li as y,ln as b,nt as x,on as S,pi as C,pr as w,rn as T,rt as E,sr as D,tn as O,ui as k,ur as A,v as j,vn as M}from"./index-DERPgnUh.js";import{o as N}from"./Space-BpNyA_Gc.js";var P={name:`Switch`,common:T,self:function(e){let{primaryColor:t,opacityDisabled:n,borderRadius:r,textColor3:i}=e;return{...j,iconColor:i,textColor:`white`,loadingColor:t,opacityDisabled:n,railColor:`rgba(0, 0, 0, .14)`,railColorActive:t,buttonBoxShadow:`0 1px 4px 0 rgba(0, 0, 0, 0.3), inset 0 0 1px 0 rgba(0, 0, 0, 0.05)`,buttonColor:`#FFF`,railBorderRadiusSmall:r,railBorderRadiusMedium:r,railBorderRadiusLarge:r,buttonBorderRadiusSmall:r,buttonBorderRadiusMedium:r,buttonBorderRadiusLarge:r,boxShadowFocus:`0 0 0 2px ${S(t,{alpha:.2})}`}}},F=d(`switch`,`
 height: var(--n-height);
 min-width: var(--n-width);
 vertical-align: middle;
 user-select: none;
 -webkit-user-select: none;
 display: inline-flex;
 outline: none;
 justify-content: center;
 align-items: center;
`,[A(`children-placeholder`,`
 height: var(--n-rail-height);
 display: flex;
 flex-direction: column;
 overflow: hidden;
 pointer-events: none;
 visibility: hidden;
 `),A(`rail-placeholder`,`
 display: flex;
 flex-wrap: none;
 `),A(`button-placeholder`,`
 width: calc(1.75 * var(--n-rail-height));
 height: var(--n-rail-height);
 `),d(`base-loading`,`
 position: absolute;
 top: 50%;
 left: 50%;
 transform: translateX(-50%) translateY(-50%);
 font-size: calc(var(--n-button-width) - 4px);
 color: var(--n-loading-color);
 transition: color .3s var(--n-bezier);
 `,[x({left:`50%`,top:`50%`,originalTransform:`translateX(-50%) translateY(-50%)`})]),A(`checked, unchecked`,`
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
 `),A(`checked`,`
 right: 0;
 padding-right: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),A(`unchecked`,`
 left: 0;
 justify-content: flex-end;
 padding-left: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),D(`&:focus`,[A(`rail`,`
 box-shadow: var(--n-box-shadow-focus);
 `)]),f(`round`,[A(`rail`,`border-radius: calc(var(--n-rail-height) / 2);`,[A(`button`,`border-radius: calc(var(--n-button-height) / 2);`)])]),g(`disabled`,[g(`icon`,[f(`rubber-band`,[f(`pressed`,[A(`rail`,[A(`button`,`max-width: var(--n-button-width-pressed);`)])]),A(`rail`,[D(`&:active`,[A(`button`,`max-width: var(--n-button-width-pressed);`)])]),f(`active`,[f(`pressed`,[A(`rail`,[A(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])]),A(`rail`,[D(`&:active`,[A(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])])])])])]),f(`active`,[A(`rail`,[A(`button`,`left: calc(100% - var(--n-button-width) - var(--n-offset))`)])]),A(`rail`,`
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
 `,[A(`button-icon`,`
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
 `,[x()]),A(`button`,`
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
 `)]),f(`active`,[A(`rail`,`background-color: var(--n-rail-color-active);`)]),f(`loading`,[A(`rail`,`
 cursor: wait;
 `)]),f(`disabled`,[A(`rail`,`
 cursor: not-allowed;
 opacity: .5;
 `)])]),I=[`aria-checked`,`tabindex`,`onClick`,`onFocus`,`onBlur`,`onKeyup`,`onKeydown`],L={...p.props,size:String,value:{type:[String,Number,Boolean],default:void 0},loading:Boolean,defaultValue:{type:[String,Number,Boolean],default:!1},disabled:{type:Boolean,default:void 0},round:{type:Boolean,default:!0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],checkedValue:{type:[String,Number,Boolean],default:!0},uncheckedValue:{type:[String,Number,Boolean],default:!1},railStyle:Function,rubberBand:{type:Boolean,default:!0},spinProps:Object,onChange:[Function,Array]},R,z=r({name:`Switch`,props:L,slots:Object,setup(e){R===void 0&&(R=typeof CSS<`u`?CSS.supports!==void 0&&CSS.supports(`width`,`max(1px)`):!0);let{mergedClsPrefixRef:t,inlineThemeDisabled:r,mergedComponentPropsRef:i}=n(e),a=p(`Switch`,`-switch`,F,P,e,t),c=u(e,{mergedSize(t){return e.size===void 0?t?t.mergedSize.value:i?.value?.Switch?.size||`medium`:e.size}}),{mergedSizeRef:l,mergedDisabledRef:d}=c,f=y(e.defaultValue),m=k(e,`value`),g=N(m,f),_=o(()=>g.value===e.checkedValue),v=y(!1),x=y(!1),S=o(()=>{let{railStyle:t}=e;if(t)return t({focused:x.value,checked:_.value})});function C(t){let{"onUpdate:value":n,onChange:r,onUpdateValue:i}=e,{nTriggerFormInput:a,nTriggerFormChange:o}=c;n&&s(n,t),i&&s(i,t),r&&s(r,t),f.value=t,a(),o()}let T=o(()=>{let{value:e}=l,{self:{opacityDisabled:t,railColor:n,railColorActive:r,buttonBoxShadow:i,buttonColor:o,boxShadowFocus:s,loadingColor:c,textColor:u,iconColor:d,[w(`buttonHeight`,e)]:f,[w(`buttonWidth`,e)]:p,[w(`buttonWidthPressed`,e)]:m,[w(`railHeight`,e)]:g,[w(`railWidth`,e)]:_,[w(`railBorderRadius`,e)]:v,[w(`buttonBorderRadius`,e)]:y},common:{cubicBezierEaseInOut:x}}=a.value,S,C,T;return R?(S=`calc((${g} - ${f}) / 2)`,C=`max(${g}, ${f})`,T=`max(${_}, calc(${_} + ${f} - ${g}))`):(S=h((b(g)-b(f))/2),C=h(Math.max(b(g),b(f))),T=b(g)>b(f)?_:h(b(_)+b(f)-b(g))),{"--n-bezier":x,"--n-button-border-radius":y,"--n-button-box-shadow":i,"--n-button-color":o,"--n-button-width":p,"--n-button-width-pressed":m,"--n-button-height":f,"--n-height":C,"--n-offset":S,"--n-opacity-disabled":t,"--n-rail-border-radius":v,"--n-rail-color":n,"--n-rail-color-active":r,"--n-rail-height":g,"--n-rail-width":_,"--n-width":T,"--n-box-shadow-focus":s,"--n-loading-color":c,"--n-text-color":u,"--n-icon-color":d}}),E=r?O(`switch`,o(()=>l.value[0]),T,e):void 0;return{handleClick:function(){e.loading||d.value||(g.value===e.checkedValue?C(e.uncheckedValue):C(e.checkedValue))},handleBlur:function(){x.value=!1,function(){let{nTriggerFormBlur:e}=c;e()}(),v.value=!1},handleFocus:function(){x.value=!0,function(){let{nTriggerFormFocus:e}=c;e()}()},handleKeyup:function(t){e.loading||d.value||t.key===` `&&(g.value===e.checkedValue?C(e.uncheckedValue):C(e.checkedValue),v.value=!1)},handleKeydown:function(t){e.loading||d.value||t.key===` `&&(t.preventDefault(),v.value=!0)},mergedRailStyle:S,pressed:v,mergedClsPrefix:t,mergedValue:g,checked:_,mergedDisabled:d,cssVars:r?void 0:T,themeClass:E?.themeClass,onRender:E?.onRender}},render(){let{mergedClsPrefix:n,mergedDisabled:r,checked:o,mergedRailStyle:s,onRender:u,$slots:d}=this;u?.();let{checked:f,unchecked:p,icon:h,"checked-icon":g,"unchecked-icon":y}=d,b=!(t(h)&&t(g)&&t(y));return l(),i(`div`,{role:`switch`,"aria-checked":o,class:_([`${n}-switch`,this.themeClass,b&&`${n}-switch--icon`,o&&`${n}-switch--active`,r&&`${n}-switch--disabled`,this.round&&`${n}-switch--round`,this.loading&&`${n}-switch--loading`,this.pressed&&`${n}-switch--pressed`,this.rubberBand&&`${n}-switch--rubber-band`]),tabindex:this.mergedDisabled?void 0:0,style:C(this.cssVars),onClick:this.handleClick,onFocus:this.handleFocus,onBlur:this.handleBlur,onKeyup:this.handleKeyup,onKeydown:this.handleKeydown},[v(`div`,{class:_(`${n}-switch__rail`),"aria-hidden":`true`,style:C(s)},[M(()=>a(f,e=>a(p,t=>e||t?(l(),i(`div`,{key:4,"aria-hidden":!0,class:_(`${n}-switch__children-placeholder`)},[v(`div`,{class:_(`${n}-switch__rail-placeholder`)},[v(`div`,{class:_(`${n}-switch__button-placeholder`)},null,2),M(()=>e)],2),v(`div`,{class:_(`${n}-switch__rail-placeholder`)},[v(`div`,{class:_(`${n}-switch__button-placeholder`)},null,2),M(()=>t)],2)],2)):null))),v(`div`,{class:_(`${n}-switch__button`)},[M(()=>a(h,t=>a(g,r=>a(y,a=>(l(),e(E,null,{default:()=>this.loading?(l(),e(m,c({key:`loading`,clsPrefix:n,strokeWidth:20},this.spinProps),null,16,[`clsPrefix`])):this.checked&&(r||t)?(l(),i(`div`,{class:_(`${n}-switch__button-icon`),key:r?`checked-icon`:`icon`},[M(()=>r||t)],2)):!this.checked&&(a||t)?(l(),i(`div`,{class:_(`${n}-switch__button-icon`),key:a?`unchecked-icon`:`icon`},[M(()=>a||t)],2)):null},1024)))))),M(()=>a(f,e=>e&&(l(),i(`div`,{key:`checked`,class:_(`${n}-switch__checked`)},[M(()=>e)],2)))),M(()=>a(p,e=>e&&(l(),i(`div`,{key:`unchecked`,class:_(`${n}-switch__unchecked`)},[M(()=>e)],2))))],2)],6)],46,I)}});export{z as t};