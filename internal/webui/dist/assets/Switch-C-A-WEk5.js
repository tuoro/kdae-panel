import{Ar as e,Ir as t,Mr as n,Or as r,Pt as i,Tn as a,Vr as o,Yr as s,_n as c,an as l,at as u,bn as d,cn as f,dn as p,et as m,fr as h,h as g,hr as _,jt as v,kr as y,li as b,lr as x,mn as S,mr as C,nn as w,nt as T,pi as E,pr as D,rt as O,tn as k,ui as A,ur as j,zt as M}from"./index-Cxz0VP9P.js";import{t as N}from"./use-merged-state-BBANQ05_.js";var P={name:`Switch`,common:l,self:function(e){let{primaryColor:t,opacityDisabled:n,borderRadius:r,textColor3:i}=e;return{...g,iconColor:i,textColor:`white`,loadingColor:t,opacityDisabled:n,railColor:`rgba(0, 0, 0, .14)`,railColorActive:t,buttonBoxShadow:`0 1px 4px 0 rgba(0, 0, 0, 0.3), inset 0 0 1px 0 rgba(0, 0, 0, 0.05)`,buttonColor:`#FFF`,railBorderRadiusSmall:r,railBorderRadiusMedium:r,railBorderRadiusLarge:r,buttonBorderRadiusSmall:r,buttonBorderRadiusMedium:r,buttonBorderRadiusLarge:r,boxShadowFocus:`0 0 0 2px ${f(t,{alpha:.2})}`}}},F=j(`switch`,`
 height: var(--n-height);
 min-width: var(--n-width);
 vertical-align: middle;
 user-select: none;
 -webkit-user-select: none;
 display: inline-flex;
 outline: none;
 justify-content: center;
 align-items: center;
`,[h(`children-placeholder`,`
 height: var(--n-rail-height);
 display: flex;
 flex-direction: column;
 overflow: hidden;
 pointer-events: none;
 visibility: hidden;
 `),h(`rail-placeholder`,`
 display: flex;
 flex-wrap: none;
 `),h(`button-placeholder`,`
 width: calc(1.75 * var(--n-rail-height));
 height: var(--n-rail-height);
 `),j(`base-loading`,`
 position: absolute;
 top: 50%;
 left: 50%;
 transform: translateX(-50%) translateY(-50%);
 font-size: calc(var(--n-button-width) - 4px);
 color: var(--n-loading-color);
 transition: color .3s var(--n-bezier);
 `,[T({left:`50%`,top:`50%`,originalTransform:`translateX(-50%) translateY(-50%)`})]),h(`checked, unchecked`,`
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
 `),h(`checked`,`
 right: 0;
 padding-right: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),h(`unchecked`,`
 left: 0;
 justify-content: flex-end;
 padding-left: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),x(`&:focus`,[h(`rail`,`
 box-shadow: var(--n-box-shadow-focus);
 `)]),D(`round`,[h(`rail`,`border-radius: calc(var(--n-rail-height) / 2);`,[h(`button`,`border-radius: calc(var(--n-button-height) / 2);`)])]),C(`disabled`,[C(`icon`,[D(`rubber-band`,[D(`pressed`,[h(`rail`,[h(`button`,`max-width: var(--n-button-width-pressed);`)])]),h(`rail`,[x(`&:active`,[h(`button`,`max-width: var(--n-button-width-pressed);`)])]),D(`active`,[D(`pressed`,[h(`rail`,[h(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])]),h(`rail`,[x(`&:active`,[h(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])])])])])]),D(`active`,[h(`rail`,[h(`button`,`left: calc(100% - var(--n-button-width) - var(--n-offset))`)])]),h(`rail`,`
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
 `,[h(`button-icon`,`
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
 `,[T()]),h(`button`,`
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
 `)]),D(`active`,[h(`rail`,`background-color: var(--n-rail-color-active);`)]),D(`loading`,[h(`rail`,`
 cursor: wait;
 `)]),D(`disabled`,[h(`rail`,`
 cursor: not-allowed;
 opacity: .5;
 `)])]),I=[`aria-checked`,`tabindex`,`onClick`,`onFocus`,`onBlur`,`onKeyup`,`onKeydown`],L={...k.props,size:String,value:{type:[String,Number,Boolean],default:void 0},loading:Boolean,defaultValue:{type:[String,Number,Boolean],default:!1},disabled:{type:Boolean,default:void 0},round:{type:Boolean,default:!0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],checkedValue:{type:[String,Number,Boolean],default:!0},uncheckedValue:{type:[String,Number,Boolean],default:!1},railStyle:Function,rubberBand:{type:Boolean,default:!0},spinProps:Object,onChange:[Function,Array]},R,z=t({name:`Switch`,props:L,slots:Object,setup(e){R===void 0&&(R=typeof CSS<`u`?CSS.supports!==void 0&&CSS.supports(`width`,`max(1px)`):!0);let{mergedClsPrefixRef:t,inlineThemeDisabled:n,mergedComponentPropsRef:i}=a(e),o=k(`Switch`,`-switch`,F,P,e,t),s=u(e,{mergedSize(t){return e.size===void 0?t?t.mergedSize.value:i?.value?.Switch?.size||`medium`:e.size}}),{mergedSizeRef:c,mergedDisabledRef:l}=s,d=b(e.defaultValue),f=A(e,`value`),m=N(f,d),h=r(()=>m.value===e.checkedValue),g=b(!1),v=b(!1),y=r(()=>{let{railStyle:t}=e;if(t)return t({focused:v.value,checked:h.value})});function x(t){let{"onUpdate:value":n,onChange:r,onUpdateValue:i}=e,{nTriggerFormInput:a,nTriggerFormChange:o}=s;n&&M(n,t),i&&M(i,t),r&&M(r,t),d.value=t,a(),o()}let C=r(()=>{let{value:e}=c,{self:{opacityDisabled:t,railColor:n,railColorActive:r,buttonBoxShadow:i,buttonColor:a,boxShadowFocus:s,loadingColor:l,textColor:u,iconColor:d,[_(`buttonHeight`,e)]:f,[_(`buttonWidth`,e)]:m,[_(`buttonWidthPressed`,e)]:h,[_(`railHeight`,e)]:g,[_(`railWidth`,e)]:v,[_(`railBorderRadius`,e)]:y,[_(`buttonBorderRadius`,e)]:b},common:{cubicBezierEaseInOut:x}}=o.value,C,w,T;return R?(C=`calc((${g} - ${f}) / 2)`,w=`max(${g}, ${f})`,T=`max(${v}, calc(${v} + ${f} - ${g}))`):(C=S((p(g)-p(f))/2),w=S(Math.max(p(g),p(f))),T=p(g)>p(f)?v:S(p(v)+p(f)-p(g))),{"--n-bezier":x,"--n-button-border-radius":b,"--n-button-box-shadow":i,"--n-button-color":a,"--n-button-width":m,"--n-button-width-pressed":h,"--n-button-height":f,"--n-height":w,"--n-offset":C,"--n-opacity-disabled":t,"--n-rail-border-radius":y,"--n-rail-color":n,"--n-rail-color-active":r,"--n-rail-height":g,"--n-rail-width":v,"--n-width":T,"--n-box-shadow-focus":s,"--n-loading-color":l,"--n-text-color":u,"--n-icon-color":d}}),T=n?w(`switch`,r(()=>c.value[0]),C,e):void 0;return{handleClick:function(){e.loading||l.value||(m.value===e.checkedValue?x(e.uncheckedValue):x(e.checkedValue))},handleBlur:function(){v.value=!1,function(){let{nTriggerFormBlur:e}=s;e()}(),g.value=!1},handleFocus:function(){v.value=!0,function(){let{nTriggerFormFocus:e}=s;e()}()},handleKeyup:function(t){e.loading||l.value||t.key===` `&&(m.value===e.checkedValue?x(e.uncheckedValue):x(e.checkedValue),g.value=!1)},handleKeydown:function(t){e.loading||l.value||t.key===` `&&(t.preventDefault(),g.value=!0)},mergedRailStyle:y,pressed:g,mergedClsPrefix:t,mergedValue:m,checked:h,mergedDisabled:l,cssVars:n?void 0:C,themeClass:T?.themeClass,onRender:T?.onRender}},render(){let{mergedClsPrefix:t,mergedDisabled:r,checked:a,mergedRailStyle:l,onRender:u,$slots:f}=this;u?.();let{checked:p,unchecked:h,icon:g,"checked-icon":_,"unchecked-icon":b}=f,x=!(v(g)&&v(_)&&v(b));return s(),n(`div`,{role:`switch`,"aria-checked":a,class:c([`${t}-switch`,this.themeClass,x&&`${t}-switch--icon`,a&&`${t}-switch--active`,r&&`${t}-switch--disabled`,this.round&&`${t}-switch--round`,this.loading&&`${t}-switch--loading`,this.pressed&&`${t}-switch--pressed`,this.rubberBand&&`${t}-switch--rubber-band`]),tabindex:this.mergedDisabled?void 0:0,style:E(this.cssVars),onClick:this.handleClick,onFocus:this.handleFocus,onBlur:this.handleBlur,onKeyup:this.handleKeyup,onKeydown:this.handleKeydown},[y(`div`,{class:c(`${t}-switch__rail`),"aria-hidden":`true`,style:E(l)},[d(()=>i(p,e=>i(h,r=>e||r?(s(),n(`div`,{key:4,"aria-hidden":!0,class:c(`${t}-switch__children-placeholder`)},[y(`div`,{class:c(`${t}-switch__rail-placeholder`)},[y(`div`,{class:c(`${t}-switch__button-placeholder`)},null,2),d(()=>e)],2),y(`div`,{class:c(`${t}-switch__rail-placeholder`)},[y(`div`,{class:c(`${t}-switch__button-placeholder`)},null,2),d(()=>r)],2)],2)):null))),y(`div`,{class:c(`${t}-switch__button`)},[d(()=>i(g,r=>i(_,a=>i(b,i=>(s(),e(O,null,{default:()=>this.loading?(s(),e(m,o({key:`loading`,clsPrefix:t,strokeWidth:20},this.spinProps),null,16,[`clsPrefix`])):this.checked&&(a||r)?(s(),n(`div`,{class:c(`${t}-switch__button-icon`),key:a?`checked-icon`:`icon`},[d(()=>a||r)],2)):!this.checked&&(i||r)?(s(),n(`div`,{class:c(`${t}-switch__button-icon`),key:i?`unchecked-icon`:`icon`},[d(()=>i||r)],2)):null},1024)))))),d(()=>i(p,e=>e&&(s(),n(`div`,{key:`checked`,class:c(`${t}-switch__checked`)},[d(()=>e)],2)))),d(()=>i(h,e=>e&&(s(),n(`div`,{key:`unchecked`,class:c(`${t}-switch__unchecked`)},[d(()=>e)],2))))],2)],6)],46,I)}});export{z as t};