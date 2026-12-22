import{At as e,Br as t,Cn as n,Dr as r,Fr as i,Jr as a,Nt as o,Or as s,Rt as c,at as l,ci as u,cr as d,dr as f,en as p,et as m,fi as h,fn as g,fr as _,hn as v,jr as y,kr as b,li as x,ln as S,nt as C,on as w,pr as T,rn as E,rt as D,sr as O,tn as k,ur as A,v as j,vn as M}from"./index-FdzrbFo7.js";import{o as N}from"./Space-CetriFxL.js";var P={name:`Switch`,common:E,self:function(e){let{primaryColor:t,opacityDisabled:n,borderRadius:r,textColor3:i}=e;return{...j,iconColor:i,textColor:`white`,loadingColor:t,opacityDisabled:n,railColor:`rgba(0, 0, 0, .14)`,railColorActive:t,buttonBoxShadow:`0 1px 4px 0 rgba(0, 0, 0, 0.3), inset 0 0 1px 0 rgba(0, 0, 0, 0.05)`,buttonColor:`#FFF`,railBorderRadiusSmall:r,railBorderRadiusMedium:r,railBorderRadiusLarge:r,buttonBorderRadiusSmall:r,buttonBorderRadiusMedium:r,buttonBorderRadiusLarge:r,boxShadowFocus:`0 0 0 2px ${w(t,{alpha:.2})}`}}},F=d(`switch`,`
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
 `,[C({left:`50%`,top:`50%`,originalTransform:`translateX(-50%) translateY(-50%)`})]),A(`checked, unchecked`,`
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
 `),O(`&:focus`,[A(`rail`,`
 box-shadow: var(--n-box-shadow-focus);
 `)]),f(`round`,[A(`rail`,`border-radius: calc(var(--n-rail-height) / 2);`,[A(`button`,`border-radius: calc(var(--n-button-height) / 2);`)])]),_(`disabled`,[_(`icon`,[f(`rubber-band`,[f(`pressed`,[A(`rail`,[A(`button`,`max-width: var(--n-button-width-pressed);`)])]),A(`rail`,[O(`&:active`,[A(`button`,`max-width: var(--n-button-width-pressed);`)])]),f(`active`,[f(`pressed`,[A(`rail`,[A(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])]),A(`rail`,[O(`&:active`,[A(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])])])])])]),f(`active`,[A(`rail`,[A(`button`,`left: calc(100% - var(--n-button-width) - var(--n-offset))`)])]),A(`rail`,`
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
 `,[C()]),A(`button`,`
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
 `)])]),I=[`aria-checked`,`tabindex`,`onClick`,`onFocus`,`onBlur`,`onKeyup`,`onKeydown`],L={...p.props,size:String,value:{type:[String,Number,Boolean],default:void 0},loading:Boolean,defaultValue:{type:[String,Number,Boolean],default:!1},disabled:{type:Boolean,default:void 0},round:{type:Boolean,default:!0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],checkedValue:{type:[String,Number,Boolean],default:!0},uncheckedValue:{type:[String,Number,Boolean],default:!1},railStyle:Function,rubberBand:{type:Boolean,default:!0},spinProps:Object,onChange:[Function,Array]},R,z=i({name:`Switch`,props:L,slots:Object,setup(e){R===void 0&&(R=typeof CSS<`u`?CSS.supports!==void 0&&CSS.supports(`width`,`max(1px)`):!0);let{mergedClsPrefixRef:t,inlineThemeDisabled:i,mergedComponentPropsRef:a}=n(e),o=p(`Switch`,`-switch`,F,P,e,t),s=l(e,{mergedSize(t){return e.size===void 0?t?t.mergedSize.value:a?.value?.Switch?.size||`medium`:e.size}}),{mergedSizeRef:d,mergedDisabledRef:f}=s,m=u(e.defaultValue),h=x(e,`value`),_=N(h,m),v=r(()=>_.value===e.checkedValue),y=u(!1),b=u(!1),C=r(()=>{let{railStyle:t}=e;if(t)return t({focused:b.value,checked:v.value})});function w(t){let{"onUpdate:value":n,onChange:r,onUpdateValue:i}=e,{nTriggerFormInput:a,nTriggerFormChange:o}=s;n&&c(n,t),i&&c(i,t),r&&c(r,t),m.value=t,a(),o()}let E=r(()=>{let{value:e}=d,{self:{opacityDisabled:t,railColor:n,railColorActive:r,buttonBoxShadow:i,buttonColor:a,boxShadowFocus:s,loadingColor:c,textColor:l,iconColor:u,[T(`buttonHeight`,e)]:f,[T(`buttonWidth`,e)]:p,[T(`buttonWidthPressed`,e)]:m,[T(`railHeight`,e)]:h,[T(`railWidth`,e)]:_,[T(`railBorderRadius`,e)]:v,[T(`buttonBorderRadius`,e)]:y},common:{cubicBezierEaseInOut:b}}=o.value,x,C,w;return R?(x=`calc((${h} - ${f}) / 2)`,C=`max(${h}, ${f})`,w=`max(${_}, calc(${_} + ${f} - ${h}))`):(x=g((S(h)-S(f))/2),C=g(Math.max(S(h),S(f))),w=S(h)>S(f)?_:g(S(_)+S(f)-S(h))),{"--n-bezier":b,"--n-button-border-radius":y,"--n-button-box-shadow":i,"--n-button-color":a,"--n-button-width":p,"--n-button-width-pressed":m,"--n-button-height":f,"--n-height":C,"--n-offset":x,"--n-opacity-disabled":t,"--n-rail-border-radius":v,"--n-rail-color":n,"--n-rail-color-active":r,"--n-rail-height":h,"--n-rail-width":_,"--n-width":w,"--n-box-shadow-focus":s,"--n-loading-color":c,"--n-text-color":l,"--n-icon-color":u}}),D=i?k(`switch`,r(()=>d.value[0]),E,e):void 0;return{handleClick:function(){e.loading||f.value||(_.value===e.checkedValue?w(e.uncheckedValue):w(e.checkedValue))},handleBlur:function(){b.value=!1,function(){let{nTriggerFormBlur:e}=s;e()}(),y.value=!1},handleFocus:function(){b.value=!0,function(){let{nTriggerFormFocus:e}=s;e()}()},handleKeyup:function(t){e.loading||f.value||t.key===` `&&(_.value===e.checkedValue?w(e.uncheckedValue):w(e.checkedValue),y.value=!1)},handleKeydown:function(t){e.loading||f.value||t.key===` `&&(t.preventDefault(),y.value=!0)},mergedRailStyle:C,pressed:y,mergedClsPrefix:t,mergedValue:_,checked:v,mergedDisabled:f,cssVars:i?void 0:E,themeClass:D?.themeClass,onRender:D?.onRender}},render(){let{mergedClsPrefix:n,mergedDisabled:r,checked:i,mergedRailStyle:c,onRender:l,$slots:u}=this;l?.();let{checked:d,unchecked:f,icon:p,"checked-icon":g,"unchecked-icon":_}=u,x=!(e(p)&&e(g)&&e(_));return a(),y(`div`,{role:`switch`,"aria-checked":i,class:v([`${n}-switch`,this.themeClass,x&&`${n}-switch--icon`,i&&`${n}-switch--active`,r&&`${n}-switch--disabled`,this.round&&`${n}-switch--round`,this.loading&&`${n}-switch--loading`,this.pressed&&`${n}-switch--pressed`,this.rubberBand&&`${n}-switch--rubber-band`]),tabindex:this.mergedDisabled?void 0:0,style:h(this.cssVars),onClick:this.handleClick,onFocus:this.handleFocus,onBlur:this.handleBlur,onKeyup:this.handleKeyup,onKeydown:this.handleKeydown},[s(`div`,{class:v(`${n}-switch__rail`),"aria-hidden":`true`,style:h(c)},[M(()=>o(d,e=>o(f,t=>e||t?(a(),y(`div`,{key:4,"aria-hidden":!0,class:v(`${n}-switch__children-placeholder`)},[s(`div`,{class:v(`${n}-switch__rail-placeholder`)},[s(`div`,{class:v(`${n}-switch__button-placeholder`)},null,2),M(()=>e)],2),s(`div`,{class:v(`${n}-switch__rail-placeholder`)},[s(`div`,{class:v(`${n}-switch__button-placeholder`)},null,2),M(()=>t)],2)],2)):null))),s(`div`,{class:v(`${n}-switch__button`)},[M(()=>o(p,e=>o(g,r=>o(_,i=>(a(),b(D,null,{default:()=>this.loading?(a(),b(m,t({key:`loading`,clsPrefix:n,strokeWidth:20},this.spinProps),null,16,[`clsPrefix`])):this.checked&&(r||e)?(a(),y(`div`,{class:v(`${n}-switch__button-icon`),key:r?`checked-icon`:`icon`},[M(()=>r||e)],2)):!this.checked&&(i||e)?(a(),y(`div`,{class:v(`${n}-switch__button-icon`),key:i?`unchecked-icon`:`icon`},[M(()=>i||e)],2)):null},1024)))))),M(()=>o(d,e=>e&&(a(),y(`div`,{key:`checked`,class:v(`${n}-switch__checked`)},[M(()=>e)],2)))),M(()=>o(f,e=>e&&(a(),y(`div`,{key:`unchecked`,class:v(`${n}-switch__unchecked`)},[M(()=>e)],2))))],2)],6)],46,I)}});export{z as t};