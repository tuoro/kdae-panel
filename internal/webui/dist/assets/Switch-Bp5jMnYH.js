import{$ as e,Ar as t,Dr as n,Er as r,Fr as i,It as a,Mt as o,Or as s,Qt as c,Vr as l,Yr as u,Zt as d,ar as f,bn as p,cr as m,en as h,fi as g,fn as _,gi as v,hn as y,ir as b,it as x,kt as S,ln as C,lr as w,nt as T,on as E,rn as D,sr as O,tt as k,ui as A,ur as j,y as M}from"./index-DmmYB699.js";import{T as N}from"./TrashOutline-DhJxj9Vr.js";var P={name:`Switch`,common:h,self:function(e){let{primaryColor:t,opacityDisabled:n,borderRadius:r,textColor3:i}=e;return{...M,iconColor:i,textColor:`white`,loadingColor:t,opacityDisabled:n,railColor:`rgba(0, 0, 0, .14)`,railColorActive:t,buttonBoxShadow:`0 1px 4px 0 rgba(0, 0, 0, 0.3), inset 0 0 1px 0 rgba(0, 0, 0, 0.05)`,buttonColor:`#FFF`,railBorderRadiusSmall:r,railBorderRadiusMedium:r,railBorderRadiusLarge:r,buttonBorderRadiusSmall:r,buttonBorderRadiusMedium:r,buttonBorderRadiusLarge:r,boxShadowFocus:`0 0 0 2px ${D(t,{alpha:.2})}`}}},F=f(`switch`,`
 height: var(--n-height);
 min-width: var(--n-width);
 vertical-align: middle;
 user-select: none;
 -webkit-user-select: none;
 display: inline-flex;
 outline: none;
 justify-content: center;
 align-items: center;
`,[O(`children-placeholder`,`
 height: var(--n-rail-height);
 display: flex;
 flex-direction: column;
 overflow: hidden;
 pointer-events: none;
 visibility: hidden;
 `),O(`rail-placeholder`,`
 display: flex;
 flex-wrap: none;
 `),O(`button-placeholder`,`
 width: calc(1.75 * var(--n-rail-height));
 height: var(--n-rail-height);
 `),f(`base-loading`,`
 position: absolute;
 top: 50%;
 left: 50%;
 transform: translateX(-50%) translateY(-50%);
 font-size: calc(var(--n-button-width) - 4px);
 color: var(--n-loading-color);
 transition: color .3s var(--n-bezier);
 `,[k({left:`50%`,top:`50%`,originalTransform:`translateX(-50%) translateY(-50%)`})]),O(`checked, unchecked`,`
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
 `),O(`checked`,`
 right: 0;
 padding-right: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),O(`unchecked`,`
 left: 0;
 justify-content: flex-end;
 padding-left: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),b(`&:focus`,[O(`rail`,`
 box-shadow: var(--n-box-shadow-focus);
 `)]),m(`round`,[O(`rail`,`border-radius: calc(var(--n-rail-height) / 2);`,[O(`button`,`border-radius: calc(var(--n-button-height) / 2);`)])]),w(`disabled`,[w(`icon`,[m(`rubber-band`,[m(`pressed`,[O(`rail`,[O(`button`,`max-width: var(--n-button-width-pressed);`)])]),O(`rail`,[b(`&:active`,[O(`button`,`max-width: var(--n-button-width-pressed);`)])]),m(`active`,[m(`pressed`,[O(`rail`,[O(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])]),O(`rail`,[b(`&:active`,[O(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])])])])])]),m(`active`,[O(`rail`,[O(`button`,`left: calc(100% - var(--n-button-width) - var(--n-offset))`)])]),O(`rail`,`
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
 `,[O(`button-icon`,`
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
 `,[k()]),O(`button`,`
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
 `)]),m(`active`,[O(`rail`,`background-color: var(--n-rail-color-active);`)]),m(`loading`,[O(`rail`,`
 cursor: wait;
 `)]),m(`disabled`,[O(`rail`,`
 cursor: not-allowed;
 opacity: .5;
 `)])]),I=[`aria-checked`,`tabindex`,`onClick`,`onFocus`,`onBlur`,`onKeyup`,`onKeydown`],L={...d.props,size:String,value:{type:[String,Number,Boolean],default:void 0},loading:Boolean,defaultValue:{type:[String,Number,Boolean],default:!1},disabled:{type:Boolean,default:void 0},round:{type:Boolean,default:!0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],checkedValue:{type:[String,Number,Boolean],default:!0},uncheckedValue:{type:[String,Number,Boolean],default:!1},railStyle:Function,rubberBand:{type:Boolean,default:!0},spinProps:Object,onChange:[Function,Array]},R,z=i({name:`Switch`,props:L,slots:Object,setup(e){R===void 0&&(R=typeof CSS<`u`?CSS.supports!==void 0&&CSS.supports(`width`,`max(1px)`):!0);let{mergedClsPrefixRef:t,inlineThemeDisabled:n,mergedComponentPropsRef:i}=p(e),o=d(`Switch`,`-switch`,F,P,e,t),s=x(e,{mergedSize(t){return e.size===void 0?t?t.mergedSize.value:i?.value?.Switch?.size||`medium`:e.size}}),{mergedSizeRef:l,mergedDisabledRef:u}=s,f=A(e.defaultValue),m=g(e,`value`),h=N(m,f),_=r(()=>h.value===e.checkedValue),v=A(!1),y=A(!1),b=r(()=>{let{railStyle:t}=e;if(t)return t({focused:y.value,checked:_.value})});function S(t){let{"onUpdate:value":n,onChange:r,onUpdateValue:i}=e,{nTriggerFormInput:o,nTriggerFormChange:c}=s;n&&a(n,t),i&&a(i,t),r&&a(r,t),f.value=t,o(),c()}let w=r(()=>{let{value:e}=l,{self:{opacityDisabled:t,railColor:n,railColorActive:r,buttonBoxShadow:i,buttonColor:a,boxShadowFocus:s,loadingColor:c,textColor:u,iconColor:d,[j(`buttonHeight`,e)]:f,[j(`buttonWidth`,e)]:p,[j(`buttonWidthPressed`,e)]:m,[j(`railHeight`,e)]:h,[j(`railWidth`,e)]:g,[j(`railBorderRadius`,e)]:_,[j(`buttonBorderRadius`,e)]:v},common:{cubicBezierEaseInOut:y}}=o.value,b,x,S;return R?(b=`calc((${h} - ${f}) / 2)`,x=`max(${h}, ${f})`,S=`max(${g}, calc(${g} + ${f} - ${h}))`):(b=C((E(h)-E(f))/2),x=C(Math.max(E(h),E(f))),S=E(h)>E(f)?g:C(E(g)+E(f)-E(h))),{"--n-bezier":y,"--n-button-border-radius":v,"--n-button-box-shadow":i,"--n-button-color":a,"--n-button-width":p,"--n-button-width-pressed":m,"--n-button-height":f,"--n-height":x,"--n-offset":b,"--n-opacity-disabled":t,"--n-rail-border-radius":_,"--n-rail-color":n,"--n-rail-color-active":r,"--n-rail-height":h,"--n-rail-width":g,"--n-width":S,"--n-box-shadow-focus":s,"--n-loading-color":c,"--n-text-color":u,"--n-icon-color":d}}),T=n?c(`switch`,r(()=>l.value[0]),w,e):void 0;return{handleClick:function(){e.loading||u.value||(h.value===e.checkedValue?S(e.uncheckedValue):S(e.checkedValue))},handleBlur:function(){y.value=!1,function(){let{nTriggerFormBlur:e}=s;e()}(),v.value=!1},handleFocus:function(){y.value=!0,function(){let{nTriggerFormFocus:e}=s;e()}()},handleKeyup:function(t){e.loading||u.value||t.key===` `&&(h.value===e.checkedValue?S(e.uncheckedValue):S(e.checkedValue),v.value=!1)},handleKeydown:function(t){e.loading||u.value||t.key===` `&&(t.preventDefault(),v.value=!0)},mergedRailStyle:b,pressed:v,mergedClsPrefix:t,mergedValue:h,checked:_,mergedDisabled:u,cssVars:n?void 0:w,themeClass:T?.themeClass,onRender:T?.onRender}},render(){let{mergedClsPrefix:r,mergedDisabled:i,checked:a,mergedRailStyle:c,onRender:d,$slots:f}=this;d?.();let{checked:p,unchecked:m,icon:h,"checked-icon":g,"unchecked-icon":b}=f,x=!(S(h)&&S(g)&&S(b));return u(),t(`div`,{role:`switch`,"aria-checked":a,class:_([`${r}-switch`,this.themeClass,x&&`${r}-switch--icon`,a&&`${r}-switch--active`,i&&`${r}-switch--disabled`,this.round&&`${r}-switch--round`,this.loading&&`${r}-switch--loading`,this.pressed&&`${r}-switch--pressed`,this.rubberBand&&`${r}-switch--rubber-band`]),tabindex:this.mergedDisabled?void 0:0,style:v(this.cssVars),onClick:this.handleClick,onFocus:this.handleFocus,onBlur:this.handleBlur,onKeyup:this.handleKeyup,onKeydown:this.handleKeydown},[n(`div`,{class:_(`${r}-switch__rail`),"aria-hidden":`true`,style:v(c)},[y(()=>o(p,e=>o(m,i=>e||i?(u(),t(`div`,{key:4,"aria-hidden":!0,class:_(`${r}-switch__children-placeholder`)},[n(`div`,{class:_(`${r}-switch__rail-placeholder`)},[n(`div`,{class:_(`${r}-switch__button-placeholder`)},null,2),y(()=>e)],2),n(`div`,{class:_(`${r}-switch__rail-placeholder`)},[n(`div`,{class:_(`${r}-switch__button-placeholder`)},null,2),y(()=>i)],2)],2)):null))),n(`div`,{class:_(`${r}-switch__button`)},[y(()=>o(h,n=>o(g,i=>o(b,a=>(u(),s(T,null,{default:()=>this.loading?(u(),s(e,l({key:`loading`,clsPrefix:r,strokeWidth:20},this.spinProps),null,16,[`clsPrefix`])):this.checked&&(i||n)?(u(),t(`div`,{class:_(`${r}-switch__button-icon`),key:i?`checked-icon`:`icon`},[y(()=>i||n)],2)):!this.checked&&(a||n)?(u(),t(`div`,{class:_(`${r}-switch__button-icon`),key:a?`unchecked-icon`:`icon`},[y(()=>a||n)],2)):null},1024)))))),y(()=>o(p,e=>e&&(u(),t(`div`,{key:`checked`,class:_(`${r}-switch__checked`)},[y(()=>e)],2)))),y(()=>o(m,e=>e&&(u(),t(`div`,{key:`unchecked`,class:_(`${r}-switch__unchecked`)},[y(()=>e)],2))))],2)],6)],46,I)}});export{z as t};