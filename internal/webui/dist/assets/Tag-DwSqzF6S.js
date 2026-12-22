import{Ar as e,At as t,Dn as n,Lr as r,Nr as i,Pt as a,Qr as o,Zr as s,_i as c,_t as l,cr as u,dr as d,fi as f,fn as p,fr as m,gn as h,gt as g,in as _,jr as v,kr as y,lr as b,mi as x,mr as S,mt as C,nn as w,pr as T,sn as E,tn as D,wn as O,yn as k,zt as A}from"./index-CQjEGIfG.js";var j={name:`Tag`,common:_,self:function(e){let{textColor2:t,primaryColorHover:n,primaryColorPressed:r,primaryColor:i,infoColor:a,successColor:o,warningColor:s,errorColor:c,baseColor:u,borderColor:d,opacityDisabled:f,tagColor:p,closeIconColor:m,closeIconColorHover:h,closeIconColorPressed:g,borderRadiusSmall:_,fontSizeMini:v,fontSizeTiny:y,fontSizeSmall:b,fontSizeMedium:x,heightMini:S,heightTiny:C,heightSmall:w,heightMedium:T,closeColorHover:D,closeColorPressed:O,buttonColor2Hover:k,buttonColor2Pressed:A,fontWeightStrong:j}=e;return{...l,closeBorderRadius:_,heightTiny:S,heightSmall:C,heightMedium:w,heightLarge:T,borderRadius:_,opacityDisabled:f,fontSizeTiny:v,fontSizeSmall:y,fontSizeMedium:b,fontSizeLarge:x,fontWeightStrong:j,textColorCheckable:t,textColorHoverCheckable:t,textColorPressedCheckable:t,textColorChecked:u,colorCheckable:`#0000`,colorHoverCheckable:k,colorPressedCheckable:A,colorChecked:i,colorCheckedHover:n,colorCheckedPressed:r,border:`1px solid ${d}`,textColor:t,color:p,colorBordered:`rgb(250, 250, 252)`,closeIconColor:m,closeIconColorHover:h,closeIconColorPressed:g,closeColorHover:D,closeColorPressed:O,borderPrimary:`1px solid ${E(i,{alpha:.3})}`,textColorPrimary:i,colorPrimary:E(i,{alpha:.12}),colorBorderedPrimary:E(i,{alpha:.1}),closeIconColorPrimary:i,closeIconColorHoverPrimary:i,closeIconColorPressedPrimary:i,closeColorHoverPrimary:E(i,{alpha:.12}),closeColorPressedPrimary:E(i,{alpha:.18}),borderInfo:`1px solid ${E(a,{alpha:.3})}`,textColorInfo:a,colorInfo:E(a,{alpha:.12}),colorBorderedInfo:E(a,{alpha:.1}),closeIconColorInfo:a,closeIconColorHoverInfo:a,closeIconColorPressedInfo:a,closeColorHoverInfo:E(a,{alpha:.12}),closeColorPressedInfo:E(a,{alpha:.18}),borderSuccess:`1px solid ${E(o,{alpha:.3})}`,textColorSuccess:o,colorSuccess:E(o,{alpha:.12}),colorBorderedSuccess:E(o,{alpha:.1}),closeIconColorSuccess:o,closeIconColorHoverSuccess:o,closeIconColorPressedSuccess:o,closeColorHoverSuccess:E(o,{alpha:.12}),closeColorPressedSuccess:E(o,{alpha:.18}),borderWarning:`1px solid ${E(s,{alpha:.35})}`,textColorWarning:s,colorWarning:E(s,{alpha:.15}),colorBorderedWarning:E(s,{alpha:.12}),closeIconColorWarning:s,closeIconColorHoverWarning:s,closeIconColorPressedWarning:s,closeColorHoverWarning:E(s,{alpha:.12}),closeColorPressedWarning:E(s,{alpha:.18}),borderError:`1px solid ${E(c,{alpha:.23})}`,textColorError:c,colorError:E(c,{alpha:.1}),colorBorderedError:E(c,{alpha:.08}),closeIconColorError:c,closeIconColorHoverError:c,closeIconColorPressedError:c,closeColorHoverError:E(c,{alpha:.12}),closeColorPressedError:E(c,{alpha:.18})}}},M={color:Object,type:{type:String,default:`default`},round:Boolean,size:String,closable:Boolean,disabled:{type:Boolean,default:void 0}},N=b(`tag`,`
 --n-close-margin: var(--n-close-margin-top) var(--n-close-margin-right) var(--n-close-margin-bottom) var(--n-close-margin-left);
 white-space: nowrap;
 position: relative;
 box-sizing: border-box;
 cursor: default;
 display: inline-flex;
 align-items: center;
 flex-wrap: nowrap;
 padding: var(--n-padding);
 border-radius: var(--n-border-radius);
 color: var(--n-text-color);
 background-color: var(--n-color);
 transition: 
 border-color .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier),
 opacity .3s var(--n-bezier);
 line-height: 1;
 height: var(--n-height);
 font-size: var(--n-font-size);
`,[m(`strong`,`
 font-weight: var(--n-font-weight-strong);
 `),d(`border`,`
 pointer-events: none;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 border-radius: inherit;
 border: var(--n-border);
 transition: border-color .3s var(--n-bezier);
 `),d(`icon`,`
 display: flex;
 margin: 0 4px 0 0;
 color: var(--n-text-color);
 transition: color .3s var(--n-bezier);
 font-size: var(--n-avatar-size-override);
 `),d(`avatar`,`
 display: flex;
 margin: 0 6px 0 0;
 `),d(`close`,`
 margin: var(--n-close-margin);
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 `),m(`round`,`
 padding: 0 calc(var(--n-height) / 3);
 border-radius: calc(var(--n-height) / 2);
 `,[d(`icon`,`
 margin: 0 4px 0 calc((var(--n-height) - 8px) / -2);
 `),d(`avatar`,`
 margin: 0 6px 0 calc((var(--n-height) - 8px) / -2);
 `),m(`closable`,`
 padding: 0 calc(var(--n-height) / 4) 0 calc(var(--n-height) / 3);
 `)]),m(`icon, avatar`,[m(`round`,`
 padding: 0 calc(var(--n-height) / 3) 0 calc(var(--n-height) / 2);
 `)]),m(`disabled`,`
 cursor: not-allowed !important;
 opacity: var(--n-opacity-disabled);
 `),m(`checkable`,`
 cursor: pointer;
 box-shadow: none;
 color: var(--n-text-color-checkable);
 background-color: var(--n-color-checkable);
 `,[T(`disabled`,[u(`&:hover`,`background-color: var(--n-color-hover-checkable);`,[T(`checked`,`color: var(--n-text-color-hover-checkable);`)]),u(`&:active`,`background-color: var(--n-color-pressed-checkable);`,[T(`checked`,`color: var(--n-text-color-pressed-checkable);`)])]),m(`checked`,`
 color: var(--n-text-color-checked);
 background-color: var(--n-color-checked);
 `,[T(`disabled`,[u(`&:hover`,`background-color: var(--n-color-checked-hover);`),u(`&:active`,`background-color: var(--n-color-checked-pressed);`)])])])]),P=[`onClick`,`onMouseenter`,`onMouseleave`],F={...D.props,...M,bordered:{type:Boolean,default:void 0},checked:Boolean,checkable:Boolean,strong:Boolean,triggerClickOnClose:Boolean,onClose:[Array,Function],onMouseenter:Function,onMouseleave:Function,"onUpdate:checked":Function,onUpdateChecked:Function,internalCloseFocusable:{type:Boolean,default:!0},internalCloseIsButtonTag:{type:Boolean,default:!0},onCheckedChange:Function},I=n(`n-tag`),L=r({name:`Tag`,props:F,slots:Object,setup(e){let n=f(null),{mergedBorderedRef:r,mergedClsPrefixRef:i,inlineThemeDisabled:a,mergedRtlRef:s,mergedComponentPropsRef:c}=O(e),l=y(()=>e.size||c?.value?.Tag?.size||`medium`),u=D(`Tag`,`-tag`,N,j,e,i);o(I,{roundRef:x(e,`round`)});let d={setTextContent(e){let{value:t}=n;t&&(t.textContent=e)}},m=t(`Tag`,s,i),h=y(()=>{let{type:t,color:{color:n,textColor:i}={}}=e,a=l.value,{common:{cubicBezierEaseInOut:o},self:{padding:s,closeMargin:c,borderRadius:d,opacityDisabled:f,textColorCheckable:m,textColorHoverCheckable:h,textColorPressedCheckable:g,textColorChecked:_,colorCheckable:v,colorHoverCheckable:y,colorPressedCheckable:b,colorChecked:x,colorCheckedHover:C,colorCheckedPressed:w,closeBorderRadius:T,fontWeightStrong:E,[S(`colorBordered`,t)]:D,[S(`closeSize`,a)]:O,[S(`closeIconSize`,a)]:k,[S(`fontSize`,a)]:A,[S(`height`,a)]:j,[S(`color`,t)]:M,[S(`textColor`,t)]:N,[S(`border`,t)]:P,[S(`closeIconColor`,t)]:F,[S(`closeIconColorHover`,t)]:I,[S(`closeIconColorPressed`,t)]:L,[S(`closeColorHover`,t)]:R,[S(`closeColorPressed`,t)]:z}}=u.value,B=p(c);return{"--n-font-weight-strong":E,"--n-avatar-size-override":`calc(${j} - 8px)`,"--n-bezier":o,"--n-border-radius":d,"--n-border":P,"--n-close-icon-size":k,"--n-close-color-pressed":z,"--n-close-color-hover":R,"--n-close-border-radius":T,"--n-close-icon-color":F,"--n-close-icon-color-hover":I,"--n-close-icon-color-pressed":L,"--n-close-icon-color-disabled":F,"--n-close-margin-top":B.top,"--n-close-margin-right":B.right,"--n-close-margin-bottom":B.bottom,"--n-close-margin-left":B.left,"--n-close-size":O,"--n-color":n||(r.value?D:M),"--n-color-checkable":v,"--n-color-checked":x,"--n-color-checked-hover":C,"--n-color-checked-pressed":w,"--n-color-hover-checkable":y,"--n-color-pressed-checkable":b,"--n-font-size":A,"--n-height":j,"--n-opacity-disabled":f,"--n-padding":s,"--n-text-color":i||N,"--n-text-color-checkable":m,"--n-text-color-checked":_,"--n-text-color-hover-checkable":h,"--n-text-color-pressed-checkable":g}}),_=a?w(`tag`,y(()=>{let t=``,{type:n,color:{color:i,textColor:a}={}}=e;return t+=n[0],t+=l.value[0],i&&(t+=`a${g(i)}`),a&&(t+=`b${g(a)}`),r.value&&(t+=`c`),t}),h,e):void 0;return{...d,rtlEnabled:m,mergedClsPrefix:i,contentRef:n,mergedBordered:r,handleClick:function(){if(!e.disabled&&e.checkable){let{checked:t,onCheckedChange:n,onUpdateChecked:r,"onUpdate:checked":i}=e;r&&r(!t),i&&i(!t),n&&n(!t)}},handleCloseClick:function(t){if(e.triggerClickOnClose||t.stopPropagation(),!e.disabled){let{onClose:n}=e;n&&A(n,t)}},cssVars:a?void 0:h,themeClass:_?.themeClass,onRender:_?.onRender}},render(){let{mergedClsPrefix:t,rtlEnabled:n,closable:r,color:{borderColor:o}={},round:l,onRender:u,$slots:d}=this;u?.();let f=a(d.avatar,e=>e&&(s(),i(`div`,{class:h(`${t}-tag__avatar`)},[k(()=>e)],2))),p=a(d.icon,e=>e&&(s(),i(`div`,{class:h(`${t}-tag__icon`)},[k(()=>e)],2)));return s(),i(`div`,{class:h([`${t}-tag`,this.themeClass,{[`${t}-tag--rtl`]:n,[`${t}-tag--strong`]:this.strong,[`${t}-tag--disabled`]:this.disabled,[`${t}-tag--checkable`]:this.checkable,[`${t}-tag--checked`]:this.checkable&&this.checked,[`${t}-tag--round`]:l,[`${t}-tag--avatar`]:f,[`${t}-tag--icon`]:p,[`${t}-tag--closable`]:r}]),style:c(this.cssVars),onClick:this.handleClick,onMouseenter:this.onMouseenter,onMouseleave:this.onMouseleave},[k(()=>p||f),e(`span`,{class:h(`${t}-tag__content`),ref:`contentRef`},[k(()=>this.$slots.default?.())],2),!this.checkable&&r?(s(),v(C,{key:0,clsPrefix:t,class:h(`${t}-tag__close`),disabled:this.disabled,onClick:this.handleCloseClick,focusable:this.internalCloseFocusable,round:l,isButtonTag:this.internalCloseIsButtonTag,absolute:!0},null,8,[`clsPrefix`,`class`,`disabled`,`onClick`,`focusable`,`round`,`isButtonTag`])):k(()=>null),!this.checkable&&this.mergedBordered?(s(),i(`div`,{key:2,class:h(`${t}-tag__border`),style:c({borderColor:o})},null,6)):k(()=>null)],46,P)}});export{L as t};