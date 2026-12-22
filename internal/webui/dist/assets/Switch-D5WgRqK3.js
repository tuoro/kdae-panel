import{Ar as e,Lr as t,Nr as n,Pt as r,Ur as i,Zr as a,_i as o,cr as s,dr as c,fi as l,fr as u,gn as d,in as f,it as p,jr as m,jt as h,kr as g,lr as _,mi as v,mr as y,nn as b,ot as x,pn as S,pr as C,rt as w,sn as T,tn as E,tt as D,un as O,wn as k,y as A,yn as j,zt as M}from"./index-DoomgNlz.js";import{r as N}from"./Space-C2SJYPNS.js";var P={name:`Switch`,common:f,self:function(e){let{primaryColor:t,opacityDisabled:n,borderRadius:r,textColor3:i}=e;return{...A,iconColor:i,textColor:`white`,loadingColor:t,opacityDisabled:n,railColor:`rgba(0, 0, 0, .14)`,railColorActive:t,buttonBoxShadow:`0 1px 4px 0 rgba(0, 0, 0, 0.3), inset 0 0 1px 0 rgba(0, 0, 0, 0.05)`,buttonColor:`#FFF`,railBorderRadiusSmall:r,railBorderRadiusMedium:r,railBorderRadiusLarge:r,buttonBorderRadiusSmall:r,buttonBorderRadiusMedium:r,buttonBorderRadiusLarge:r,boxShadowFocus:`0 0 0 2px ${T(t,{alpha:.2})}`}}},F=_(`switch`,`
 height: var(--n-height);
 min-width: var(--n-width);
 vertical-align: middle;
 user-select: none;
 -webkit-user-select: none;
 display: inline-flex;
 outline: none;
 justify-content: center;
 align-items: center;
`,[c(`children-placeholder`,`
 height: var(--n-rail-height);
 display: flex;
 flex-direction: column;
 overflow: hidden;
 pointer-events: none;
 visibility: hidden;
 `),c(`rail-placeholder`,`
 display: flex;
 flex-wrap: none;
 `),c(`button-placeholder`,`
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
 `,[w({left:`50%`,top:`50%`,originalTransform:`translateX(-50%) translateY(-50%)`})]),c(`checked, unchecked`,`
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
 `),c(`checked`,`
 right: 0;
 padding-right: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),c(`unchecked`,`
 left: 0;
 justify-content: flex-end;
 padding-left: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),s(`&:focus`,[c(`rail`,`
 box-shadow: var(--n-box-shadow-focus);
 `)]),u(`round`,[c(`rail`,`border-radius: calc(var(--n-rail-height) / 2);`,[c(`button`,`border-radius: calc(var(--n-button-height) / 2);`)])]),C(`disabled`,[C(`icon`,[u(`rubber-band`,[u(`pressed`,[c(`rail`,[c(`button`,`max-width: var(--n-button-width-pressed);`)])]),c(`rail`,[s(`&:active`,[c(`button`,`max-width: var(--n-button-width-pressed);`)])]),u(`active`,[u(`pressed`,[c(`rail`,[c(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])]),c(`rail`,[s(`&:active`,[c(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])])])])])]),u(`active`,[c(`rail`,[c(`button`,`left: calc(100% - var(--n-button-width) - var(--n-offset))`)])]),c(`rail`,`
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
 `,[c(`button-icon`,`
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
 `,[w()]),c(`button`,`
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
 `)]),u(`active`,[c(`rail`,`background-color: var(--n-rail-color-active);`)]),u(`loading`,[c(`rail`,`
 cursor: wait;
 `)]),u(`disabled`,[c(`rail`,`
 cursor: not-allowed;
 opacity: .5;
 `)])]),I=[`aria-checked`,`tabindex`,`onClick`,`onFocus`,`onBlur`,`onKeyup`,`onKeydown`],L={...E.props,size:String,value:{type:[String,Number,Boolean],default:void 0},loading:Boolean,defaultValue:{type:[String,Number,Boolean],default:!1},disabled:{type:Boolean,default:void 0},round:{type:Boolean,default:!0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],checkedValue:{type:[String,Number,Boolean],default:!0},uncheckedValue:{type:[String,Number,Boolean],default:!1},railStyle:Function,rubberBand:{type:Boolean,default:!0},spinProps:Object,onChange:[Function,Array]},R,z=t({name:`Switch`,props:L,slots:Object,setup(e){R===void 0&&(R=typeof CSS<`u`?CSS.supports!==void 0&&CSS.supports(`width`,`max(1px)`):!0);let{mergedClsPrefixRef:t,inlineThemeDisabled:n,mergedComponentPropsRef:r}=k(e),i=E(`Switch`,`-switch`,F,P,e,t),a=x(e,{mergedSize(t){return e.size===void 0?t?t.mergedSize.value:r?.value?.Switch?.size||`medium`:e.size}}),{mergedSizeRef:o,mergedDisabledRef:s}=a,c=l(e.defaultValue),u=v(e,`value`),d=N(u,c),f=g(()=>d.value===e.checkedValue),p=l(!1),m=l(!1),h=g(()=>{let{railStyle:t}=e;if(t)return t({focused:m.value,checked:f.value})});function _(t){let{"onUpdate:value":n,onChange:r,onUpdateValue:i}=e,{nTriggerFormInput:o,nTriggerFormChange:s}=a;n&&M(n,t),i&&M(i,t),r&&M(r,t),c.value=t,o(),s()}let C=g(()=>{let{value:e}=o,{self:{opacityDisabled:t,railColor:n,railColorActive:r,buttonBoxShadow:a,buttonColor:s,boxShadowFocus:c,loadingColor:l,textColor:u,iconColor:d,[y(`buttonHeight`,e)]:f,[y(`buttonWidth`,e)]:p,[y(`buttonWidthPressed`,e)]:m,[y(`railHeight`,e)]:h,[y(`railWidth`,e)]:g,[y(`railBorderRadius`,e)]:_,[y(`buttonBorderRadius`,e)]:v},common:{cubicBezierEaseInOut:b}}=i.value,x,C,w;return R?(x=`calc((${h} - ${f}) / 2)`,C=`max(${h}, ${f})`,w=`max(${g}, calc(${g} + ${f} - ${h}))`):(x=S((O(h)-O(f))/2),C=S(Math.max(O(h),O(f))),w=O(h)>O(f)?g:S(O(g)+O(f)-O(h))),{"--n-bezier":b,"--n-button-border-radius":v,"--n-button-box-shadow":a,"--n-button-color":s,"--n-button-width":p,"--n-button-width-pressed":m,"--n-button-height":f,"--n-height":C,"--n-offset":x,"--n-opacity-disabled":t,"--n-rail-border-radius":_,"--n-rail-color":n,"--n-rail-color-active":r,"--n-rail-height":h,"--n-rail-width":g,"--n-width":w,"--n-box-shadow-focus":c,"--n-loading-color":l,"--n-text-color":u,"--n-icon-color":d}}),w=n?b(`switch`,g(()=>o.value[0]),C,e):void 0;return{handleClick:function(){e.loading||s.value||(d.value===e.checkedValue?_(e.uncheckedValue):_(e.checkedValue))},handleBlur:function(){m.value=!1,function(){let{nTriggerFormBlur:e}=a;e()}(),p.value=!1},handleFocus:function(){m.value=!0,function(){let{nTriggerFormFocus:e}=a;e()}()},handleKeyup:function(t){e.loading||s.value||t.key===` `&&(d.value===e.checkedValue?_(e.uncheckedValue):_(e.checkedValue),p.value=!1)},handleKeydown:function(t){e.loading||s.value||t.key===` `&&(t.preventDefault(),p.value=!0)},mergedRailStyle:h,pressed:p,mergedClsPrefix:t,mergedValue:d,checked:f,mergedDisabled:s,cssVars:n?void 0:C,themeClass:w?.themeClass,onRender:w?.onRender}},render(){let{mergedClsPrefix:t,mergedDisabled:s,checked:c,mergedRailStyle:l,onRender:u,$slots:f}=this;u?.();let{checked:g,unchecked:_,icon:v,"checked-icon":y,"unchecked-icon":b}=f,x=!(h(v)&&h(y)&&h(b));return a(),n(`div`,{role:`switch`,"aria-checked":c,class:d([`${t}-switch`,this.themeClass,x&&`${t}-switch--icon`,c&&`${t}-switch--active`,s&&`${t}-switch--disabled`,this.round&&`${t}-switch--round`,this.loading&&`${t}-switch--loading`,this.pressed&&`${t}-switch--pressed`,this.rubberBand&&`${t}-switch--rubber-band`]),tabindex:this.mergedDisabled?void 0:0,style:o(this.cssVars),onClick:this.handleClick,onFocus:this.handleFocus,onBlur:this.handleBlur,onKeyup:this.handleKeyup,onKeydown:this.handleKeydown},[e(`div`,{class:d(`${t}-switch__rail`),"aria-hidden":`true`,style:o(l)},[j(()=>r(g,i=>r(_,r=>i||r?(a(),n(`div`,{key:4,"aria-hidden":!0,class:d(`${t}-switch__children-placeholder`)},[e(`div`,{class:d(`${t}-switch__rail-placeholder`)},[e(`div`,{class:d(`${t}-switch__button-placeholder`)},null,2),j(()=>i)],2),e(`div`,{class:d(`${t}-switch__rail-placeholder`)},[e(`div`,{class:d(`${t}-switch__button-placeholder`)},null,2),j(()=>r)],2)],2)):null))),e(`div`,{class:d(`${t}-switch__button`)},[j(()=>r(v,e=>r(y,o=>r(b,r=>(a(),m(p,null,{default:()=>this.loading?(a(),m(D,i({key:`loading`,clsPrefix:t,strokeWidth:20},this.spinProps),null,16,[`clsPrefix`])):this.checked&&(o||e)?(a(),n(`div`,{class:d(`${t}-switch__button-icon`),key:o?`checked-icon`:`icon`},[j(()=>o||e)],2)):!this.checked&&(r||e)?(a(),n(`div`,{class:d(`${t}-switch__button-icon`),key:r?`unchecked-icon`:`icon`},[j(()=>r||e)],2)):null},1024)))))),j(()=>r(g,e=>e&&(a(),n(`div`,{key:`checked`,class:d(`${t}-switch__checked`)},[j(()=>e)],2)))),j(()=>r(_,e=>e&&(a(),n(`div`,{key:`unchecked`,class:d(`${t}-switch__unchecked`)},[j(()=>e)],2))))],2)],6)],46,I)}});export{z as t};