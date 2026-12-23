import{$r as e,G as t,Ht as n,J as r,Kn as i,Ot as a,Qn as o,Qt as s,Tr as c,Vt as l,Wt as u,X as d,Xn as f,Yn as p,Yt as m,Zn as h,_r as g,ai as _,br as v,cn as y,gr as b,jr as x,q as S,qn as C,qt as w,rn as T,ti as E,tn as D,v as O,vr as k,wt as A,xt as j,zr as M}from"./index-DF6l8ssq.js";import{C as N}from"./TrashOutline-Bf1qzYNK.js";var P={name:`Switch`,common:u,self:function(e){let{primaryColor:t,opacityDisabled:n,borderRadius:r,textColor3:i}=e;return{...O,iconColor:i,textColor:`white`,loadingColor:t,opacityDisabled:n,railColor:`rgba(0, 0, 0, .14)`,railColorActive:t,buttonBoxShadow:`0 1px 4px 0 rgba(0, 0, 0, 0.3), inset 0 0 1px 0 rgba(0, 0, 0, 0.05)`,buttonColor:`#FFF`,railBorderRadiusSmall:r,railBorderRadiusMedium:r,railBorderRadiusLarge:r,buttonBorderRadiusSmall:r,buttonBorderRadiusMedium:r,buttonBorderRadiusLarge:r,boxShadowFocus:`0 0 0 2px ${w(t,{alpha:.2})}`}}},F=C(`switch`,`
 height: var(--n-height);
 min-width: var(--n-width);
 vertical-align: middle;
 user-select: none;
 -webkit-user-select: none;
 display: inline-flex;
 outline: none;
 justify-content: center;
 align-items: center;
`,[p(`children-placeholder`,`
 height: var(--n-rail-height);
 display: flex;
 flex-direction: column;
 overflow: hidden;
 pointer-events: none;
 visibility: hidden;
 `),p(`rail-placeholder`,`
 display: flex;
 flex-wrap: none;
 `),p(`button-placeholder`,`
 width: calc(1.75 * var(--n-rail-height));
 height: var(--n-rail-height);
 `),C(`base-loading`,`
 position: absolute;
 top: 50%;
 left: 50%;
 transform: translateX(-50%) translateY(-50%);
 font-size: calc(var(--n-button-width) - 4px);
 color: var(--n-loading-color);
 transition: color .3s var(--n-bezier);
 `,[S({left:`50%`,top:`50%`,originalTransform:`translateX(-50%) translateY(-50%)`})]),p(`checked, unchecked`,`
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
 `),p(`checked`,`
 right: 0;
 padding-right: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),p(`unchecked`,`
 left: 0;
 justify-content: flex-end;
 padding-left: calc(1.25 * var(--n-rail-height) - var(--n-offset));
 `),i(`&:focus`,[p(`rail`,`
 box-shadow: var(--n-box-shadow-focus);
 `)]),f(`round`,[p(`rail`,`border-radius: calc(var(--n-rail-height) / 2);`,[p(`button`,`border-radius: calc(var(--n-button-height) / 2);`)])]),h(`disabled`,[h(`icon`,[f(`rubber-band`,[f(`pressed`,[p(`rail`,[p(`button`,`max-width: var(--n-button-width-pressed);`)])]),p(`rail`,[i(`&:active`,[p(`button`,`max-width: var(--n-button-width-pressed);`)])]),f(`active`,[f(`pressed`,[p(`rail`,[p(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])]),p(`rail`,[i(`&:active`,[p(`button`,`left: calc(100% - var(--n-offset) - var(--n-button-width-pressed));`)])])])])])]),f(`active`,[p(`rail`,[p(`button`,`left: calc(100% - var(--n-button-width) - var(--n-offset))`)])]),p(`rail`,`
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
 `,[p(`button-icon`,`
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
 `,[S()]),p(`button`,`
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
 `)]),f(`active`,[p(`rail`,`background-color: var(--n-rail-color-active);`)]),f(`loading`,[p(`rail`,`
 cursor: wait;
 `)]),f(`disabled`,[p(`rail`,`
 cursor: not-allowed;
 opacity: .5;
 `)])]),I=[`aria-checked`,`tabindex`,`onClick`,`onFocus`,`onBlur`,`onKeyup`,`onKeydown`],L={...l.props,size:String,value:{type:[String,Number,Boolean],default:void 0},loading:Boolean,defaultValue:{type:[String,Number,Boolean],default:!1},disabled:{type:Boolean,default:void 0},round:{type:Boolean,default:!0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],checkedValue:{type:[String,Number,Boolean],default:!0},uncheckedValue:{type:[String,Number,Boolean],default:!1},railStyle:Function,rubberBand:{type:Boolean,default:!0},spinProps:Object,onChange:[Function,Array]},R,z=c({name:`Switch`,props:L,slots:Object,setup(t){R===void 0&&(R=typeof CSS<`u`?CSS.supports!==void 0&&CSS.supports(`width`,`max(1px)`):!0);let{mergedClsPrefixRef:r,inlineThemeDisabled:i,mergedComponentPropsRef:c}=y(t),u=l(`Switch`,`-switch`,F,P,t,r),f=d(t,{mergedSize(e){return t.size===void 0?e?e.mergedSize.value:c?.value?.Switch?.size||`medium`:t.size}}),{mergedSizeRef:p,mergedDisabledRef:h}=f,g=e(t.defaultValue),_=E(t,`value`),v=N(_,g),x=b(()=>v.value===t.checkedValue),S=e(!1),C=e(!1),w=b(()=>{let{railStyle:e}=t;if(e)return e({focused:C.value,checked:x.value})});function T(e){let{"onUpdate:value":n,onChange:r,onUpdateValue:i}=t,{nTriggerFormInput:o,nTriggerFormChange:s}=f;n&&a(n,e),i&&a(i,e),r&&a(r,e),g.value=e,o(),s()}let D=b(()=>{let{value:e}=p,{self:{opacityDisabled:t,railColor:n,railColorActive:r,buttonBoxShadow:i,buttonColor:a,boxShadowFocus:c,loadingColor:l,textColor:d,iconColor:f,[o(`buttonHeight`,e)]:h,[o(`buttonWidth`,e)]:g,[o(`buttonWidthPressed`,e)]:_,[o(`railHeight`,e)]:v,[o(`railWidth`,e)]:y,[o(`railBorderRadius`,e)]:b,[o(`buttonBorderRadius`,e)]:x},common:{cubicBezierEaseInOut:S}}=u.value,C,w,T;return R?(C=`calc((${v} - ${h}) / 2)`,w=`max(${v}, ${h})`,T=`max(${y}, calc(${y} + ${h} - ${v}))`):(C=s((m(v)-m(h))/2),w=s(Math.max(m(v),m(h))),T=m(v)>m(h)?y:s(m(y)+m(h)-m(v))),{"--n-bezier":S,"--n-button-border-radius":x,"--n-button-box-shadow":i,"--n-button-color":a,"--n-button-width":g,"--n-button-width-pressed":_,"--n-button-height":h,"--n-height":w,"--n-offset":C,"--n-opacity-disabled":t,"--n-rail-border-radius":b,"--n-rail-color":n,"--n-rail-color-active":r,"--n-rail-height":v,"--n-rail-width":y,"--n-width":T,"--n-box-shadow-focus":c,"--n-loading-color":l,"--n-text-color":d,"--n-icon-color":f}}),O=i?n(`switch`,b(()=>p.value[0]),D,t):void 0;return{handleClick:function(){t.loading||h.value||(v.value===t.checkedValue?T(t.uncheckedValue):T(t.checkedValue))},handleBlur:function(){C.value=!1,function(){let{nTriggerFormBlur:e}=f;e()}(),S.value=!1},handleFocus:function(){C.value=!0,function(){let{nTriggerFormFocus:e}=f;e()}()},handleKeyup:function(e){t.loading||h.value||e.key===` `&&(v.value===t.checkedValue?T(t.uncheckedValue):T(t.checkedValue),S.value=!1)},handleKeydown:function(e){t.loading||h.value||e.key===` `&&(e.preventDefault(),S.value=!0)},mergedRailStyle:w,pressed:S,mergedClsPrefix:r,mergedValue:v,checked:x,mergedDisabled:h,cssVars:i?void 0:D,themeClass:O?.themeClass,onRender:O?.onRender}},render(){let{mergedClsPrefix:e,mergedDisabled:n,checked:i,mergedRailStyle:a,onRender:o,$slots:s}=this;o?.();let{checked:c,unchecked:l,icon:u,"checked-icon":d,"unchecked-icon":f}=s,p=!(j(u)&&j(d)&&j(f));return M(),v(`div`,{role:`switch`,"aria-checked":i,class:D([`${e}-switch`,this.themeClass,p&&`${e}-switch--icon`,i&&`${e}-switch--active`,n&&`${e}-switch--disabled`,this.round&&`${e}-switch--round`,this.loading&&`${e}-switch--loading`,this.pressed&&`${e}-switch--pressed`,this.rubberBand&&`${e}-switch--rubber-band`]),tabindex:this.mergedDisabled?void 0:0,style:_(this.cssVars),onClick:this.handleClick,onFocus:this.handleFocus,onBlur:this.handleBlur,onKeyup:this.handleKeyup,onKeydown:this.handleKeydown},[g(`div`,{class:D(`${e}-switch__rail`),"aria-hidden":`true`,style:_(a)},[T(()=>A(c,t=>A(l,n=>t||n?(M(),v(`div`,{key:4,"aria-hidden":!0,class:D(`${e}-switch__children-placeholder`)},[g(`div`,{class:D(`${e}-switch__rail-placeholder`)},[g(`div`,{class:D(`${e}-switch__button-placeholder`)},null,2),T(()=>t)],2),g(`div`,{class:D(`${e}-switch__rail-placeholder`)},[g(`div`,{class:D(`${e}-switch__button-placeholder`)},null,2),T(()=>n)],2)],2)):null))),g(`div`,{class:D(`${e}-switch__button`)},[T(()=>A(u,n=>A(d,i=>A(f,a=>(M(),k(r,null,{default:()=>this.loading?(M(),k(t,x({key:`loading`,clsPrefix:e,strokeWidth:20},this.spinProps),null,16,[`clsPrefix`])):this.checked&&(i||n)?(M(),v(`div`,{class:D(`${e}-switch__button-icon`),key:i?`checked-icon`:`icon`},[T(()=>i||n)],2)):!this.checked&&(a||n)?(M(),v(`div`,{class:D(`${e}-switch__button-icon`),key:a?`unchecked-icon`:`icon`},[T(()=>a||n)],2)):null},1024)))))),T(()=>A(c,t=>t&&(M(),v(`div`,{key:`checked`,class:D(`${e}-switch__checked`)},[T(()=>t)],2)))),T(()=>A(l,t=>t&&(M(),v(`div`,{key:`unchecked`,class:D(`${e}-switch__unchecked`)},[T(()=>t)],2))))],2)],6)],46,I)}});export{z as t};