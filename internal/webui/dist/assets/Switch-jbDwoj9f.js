import{Ar as e,At as t,Cn as n,Nr as r,Nt as i,Qr as a,Rr as o,Rt as s,Wr as c,at as l,cr as u,dr as d,en as f,et as p,fn as m,fr as h,hi as g,hn as _,jr as v,kr as y,ln as b,nt as x,on as S,pi as C,pr as w,rn as T,rt as E,sr as D,tn as O,ur as k,vn as A,y as j,yi as M}from"./index-BLHPTWhU.js";import{T as N}from"./TrashOutline-B33CyPYo.js";var P={name:`Switch`,common:T,self:function(e){let{primaryColor:t,opacityDisabled:n,borderRadius:r,textColor3:i}=e;return{...j,iconColor:i,textColor:`white`,loadingColor:t,opacityDisabled:n,railColor:`rgba(0, 0, 0, .14)`,railColorActive:t,buttonBoxShadow:`0 1px 4px 0 rgba(0, 0, 0, 0.3), inset 0 0 1px 0 rgba(0, 0, 0, 0.05)`,buttonColor:`#FFF`,railBorderRadiusSmall:r,railBorderRadiusMedium:r,railBorderRadiusLarge:r,buttonBorderRadiusSmall:r,buttonBorderRadiusMedium:r,buttonBorderRadiusLarge:r,boxShadowFocus:`0 0 0 2px ${S(t,{alpha:.2})}`}}},F=u(`switch`,`
 height: var(--n-height);
 min-width: var(--n-width);
 vertical-align: middle;
 user-select: none;
 -webkit-user-select: none;
 display: inline-flex;
 outline: none;
 justify-content: center;
 align-items: center;
`,[k(`children-placeholder`,`
 height: var(--n-rail-height);
 display: flex;
 flex-direction: column;
 overflow: hidden;
 pointer-events: none;
 visibility: hidden;
 `),k(`rail-placeholder`,`
 display: flex;
 flex-wrap: none;
 `),k(`button-placeholder`,`
 width: calc(1.75 * var(--n-rail-height));
 height: var(--n-rail-height);
 `),u(`base-loading`,`
 position: absolute;
 top: 50%;
 left: 50%;
 transform: translateX(-50%) translateY(-50%);
 font-size: calc(var(--n-button-width) - 4px);
 color: var(--n-loading-color);
 transition: color .3s var(--n-bezier);
 `,[x({left:`50%`,top:`50%`,originalTransform:`translateX(-50%) translateY(-50%)`})]),k(`checked, unchecked`,`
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
 `),k(`checked`,`
 right: 0;
 padding-right: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),k(`unchecked`,`
 left: 0;
 justify-content: flex-end;
 padding-left: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),D(`&:focus`,[k(`rail`,`
 box-shadow: var(--n-box-shadow-focus);
 `)]),d(`round`,[k(`rail`,`border-radius: calc(var(--n-rail-height) / 2);`,[k(`button`,`border-radius: calc(var(--n-button-height) / 2);`)])]),h(`disabled`,[h(`icon`,[d(`rubber-band`,[d(`pressed`,[k(`rail`,[k(`button`,`max-width: var(--n-button-width-pressed);`)])]),k(`rail`,[D(`&:active`,[k(`button`,`max-width: var(--n-button-width-pressed);`)])]),d(`active`,[d(`pressed`,[k(`rail`,[k(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])]),k(`rail`,[D(`&:active`,[k(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])])])])])]),d(`active`,[k(`rail`,[k(`button`,`left: calc(100% - var(--n-button-width) - var(--n-offset))`)])]),k(`rail`,`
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
 `,[k(`button-icon`,`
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
 `,[x()]),k(`button`,`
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
 `)]),d(`active`,[k(`rail`,`background-color: var(--n-rail-color-active);`)]),d(`loading`,[k(`rail`,`
 cursor: wait;
 `)]),d(`disabled`,[k(`rail`,`
 cursor: not-allowed;
 opacity: .5;
 `)])]),I=[`aria-checked`,`tabindex`,`onClick`,`onFocus`,`onBlur`,`onKeyup`,`onKeydown`],L={...f.props,size:String,value:{type:[String,Number,Boolean],default:void 0},loading:Boolean,defaultValue:{type:[String,Number,Boolean],default:!1},disabled:{type:Boolean,default:void 0},round:{type:Boolean,default:!0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],checkedValue:{type:[String,Number,Boolean],default:!0},uncheckedValue:{type:[String,Number,Boolean],default:!1},railStyle:Function,rubberBand:{type:Boolean,default:!0},spinProps:Object,onChange:[Function,Array]},R,z=o({name:`Switch`,props:L,slots:Object,setup(e){R===void 0&&(R=typeof CSS<`u`?CSS.supports!==void 0&&CSS.supports(`width`,`max(1px)`):!0);let{mergedClsPrefixRef:t,inlineThemeDisabled:r,mergedComponentPropsRef:i}=n(e),a=f(`Switch`,`-switch`,F,P,e,t),o=l(e,{mergedSize(t){return e.size===void 0?t?t.mergedSize.value:i?.value?.Switch?.size||`medium`:e.size}}),{mergedSizeRef:c,mergedDisabledRef:u}=o,d=C(e.defaultValue),p=g(e,`value`),h=N(p,d),_=y(()=>h.value===e.checkedValue),v=C(!1),x=C(!1),S=y(()=>{let{railStyle:t}=e;if(t)return t({focused:x.value,checked:_.value})});function T(t){let{"onUpdate:value":n,onChange:r,onUpdateValue:i}=e,{nTriggerFormInput:a,nTriggerFormChange:c}=o;n&&s(n,t),i&&s(i,t),r&&s(r,t),d.value=t,a(),c()}let E=y(()=>{let{value:e}=c,{self:{opacityDisabled:t,railColor:n,railColorActive:r,buttonBoxShadow:i,buttonColor:o,boxShadowFocus:s,loadingColor:l,textColor:u,iconColor:d,[w(`buttonHeight`,e)]:f,[w(`buttonWidth`,e)]:p,[w(`buttonWidthPressed`,e)]:h,[w(`railHeight`,e)]:g,[w(`railWidth`,e)]:_,[w(`railBorderRadius`,e)]:v,[w(`buttonBorderRadius`,e)]:y},common:{cubicBezierEaseInOut:x}}=a.value,S,C,T;return R?(S=`calc((${g} - ${f}) / 2)`,C=`max(${g}, ${f})`,T=`max(${_}, calc(${_} + ${f} - ${g}))`):(S=m((b(g)-b(f))/2),C=m(Math.max(b(g),b(f))),T=b(g)>b(f)?_:m(b(_)+b(f)-b(g))),{"--n-bezier":x,"--n-button-border-radius":y,"--n-button-box-shadow":i,"--n-button-color":o,"--n-button-width":p,"--n-button-width-pressed":h,"--n-button-height":f,"--n-height":C,"--n-offset":S,"--n-opacity-disabled":t,"--n-rail-border-radius":v,"--n-rail-color":n,"--n-rail-color-active":r,"--n-rail-height":g,"--n-rail-width":_,"--n-width":T,"--n-box-shadow-focus":s,"--n-loading-color":l,"--n-text-color":u,"--n-icon-color":d}}),D=r?O(`switch`,y(()=>c.value[0]),E,e):void 0;return{handleClick:function(){e.loading||u.value||(h.value===e.checkedValue?T(e.uncheckedValue):T(e.checkedValue))},handleBlur:function(){x.value=!1,function(){let{nTriggerFormBlur:e}=o;e()}(),v.value=!1},handleFocus:function(){x.value=!0,function(){let{nTriggerFormFocus:e}=o;e()}()},handleKeyup:function(t){e.loading||u.value||t.key===` `&&(h.value===e.checkedValue?T(e.uncheckedValue):T(e.checkedValue),v.value=!1)},handleKeydown:function(t){e.loading||u.value||t.key===` `&&(t.preventDefault(),v.value=!0)},mergedRailStyle:S,pressed:v,mergedClsPrefix:t,mergedValue:h,checked:_,mergedDisabled:u,cssVars:r?void 0:E,themeClass:D?.themeClass,onRender:D?.onRender}},render(){let{mergedClsPrefix:n,mergedDisabled:o,checked:s,mergedRailStyle:l,onRender:u,$slots:d}=this;u?.();let{checked:f,unchecked:m,icon:h,"checked-icon":g,"unchecked-icon":y}=d,b=!(t(h)&&t(g)&&t(y));return a(),r(`div`,{role:`switch`,"aria-checked":s,class:_([`${n}-switch`,this.themeClass,b&&`${n}-switch--icon`,s&&`${n}-switch--active`,o&&`${n}-switch--disabled`,this.round&&`${n}-switch--round`,this.loading&&`${n}-switch--loading`,this.pressed&&`${n}-switch--pressed`,this.rubberBand&&`${n}-switch--rubber-band`]),tabindex:this.mergedDisabled?void 0:0,style:M(this.cssVars),onClick:this.handleClick,onFocus:this.handleFocus,onBlur:this.handleBlur,onKeyup:this.handleKeyup,onKeydown:this.handleKeydown},[e(`div`,{class:_(`${n}-switch__rail`),"aria-hidden":`true`,style:M(l)},[A(()=>i(f,t=>i(m,i=>t||i?(a(),r(`div`,{key:4,"aria-hidden":!0,class:_(`${n}-switch__children-placeholder`)},[e(`div`,{class:_(`${n}-switch__rail-placeholder`)},[e(`div`,{class:_(`${n}-switch__button-placeholder`)},null,2),A(()=>t)],2),e(`div`,{class:_(`${n}-switch__rail-placeholder`)},[e(`div`,{class:_(`${n}-switch__button-placeholder`)},null,2),A(()=>i)],2)],2)):null))),e(`div`,{class:_(`${n}-switch__button`)},[A(()=>i(h,e=>i(g,t=>i(y,i=>(a(),v(E,null,{default:()=>this.loading?(a(),v(p,c({key:`loading`,clsPrefix:n,strokeWidth:20},this.spinProps),null,16,[`clsPrefix`])):this.checked&&(t||e)?(a(),r(`div`,{class:_(`${n}-switch__button-icon`),key:t?`checked-icon`:`icon`},[A(()=>t||e)],2)):!this.checked&&(i||e)?(a(),r(`div`,{class:_(`${n}-switch__button-icon`),key:i?`unchecked-icon`:`icon`},[A(()=>i||e)],2)):null},1024)))))),A(()=>i(f,e=>e&&(a(),r(`div`,{key:`checked`,class:_(`${n}-switch__checked`)},[A(()=>e)],2)))),A(()=>i(m,e=>e&&(a(),r(`div`,{key:`unchecked`,class:_(`${n}-switch__unchecked`)},[A(()=>e)],2))))],2)],6)],46,I)}});export{z as t};