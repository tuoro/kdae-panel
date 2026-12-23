import{$ as e,Dr as t,Hr as n,Ir as r,It as i,Mt as a,Or as o,Qt as s,Xr as c,Zt as l,_i as u,ar as d,bn as f,cr as p,di as m,en as h,fn as g,hn as _,ir as v,it as y,jr as b,kr as x,kt as S,ln as C,lr as w,nt as T,on as E,pi as D,rn as O,sr as k,tt as A,ur as j,y as M}from"./index-VjWE_36s.js";import{T as N}from"./TrashOutline-DsCM2Of4.js";var P={name:`Switch`,common:h,self:function(e){let{primaryColor:t,opacityDisabled:n,borderRadius:r,textColor3:i}=e;return{...M,iconColor:i,textColor:`white`,loadingColor:t,opacityDisabled:n,railColor:`rgba(0, 0, 0, .14)`,railColorActive:t,buttonBoxShadow:`0 1px 4px 0 rgba(0, 0, 0, 0.3), inset 0 0 1px 0 rgba(0, 0, 0, 0.05)`,buttonColor:`#FFF`,railBorderRadiusSmall:r,railBorderRadiusMedium:r,railBorderRadiusLarge:r,buttonBorderRadiusSmall:r,buttonBorderRadiusMedium:r,buttonBorderRadiusLarge:r,boxShadowFocus:`0 0 0 2px ${O(t,{alpha:.2})}`}}},F=d(`switch`,`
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
 `),d(`base-loading`,`
 position: absolute;
 top: 50%;
 left: 50%;
 transform: translateX(-50%) translateY(-50%);
 font-size: calc(var(--n-button-width) - 4px);
 color: var(--n-loading-color);
 transition: color .3s var(--n-bezier);
 `,[A({left:`50%`,top:`50%`,originalTransform:`translateX(-50%) translateY(-50%)`})]),k(`checked, unchecked`,`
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
 `),v(`&:focus`,[k(`rail`,`
 box-shadow: var(--n-box-shadow-focus);
 `)]),p(`round`,[k(`rail`,`border-radius: calc(var(--n-rail-height) / 2);`,[k(`button`,`border-radius: calc(var(--n-button-height) / 2);`)])]),w(`disabled`,[w(`icon`,[p(`rubber-band`,[p(`pressed`,[k(`rail`,[k(`button`,`max-width: var(--n-button-width-pressed);`)])]),k(`rail`,[v(`&:active`,[k(`button`,`max-width: var(--n-button-width-pressed);`)])]),p(`active`,[p(`pressed`,[k(`rail`,[k(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])]),k(`rail`,[v(`&:active`,[k(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])])])])])]),p(`active`,[k(`rail`,[k(`button`,`left: calc(100% - var(--n-button-width) - var(--n-offset))`)])]),k(`rail`,`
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
 `,[A()]),k(`button`,`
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
 `)]),p(`active`,[k(`rail`,`background-color: var(--n-rail-color-active);`)]),p(`loading`,[k(`rail`,`
 cursor: wait;
 `)]),p(`disabled`,[k(`rail`,`
 cursor: not-allowed;
 opacity: .5;
 `)])]),I=[`aria-checked`,`tabindex`,`onClick`,`onFocus`,`onBlur`,`onKeyup`,`onKeydown`],L={...l.props,size:String,value:{type:[String,Number,Boolean],default:void 0},loading:Boolean,defaultValue:{type:[String,Number,Boolean],default:!1},disabled:{type:Boolean,default:void 0},round:{type:Boolean,default:!0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],checkedValue:{type:[String,Number,Boolean],default:!0},uncheckedValue:{type:[String,Number,Boolean],default:!1},railStyle:Function,rubberBand:{type:Boolean,default:!0},spinProps:Object,onChange:[Function,Array]},R,z=r({name:`Switch`,props:L,slots:Object,setup(e){R===void 0&&(R=typeof CSS<`u`?CSS.supports!==void 0&&CSS.supports(`width`,`max(1px)`):!0);let{mergedClsPrefixRef:n,inlineThemeDisabled:r,mergedComponentPropsRef:a}=f(e),o=l(`Switch`,`-switch`,F,P,e,n),c=y(e,{mergedSize(t){return e.size===void 0?t?t.mergedSize.value:a?.value?.Switch?.size||`medium`:e.size}}),{mergedSizeRef:u,mergedDisabledRef:d}=c,p=m(e.defaultValue),h=D(e,`value`),g=N(h,p),_=t(()=>g.value===e.checkedValue),v=m(!1),b=m(!1),x=t(()=>{let{railStyle:t}=e;if(t)return t({focused:b.value,checked:_.value})});function S(t){let{"onUpdate:value":n,onChange:r,onUpdateValue:a}=e,{nTriggerFormInput:o,nTriggerFormChange:s}=c;n&&i(n,t),a&&i(a,t),r&&i(r,t),p.value=t,o(),s()}let w=t(()=>{let{value:e}=u,{self:{opacityDisabled:t,railColor:n,railColorActive:r,buttonBoxShadow:i,buttonColor:a,boxShadowFocus:s,loadingColor:c,textColor:l,iconColor:d,[j(`buttonHeight`,e)]:f,[j(`buttonWidth`,e)]:p,[j(`buttonWidthPressed`,e)]:m,[j(`railHeight`,e)]:h,[j(`railWidth`,e)]:g,[j(`railBorderRadius`,e)]:_,[j(`buttonBorderRadius`,e)]:v},common:{cubicBezierEaseInOut:y}}=o.value,b,x,S;return R?(b=`calc((${h} - ${f}) / 2)`,x=`max(${h}, ${f})`,S=`max(${g}, calc(${g} + ${f} - ${h}))`):(b=C((E(h)-E(f))/2),x=C(Math.max(E(h),E(f))),S=E(h)>E(f)?g:C(E(g)+E(f)-E(h))),{"--n-bezier":y,"--n-button-border-radius":v,"--n-button-box-shadow":i,"--n-button-color":a,"--n-button-width":p,"--n-button-width-pressed":m,"--n-button-height":f,"--n-height":x,"--n-offset":b,"--n-opacity-disabled":t,"--n-rail-border-radius":_,"--n-rail-color":n,"--n-rail-color-active":r,"--n-rail-height":h,"--n-rail-width":g,"--n-width":S,"--n-box-shadow-focus":s,"--n-loading-color":c,"--n-text-color":l,"--n-icon-color":d}}),T=r?s(`switch`,t(()=>u.value[0]),w,e):void 0;return{handleClick:function(){e.loading||d.value||(g.value===e.checkedValue?S(e.uncheckedValue):S(e.checkedValue))},handleBlur:function(){b.value=!1,function(){let{nTriggerFormBlur:e}=c;e()}(),v.value=!1},handleFocus:function(){b.value=!0,function(){let{nTriggerFormFocus:e}=c;e()}()},handleKeyup:function(t){e.loading||d.value||t.key===` `&&(g.value===e.checkedValue?S(e.uncheckedValue):S(e.checkedValue),v.value=!1)},handleKeydown:function(t){e.loading||d.value||t.key===` `&&(t.preventDefault(),v.value=!0)},mergedRailStyle:x,pressed:v,mergedClsPrefix:n,mergedValue:g,checked:_,mergedDisabled:d,cssVars:r?void 0:w,themeClass:T?.themeClass,onRender:T?.onRender}},render(){let{mergedClsPrefix:t,mergedDisabled:r,checked:i,mergedRailStyle:s,onRender:l,$slots:d}=this;l?.();let{checked:f,unchecked:p,icon:m,"checked-icon":h,"unchecked-icon":v}=d,y=!(S(m)&&S(h)&&S(v));return c(),b(`div`,{role:`switch`,"aria-checked":i,class:g([`${t}-switch`,this.themeClass,y&&`${t}-switch--icon`,i&&`${t}-switch--active`,r&&`${t}-switch--disabled`,this.round&&`${t}-switch--round`,this.loading&&`${t}-switch--loading`,this.pressed&&`${t}-switch--pressed`,this.rubberBand&&`${t}-switch--rubber-band`]),tabindex:this.mergedDisabled?void 0:0,style:u(this.cssVars),onClick:this.handleClick,onFocus:this.handleFocus,onBlur:this.handleBlur,onKeyup:this.handleKeyup,onKeydown:this.handleKeydown},[o(`div`,{class:g(`${t}-switch__rail`),"aria-hidden":`true`,style:u(s)},[_(()=>a(f,e=>a(p,n=>e||n?(c(),b(`div`,{key:4,"aria-hidden":!0,class:g(`${t}-switch__children-placeholder`)},[o(`div`,{class:g(`${t}-switch__rail-placeholder`)},[o(`div`,{class:g(`${t}-switch__button-placeholder`)},null,2),_(()=>e)],2),o(`div`,{class:g(`${t}-switch__rail-placeholder`)},[o(`div`,{class:g(`${t}-switch__button-placeholder`)},null,2),_(()=>n)],2)],2)):null))),o(`div`,{class:g(`${t}-switch__button`)},[_(()=>a(m,r=>a(h,i=>a(v,a=>(c(),x(T,null,{default:()=>this.loading?(c(),x(e,n({key:`loading`,clsPrefix:t,strokeWidth:20},this.spinProps),null,16,[`clsPrefix`])):this.checked&&(i||r)?(c(),b(`div`,{class:g(`${t}-switch__button-icon`),key:i?`checked-icon`:`icon`},[_(()=>i||r)],2)):!this.checked&&(a||r)?(c(),b(`div`,{class:g(`${t}-switch__button-icon`),key:a?`unchecked-icon`:`icon`},[_(()=>a||r)],2)):null},1024)))))),_(()=>a(f,e=>e&&(c(),b(`div`,{key:`checked`,class:g(`${t}-switch__checked`)},[_(()=>e)],2)))),_(()=>a(p,e=>e&&(c(),b(`div`,{key:`unchecked`,class:g(`${t}-switch__unchecked`)},[_(()=>e)],2))))],2)],6)],46,I)}});export{z as t};