import{Ar as e,Nr as t,Pt as n,Qr as r,Rr as i,Wr as a,cr as o,dr as s,fr as c,gi as l,gn as u,in as d,it as f,jr as p,jt as m,kr as h,lr as g,mi as _,mr as v,nn as y,ot as b,pn as x,pr as S,rt as C,sn as w,tn as T,tt as E,un as D,wn as O,y as k,yi as A,yn as j,zt as M}from"./index-BkCXY-nH.js";import{a as N}from"./text-Delc6L4f.js";var P={name:`Switch`,common:d,self:function(e){let{primaryColor:t,opacityDisabled:n,borderRadius:r,textColor3:i}=e;return{...k,iconColor:i,textColor:`white`,loadingColor:t,opacityDisabled:n,railColor:`rgba(0, 0, 0, .14)`,railColorActive:t,buttonBoxShadow:`0 1px 4px 0 rgba(0, 0, 0, 0.3), inset 0 0 1px 0 rgba(0, 0, 0, 0.05)`,buttonColor:`#FFF`,railBorderRadiusSmall:r,railBorderRadiusMedium:r,railBorderRadiusLarge:r,buttonBorderRadiusSmall:r,buttonBorderRadiusMedium:r,buttonBorderRadiusLarge:r,boxShadowFocus:`0 0 0 2px ${w(t,{alpha:.2})}`}}},F=g(`switch`,`
 height: var(--n-height);
 min-width: var(--n-width);
 vertical-align: middle;
 user-select: none;
 -webkit-user-select: none;
 display: inline-flex;
 outline: none;
 justify-content: center;
 align-items: center;
`,[s(`children-placeholder`,`
 height: var(--n-rail-height);
 display: flex;
 flex-direction: column;
 overflow: hidden;
 pointer-events: none;
 visibility: hidden;
 `),s(`rail-placeholder`,`
 display: flex;
 flex-wrap: none;
 `),s(`button-placeholder`,`
 width: calc(1.75 * var(--n-rail-height));
 height: var(--n-rail-height);
 `),g(`base-loading`,`
 position: absolute;
 top: 50%;
 left: 50%;
 transform: translateX(-50%) translateY(-50%);
 font-size: calc(var(--n-button-width) - 4px);
 color: var(--n-loading-color);
 transition: color .3s var(--n-bezier);
 `,[C({left:`50%`,top:`50%`,originalTransform:`translateX(-50%) translateY(-50%)`})]),s(`checked, unchecked`,`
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
 `),s(`checked`,`
 right: 0;
 padding-right: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),s(`unchecked`,`
 left: 0;
 justify-content: flex-end;
 padding-left: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),o(`&:focus`,[s(`rail`,`
 box-shadow: var(--n-box-shadow-focus);
 `)]),c(`round`,[s(`rail`,`border-radius: calc(var(--n-rail-height) / 2);`,[s(`button`,`border-radius: calc(var(--n-button-height) / 2);`)])]),S(`disabled`,[S(`icon`,[c(`rubber-band`,[c(`pressed`,[s(`rail`,[s(`button`,`max-width: var(--n-button-width-pressed);`)])]),s(`rail`,[o(`&:active`,[s(`button`,`max-width: var(--n-button-width-pressed);`)])]),c(`active`,[c(`pressed`,[s(`rail`,[s(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])]),s(`rail`,[o(`&:active`,[s(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])])])])])]),c(`active`,[s(`rail`,[s(`button`,`left: calc(100% - var(--n-button-width) - var(--n-offset))`)])]),s(`rail`,`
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
 `,[s(`button-icon`,`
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
 `,[C()]),s(`button`,`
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
 `)]),c(`active`,[s(`rail`,`background-color: var(--n-rail-color-active);`)]),c(`loading`,[s(`rail`,`
 cursor: wait;
 `)]),c(`disabled`,[s(`rail`,`
 cursor: not-allowed;
 opacity: .5;
 `)])]),I=[`aria-checked`,`tabindex`,`onClick`,`onFocus`,`onBlur`,`onKeyup`,`onKeydown`],L={...T.props,size:String,value:{type:[String,Number,Boolean],default:void 0},loading:Boolean,defaultValue:{type:[String,Number,Boolean],default:!1},disabled:{type:Boolean,default:void 0},round:{type:Boolean,default:!0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],checkedValue:{type:[String,Number,Boolean],default:!0},uncheckedValue:{type:[String,Number,Boolean],default:!1},railStyle:Function,rubberBand:{type:Boolean,default:!0},spinProps:Object,onChange:[Function,Array]},R,z=i({name:`Switch`,props:L,slots:Object,setup(e){R===void 0&&(R=typeof CSS<`u`?CSS.supports!==void 0&&CSS.supports(`width`,`max(1px)`):!0);let{mergedClsPrefixRef:t,inlineThemeDisabled:n,mergedComponentPropsRef:r}=O(e),i=T(`Switch`,`-switch`,F,P,e,t),a=b(e,{mergedSize(t){return e.size===void 0?t?t.mergedSize.value:r?.value?.Switch?.size||`medium`:e.size}}),{mergedSizeRef:o,mergedDisabledRef:s}=a,c=_(e.defaultValue),u=l(e,`value`),d=N(u,c),f=h(()=>d.value===e.checkedValue),p=_(!1),m=_(!1),g=h(()=>{let{railStyle:t}=e;if(t)return t({focused:m.value,checked:f.value})});function S(t){let{"onUpdate:value":n,onChange:r,onUpdateValue:i}=e,{nTriggerFormInput:o,nTriggerFormChange:s}=a;n&&M(n,t),i&&M(i,t),r&&M(r,t),c.value=t,o(),s()}let C=h(()=>{let{value:e}=o,{self:{opacityDisabled:t,railColor:n,railColorActive:r,buttonBoxShadow:a,buttonColor:s,boxShadowFocus:c,loadingColor:l,textColor:u,iconColor:d,[v(`buttonHeight`,e)]:f,[v(`buttonWidth`,e)]:p,[v(`buttonWidthPressed`,e)]:m,[v(`railHeight`,e)]:h,[v(`railWidth`,e)]:g,[v(`railBorderRadius`,e)]:_,[v(`buttonBorderRadius`,e)]:y},common:{cubicBezierEaseInOut:b}}=i.value,S,C,w;return R?(S=`calc((${h} - ${f}) / 2)`,C=`max(${h}, ${f})`,w=`max(${g}, calc(${g} + ${f} - ${h}))`):(S=x((D(h)-D(f))/2),C=x(Math.max(D(h),D(f))),w=D(h)>D(f)?g:x(D(g)+D(f)-D(h))),{"--n-bezier":b,"--n-button-border-radius":y,"--n-button-box-shadow":a,"--n-button-color":s,"--n-button-width":p,"--n-button-width-pressed":m,"--n-button-height":f,"--n-height":C,"--n-offset":S,"--n-opacity-disabled":t,"--n-rail-border-radius":_,"--n-rail-color":n,"--n-rail-color-active":r,"--n-rail-height":h,"--n-rail-width":g,"--n-width":w,"--n-box-shadow-focus":c,"--n-loading-color":l,"--n-text-color":u,"--n-icon-color":d}}),w=n?y(`switch`,h(()=>o.value[0]),C,e):void 0;return{handleClick:function(){e.loading||s.value||(d.value===e.checkedValue?S(e.uncheckedValue):S(e.checkedValue))},handleBlur:function(){m.value=!1,function(){let{nTriggerFormBlur:e}=a;e()}(),p.value=!1},handleFocus:function(){m.value=!0,function(){let{nTriggerFormFocus:e}=a;e()}()},handleKeyup:function(t){e.loading||s.value||t.key===` `&&(d.value===e.checkedValue?S(e.uncheckedValue):S(e.checkedValue),p.value=!1)},handleKeydown:function(t){e.loading||s.value||t.key===` `&&(t.preventDefault(),p.value=!0)},mergedRailStyle:g,pressed:p,mergedClsPrefix:t,mergedValue:d,checked:f,mergedDisabled:s,cssVars:n?void 0:C,themeClass:w?.themeClass,onRender:w?.onRender}},render(){let{mergedClsPrefix:i,mergedDisabled:o,checked:s,mergedRailStyle:c,onRender:l,$slots:d}=this;l?.();let{checked:h,unchecked:g,icon:_,"checked-icon":v,"unchecked-icon":y}=d,b=!(m(_)&&m(v)&&m(y));return r(),t(`div`,{role:`switch`,"aria-checked":s,class:u([`${i}-switch`,this.themeClass,b&&`${i}-switch--icon`,s&&`${i}-switch--active`,o&&`${i}-switch--disabled`,this.round&&`${i}-switch--round`,this.loading&&`${i}-switch--loading`,this.pressed&&`${i}-switch--pressed`,this.rubberBand&&`${i}-switch--rubber-band`]),tabindex:this.mergedDisabled?void 0:0,style:A(this.cssVars),onClick:this.handleClick,onFocus:this.handleFocus,onBlur:this.handleBlur,onKeyup:this.handleKeyup,onKeydown:this.handleKeydown},[e(`div`,{class:u(`${i}-switch__rail`),"aria-hidden":`true`,style:A(c)},[j(()=>n(h,a=>n(g,n=>a||n?(r(),t(`div`,{key:4,"aria-hidden":!0,class:u(`${i}-switch__children-placeholder`)},[e(`div`,{class:u(`${i}-switch__rail-placeholder`)},[e(`div`,{class:u(`${i}-switch__button-placeholder`)},null,2),j(()=>a)],2),e(`div`,{class:u(`${i}-switch__rail-placeholder`)},[e(`div`,{class:u(`${i}-switch__button-placeholder`)},null,2),j(()=>n)],2)],2)):null))),e(`div`,{class:u(`${i}-switch__button`)},[j(()=>n(_,e=>n(v,o=>n(y,n=>(r(),p(f,null,{default:()=>this.loading?(r(),p(E,a({key:`loading`,clsPrefix:i,strokeWidth:20},this.spinProps),null,16,[`clsPrefix`])):this.checked&&(o||e)?(r(),t(`div`,{class:u(`${i}-switch__button-icon`),key:o?`checked-icon`:`icon`},[j(()=>o||e)],2)):!this.checked&&(n||e)?(r(),t(`div`,{class:u(`${i}-switch__button-icon`),key:n?`unchecked-icon`:`icon`},[j(()=>n||e)],2)):null},1024)))))),j(()=>n(h,e=>e&&(r(),t(`div`,{key:`checked`,class:u(`${i}-switch__checked`)},[j(()=>e)],2)))),j(()=>n(g,e=>e&&(r(),t(`div`,{key:`unchecked`,class:u(`${i}-switch__unchecked`)},[j(()=>e)],2))))],2)],6)],46,I)}});export{z as t};