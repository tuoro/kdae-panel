import{Ar as e,Dn as t,It as n,Mr as r,Nt as i,Pr as a,Rr as o,Sn as s,Ur as c,Vt as l,Zr as u,_ as d,_r as f,at as p,di as m,dr as h,fi as g,fr as _,gn as v,gr as y,hi as b,hr as x,in as S,it as C,jr as w,mr as T,nt as E,pn as D,rn as O,sn as k,st as A,un as j,yn as M}from"./index-6tnULBUj.js";import{t as N}from"./use-merged-state-5lhVmT7a.js";var P={name:`Switch`,common:k,self:function(e){let{primaryColor:t,opacityDisabled:n,borderRadius:r,textColor3:i}=e;return{...d,iconColor:i,textColor:`white`,loadingColor:t,opacityDisabled:n,railColor:`rgba(0, 0, 0, .14)`,railColorActive:t,buttonBoxShadow:`0 1px 4px 0 rgba(0, 0, 0, 0.3), inset 0 0 1px 0 rgba(0, 0, 0, 0.05)`,buttonColor:`#FFF`,railBorderRadiusSmall:r,railBorderRadiusMedium:r,railBorderRadiusLarge:r,buttonBorderRadiusSmall:r,buttonBorderRadiusMedium:r,buttonBorderRadiusLarge:r,boxShadowFocus:`0 0 0 2px ${j(t,{alpha:.2})}`}}},F=_(`switch`,`
 height: var(--n-height);
 min-width: var(--n-width);
 vertical-align: middle;
 user-select: none;
 -webkit-user-select: none;
 display: inline-flex;
 outline: none;
 justify-content: center;
 align-items: center;
`,[T(`children-placeholder`,`
 height: var(--n-rail-height);
 display: flex;
 flex-direction: column;
 overflow: hidden;
 pointer-events: none;
 visibility: hidden;
 `),T(`rail-placeholder`,`
 display: flex;
 flex-wrap: none;
 `),T(`button-placeholder`,`
 width: calc(1.75 * var(--n-rail-height));
 height: var(--n-rail-height);
 `),_(`base-loading`,`
 position: absolute;
 top: 50%;
 left: 50%;
 transform: translateX(-50%) translateY(-50%);
 font-size: calc(var(--n-button-width) - 4px);
 color: var(--n-loading-color);
 transition: color .3s var(--n-bezier);
 `,[C({left:`50%`,top:`50%`,originalTransform:`translateX(-50%) translateY(-50%)`})]),T(`checked, unchecked`,`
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
 `),T(`checked`,`
 right: 0;
 padding-right: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),T(`unchecked`,`
 left: 0;
 justify-content: flex-end;
 padding-left: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),h(`&:focus`,[T(`rail`,`
 box-shadow: var(--n-box-shadow-focus);
 `)]),x(`round`,[T(`rail`,`border-radius: calc(var(--n-rail-height) / 2);`,[T(`button`,`border-radius: calc(var(--n-button-height) / 2);`)])]),y(`disabled`,[y(`icon`,[x(`rubber-band`,[x(`pressed`,[T(`rail`,[T(`button`,`max-width: var(--n-button-width-pressed);`)])]),T(`rail`,[h(`&:active`,[T(`button`,`max-width: var(--n-button-width-pressed);`)])]),x(`active`,[x(`pressed`,[T(`rail`,[T(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])]),T(`rail`,[h(`&:active`,[T(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])])])])])]),x(`active`,[T(`rail`,[T(`button`,`left: calc(100% - var(--n-button-width) - var(--n-offset))`)])]),T(`rail`,`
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
 `,[T(`button-icon`,`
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
 `,[C()]),T(`button`,`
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
 `)]),x(`active`,[T(`rail`,`background-color: var(--n-rail-color-active);`)]),x(`loading`,[T(`rail`,`
 cursor: wait;
 `)]),x(`disabled`,[T(`rail`,`
 cursor: not-allowed;
 opacity: .5;
 `)])]),I=[`aria-checked`,`tabindex`,`onClick`,`onFocus`,`onBlur`,`onKeyup`,`onKeydown`],L={...O.props,size:String,value:{type:[String,Number,Boolean],default:void 0},loading:Boolean,defaultValue:{type:[String,Number,Boolean],default:!1},disabled:{type:Boolean,default:void 0},round:{type:Boolean,default:!0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],checkedValue:{type:[String,Number,Boolean],default:!0},uncheckedValue:{type:[String,Number,Boolean],default:!1},railStyle:Function,rubberBand:{type:Boolean,default:!0},spinProps:Object,onChange:[Function,Array]},R,z=o({name:`Switch`,props:L,slots:Object,setup(n){R===void 0&&(R=typeof CSS<`u`?CSS.supports!==void 0&&CSS.supports(`width`,`max(1px)`):!0);let{mergedClsPrefixRef:r,inlineThemeDisabled:i,mergedComponentPropsRef:a}=t(n),o=O(`Switch`,`-switch`,F,P,n,r),s=A(n,{mergedSize(e){return n.size===void 0?e?e.mergedSize.value:a?.value?.Switch?.size||`medium`:n.size}}),{mergedSizeRef:c,mergedDisabledRef:u}=s,d=m(n.defaultValue),p=g(n,`value`),h=N(p,d),_=e(()=>h.value===n.checkedValue),y=m(!1),b=m(!1),x=e(()=>{let{railStyle:e}=n;if(e)return e({focused:b.value,checked:_.value})});function C(e){let{"onUpdate:value":t,onChange:r,onUpdateValue:i}=n,{nTriggerFormInput:a,nTriggerFormChange:o}=s;t&&l(t,e),i&&l(i,e),r&&l(r,e),d.value=e,a(),o()}let w=e(()=>{let{value:e}=c,{self:{opacityDisabled:t,railColor:n,railColorActive:r,buttonBoxShadow:i,buttonColor:a,boxShadowFocus:s,loadingColor:l,textColor:u,iconColor:d,[f(`buttonHeight`,e)]:p,[f(`buttonWidth`,e)]:m,[f(`buttonWidthPressed`,e)]:h,[f(`railHeight`,e)]:g,[f(`railWidth`,e)]:_,[f(`railBorderRadius`,e)]:y,[f(`buttonBorderRadius`,e)]:b},common:{cubicBezierEaseInOut:x}}=o.value,S,C,w;return R?(S=`calc((${g} - ${p}) / 2)`,C=`max(${g}, ${p})`,w=`max(${_}, calc(${_} + ${p} - ${g}))`):(S=v((D(g)-D(p))/2),C=v(Math.max(D(g),D(p))),w=D(g)>D(p)?_:v(D(_)+D(p)-D(g))),{"--n-bezier":x,"--n-button-border-radius":b,"--n-button-box-shadow":i,"--n-button-color":a,"--n-button-width":m,"--n-button-width-pressed":h,"--n-button-height":p,"--n-height":C,"--n-offset":S,"--n-opacity-disabled":t,"--n-rail-border-radius":y,"--n-rail-color":n,"--n-rail-color-active":r,"--n-rail-height":g,"--n-rail-width":_,"--n-width":w,"--n-box-shadow-focus":s,"--n-loading-color":l,"--n-text-color":u,"--n-icon-color":d}}),T=i?S(`switch`,e(()=>c.value[0]),w,n):void 0;return{handleClick:function(){n.loading||u.value||(h.value===n.checkedValue?C(n.uncheckedValue):C(n.checkedValue))},handleBlur:function(){b.value=!1,function(){let{nTriggerFormBlur:e}=s;e()}(),y.value=!1},handleFocus:function(){b.value=!0,function(){let{nTriggerFormFocus:e}=s;e()}()},handleKeyup:function(e){n.loading||u.value||e.key===` `&&(h.value===n.checkedValue?C(n.uncheckedValue):C(n.checkedValue),y.value=!1)},handleKeydown:function(e){n.loading||u.value||e.key===` `&&(e.preventDefault(),y.value=!0)},mergedRailStyle:x,pressed:y,mergedClsPrefix:r,mergedValue:h,checked:_,mergedDisabled:u,cssVars:i?void 0:w,themeClass:T?.themeClass,onRender:T?.onRender}},render(){let{mergedClsPrefix:e,mergedDisabled:t,checked:o,mergedRailStyle:l,onRender:d,$slots:f}=this;d?.();let{checked:m,unchecked:h,icon:g,"checked-icon":_,"unchecked-icon":v}=f,y=!(i(g)&&i(_)&&i(v));return u(),a(`div`,{role:`switch`,"aria-checked":o,class:M([`${e}-switch`,this.themeClass,y&&`${e}-switch--icon`,o&&`${e}-switch--active`,t&&`${e}-switch--disabled`,this.round&&`${e}-switch--round`,this.loading&&`${e}-switch--loading`,this.pressed&&`${e}-switch--pressed`,this.rubberBand&&`${e}-switch--rubber-band`]),tabindex:this.mergedDisabled?void 0:0,style:b(this.cssVars),onClick:this.handleClick,onFocus:this.handleFocus,onBlur:this.handleBlur,onKeyup:this.handleKeyup,onKeydown:this.handleKeydown},[w(`div`,{class:M(`${e}-switch__rail`),"aria-hidden":`true`,style:b(l)},[s(()=>n(m,t=>n(h,n=>t||n?(u(),a(`div`,{key:4,"aria-hidden":!0,class:M(`${e}-switch__children-placeholder`)},[w(`div`,{class:M(`${e}-switch__rail-placeholder`)},[w(`div`,{class:M(`${e}-switch__button-placeholder`)},null,2),s(()=>t)],2),w(`div`,{class:M(`${e}-switch__rail-placeholder`)},[w(`div`,{class:M(`${e}-switch__button-placeholder`)},null,2),s(()=>n)],2)],2)):null))),w(`div`,{class:M(`${e}-switch__button`)},[s(()=>n(g,t=>n(_,i=>n(v,n=>(u(),r(p,null,{default:()=>this.loading?(u(),r(E,c({key:`loading`,clsPrefix:e,strokeWidth:20},this.spinProps),null,16,[`clsPrefix`])):this.checked&&(i||t)?(u(),a(`div`,{class:M(`${e}-switch__button-icon`),key:i?`checked-icon`:`icon`},[s(()=>i||t)],2)):!this.checked&&(n||t)?(u(),a(`div`,{class:M(`${e}-switch__button-icon`),key:n?`unchecked-icon`:`icon`},[s(()=>n||t)],2)):null},1024)))))),s(()=>n(m,t=>t&&(u(),a(`div`,{key:`checked`,class:M(`${e}-switch__checked`)},[s(()=>t)],2)))),s(()=>n(h,t=>t&&(u(),a(`div`,{key:`unchecked`,class:M(`${e}-switch__unchecked`)},[s(()=>t)],2))))],2)],6)],46,I)}});export{z as t};