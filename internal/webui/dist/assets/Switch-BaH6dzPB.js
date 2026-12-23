import{$ as e,$n as t,$t as n,Cr as r,Er as i,Et as a,Gr as o,Jt as s,Lr as c,Nt as l,Q as u,Sr as d,X as f,Xt as p,ar as m,ci as h,er as g,fi as _,hn as v,in as y,ir as b,jr as x,kt as S,nr as C,oi as w,qt as T,rr as E,sn as D,tn as O,tt as k,un as A,v as j,wr as M}from"./index-BNOilUlq.js";import{C as N}from"./TrashOutline-CkQvSWyF.js";var P={name:`Switch`,common:p,self:function(e){let{primaryColor:t,opacityDisabled:r,borderRadius:i,textColor3:a}=e;return{...j,iconColor:a,textColor:`white`,loadingColor:t,opacityDisabled:r,railColor:`rgba(0, 0, 0, .14)`,railColorActive:t,buttonBoxShadow:`0 1px 4px 0 rgba(0, 0, 0, 0.3), inset 0 0 1px 0 rgba(0, 0, 0, 0.05)`,buttonColor:`#FFF`,railBorderRadiusSmall:i,railBorderRadiusMedium:i,railBorderRadiusLarge:i,buttonBorderRadiusSmall:i,buttonBorderRadiusMedium:i,buttonBorderRadiusLarge:i,boxShadowFocus:`0 0 0 2px ${n(t,{alpha:.2})}`}}},F=g(`switch`,`
 height: var(--n-height);
 min-width: var(--n-width);
 vertical-align: middle;
 user-select: none;
 -webkit-user-select: none;
 display: inline-flex;
 outline: none;
 justify-content: center;
 align-items: center;
`,[C(`children-placeholder`,`
 height: var(--n-rail-height);
 display: flex;
 flex-direction: column;
 overflow: hidden;
 pointer-events: none;
 visibility: hidden;
 `),C(`rail-placeholder`,`
 display: flex;
 flex-wrap: none;
 `),C(`button-placeholder`,`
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
 `,[u({left:`50%`,top:`50%`,originalTransform:`translateX(-50%) translateY(-50%)`})]),C(`checked, unchecked`,`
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
 `),C(`checked`,`
 right: 0;
 padding-right: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),C(`unchecked`,`
 left: 0;
 justify-content: flex-end;
 padding-left: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),t(`&:focus`,[C(`rail`,`
 box-shadow: var(--n-box-shadow-focus);
 `)]),E(`round`,[C(`rail`,`border-radius: calc(var(--n-rail-height) / 2);`,[C(`button`,`border-radius: calc(var(--n-button-height) / 2);`)])]),b(`disabled`,[b(`icon`,[E(`rubber-band`,[E(`pressed`,[C(`rail`,[C(`button`,`max-width: var(--n-button-width-pressed);`)])]),C(`rail`,[t(`&:active`,[C(`button`,`max-width: var(--n-button-width-pressed);`)])]),E(`active`,[E(`pressed`,[C(`rail`,[C(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])]),C(`rail`,[t(`&:active`,[C(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])])])])])]),E(`active`,[C(`rail`,[C(`button`,`left: calc(100% - var(--n-button-width) - var(--n-offset))`)])]),C(`rail`,`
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
 `,[C(`button-icon`,`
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
 `,[u()]),C(`button`,`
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
 `)]),E(`active`,[C(`rail`,`background-color: var(--n-rail-color-active);`)]),E(`loading`,[C(`rail`,`
 cursor: wait;
 `)]),E(`disabled`,[C(`rail`,`
 cursor: not-allowed;
 opacity: .5;
 `)])]),I=[`aria-checked`,`tabindex`,`onClick`,`onFocus`,`onBlur`,`onKeyup`,`onKeydown`],L={...T.props,size:String,value:{type:[String,Number,Boolean],default:void 0},loading:Boolean,defaultValue:{type:[String,Number,Boolean],default:!1},disabled:{type:Boolean,default:void 0},round:{type:Boolean,default:!0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],checkedValue:{type:[String,Number,Boolean],default:!0},uncheckedValue:{type:[String,Number,Boolean],default:!1},railStyle:Function,rubberBand:{type:Boolean,default:!0},spinProps:Object,onChange:[Function,Array]},R,z=x({name:`Switch`,props:L,slots:Object,setup(e){R===void 0&&(R=typeof CSS<`u`?CSS.supports!==void 0&&CSS.supports(`width`,`max(1px)`):!0);let{mergedClsPrefixRef:t,inlineThemeDisabled:n,mergedComponentPropsRef:r}=v(e),i=T(`Switch`,`-switch`,F,P,e,t),a=k(e,{mergedSize(t){return e.size===void 0?t?t.mergedSize.value:r?.value?.Switch?.size||`medium`:e.size}}),{mergedSizeRef:o,mergedDisabledRef:c}=a,u=w(e.defaultValue),f=h(e,`value`),p=N(f,u),g=d(()=>p.value===e.checkedValue),_=w(!1),b=w(!1),x=d(()=>{let{railStyle:t}=e;if(t)return t({focused:b.value,checked:g.value})});function S(t){let{"onUpdate:value":n,onChange:r,onUpdateValue:i}=e,{nTriggerFormInput:o,nTriggerFormChange:s}=a;n&&l(n,t),i&&l(i,t),r&&l(r,t),u.value=t,o(),s()}let C=d(()=>{let{value:e}=o,{self:{opacityDisabled:t,railColor:n,railColorActive:r,buttonBoxShadow:a,buttonColor:s,boxShadowFocus:c,loadingColor:l,textColor:u,iconColor:d,[m(`buttonHeight`,e)]:f,[m(`buttonWidth`,e)]:p,[m(`buttonWidthPressed`,e)]:h,[m(`railHeight`,e)]:g,[m(`railWidth`,e)]:_,[m(`railBorderRadius`,e)]:v,[m(`buttonBorderRadius`,e)]:b},common:{cubicBezierEaseInOut:x}}=i.value,S,C,w;return R?(S=`calc((${g} - ${f}) / 2)`,C=`max(${g}, ${f})`,w=`max(${_}, calc(${_} + ${f} - ${g}))`):(S=y((O(g)-O(f))/2),C=y(Math.max(O(g),O(f))),w=O(g)>O(f)?_:y(O(_)+O(f)-O(g))),{"--n-bezier":x,"--n-button-border-radius":b,"--n-button-box-shadow":a,"--n-button-color":s,"--n-button-width":p,"--n-button-width-pressed":h,"--n-button-height":f,"--n-height":C,"--n-offset":S,"--n-opacity-disabled":t,"--n-rail-border-radius":v,"--n-rail-color":n,"--n-rail-color-active":r,"--n-rail-height":g,"--n-rail-width":_,"--n-width":w,"--n-box-shadow-focus":c,"--n-loading-color":l,"--n-text-color":u,"--n-icon-color":d}}),E=n?s(`switch`,d(()=>o.value[0]),C,e):void 0;return{handleClick:function(){e.loading||c.value||(p.value===e.checkedValue?S(e.uncheckedValue):S(e.checkedValue))},handleBlur:function(){b.value=!1,function(){let{nTriggerFormBlur:e}=a;e()}(),_.value=!1},handleFocus:function(){b.value=!0,function(){let{nTriggerFormFocus:e}=a;e()}()},handleKeyup:function(t){e.loading||c.value||t.key===` `&&(p.value===e.checkedValue?S(e.uncheckedValue):S(e.checkedValue),_.value=!1)},handleKeydown:function(t){e.loading||c.value||t.key===` `&&(t.preventDefault(),_.value=!0)},mergedRailStyle:x,pressed:_,mergedClsPrefix:t,mergedValue:p,checked:g,mergedDisabled:c,cssVars:n?void 0:C,themeClass:E?.themeClass,onRender:E?.onRender}},render(){let{mergedClsPrefix:t,mergedDisabled:n,checked:s,mergedRailStyle:l,onRender:u,$slots:d}=this;u?.();let{checked:p,unchecked:m,icon:h,"checked-icon":g,"unchecked-icon":v}=d,y=!(a(h)&&a(g)&&a(v));return o(),i(`div`,{role:`switch`,"aria-checked":s,class:D([`${t}-switch`,this.themeClass,y&&`${t}-switch--icon`,s&&`${t}-switch--active`,n&&`${t}-switch--disabled`,this.round&&`${t}-switch--round`,this.loading&&`${t}-switch--loading`,this.pressed&&`${t}-switch--pressed`,this.rubberBand&&`${t}-switch--rubber-band`]),tabindex:this.mergedDisabled?void 0:0,style:_(this.cssVars),onClick:this.handleClick,onFocus:this.handleFocus,onBlur:this.handleBlur,onKeyup:this.handleKeyup,onKeydown:this.handleKeydown},[r(`div`,{class:D(`${t}-switch__rail`),"aria-hidden":`true`,style:_(l)},[A(()=>S(p,e=>S(m,n=>e||n?(o(),i(`div`,{key:4,"aria-hidden":!0,class:D(`${t}-switch__children-placeholder`)},[r(`div`,{class:D(`${t}-switch__rail-placeholder`)},[r(`div`,{class:D(`${t}-switch__button-placeholder`)},null,2),A(()=>e)],2),r(`div`,{class:D(`${t}-switch__rail-placeholder`)},[r(`div`,{class:D(`${t}-switch__button-placeholder`)},null,2),A(()=>n)],2)],2)):null))),r(`div`,{class:D(`${t}-switch__button`)},[A(()=>S(h,n=>S(g,r=>S(v,a=>(o(),M(e,null,{default:()=>this.loading?(o(),M(f,c({key:`loading`,clsPrefix:t,strokeWidth:20},this.spinProps),null,16,[`clsPrefix`])):this.checked&&(r||n)?(o(),i(`div`,{class:D(`${t}-switch__button-icon`),key:r?`checked-icon`:`icon`},[A(()=>r||n)],2)):!this.checked&&(a||n)?(o(),i(`div`,{class:D(`${t}-switch__button-icon`),key:a?`unchecked-icon`:`icon`},[A(()=>a||n)],2)):null},1024)))))),A(()=>S(p,e=>e&&(o(),i(`div`,{key:`checked`,class:D(`${t}-switch__checked`)},[A(()=>e)],2)))),A(()=>S(m,e=>e&&(o(),i(`div`,{key:`unchecked`,class:D(`${t}-switch__unchecked`)},[A(()=>e)],2))))],2)],6)],46,I)}});export{z as t};