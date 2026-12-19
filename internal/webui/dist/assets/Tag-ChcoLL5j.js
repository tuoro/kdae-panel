import{Ar as e,At as t,Ir as n,Mr as r,On as i,Or as a,Pt as o,Tn as s,Xr as c,Yr as l,_n as u,an as d,bn as f,cn as p,fr as m,gt as h,hr as g,ht as _,kr as v,li as y,lr as b,mr as x,nn as S,pi as C,pn as w,pr as T,pt as E,tn as D,ui as O,ur as k,zt as A}from"./index-Cxz0VP9P.js";var j={name:`Tag`,common:d,self:function(e){let{textColor2:t,primaryColorHover:n,primaryColorPressed:r,primaryColor:i,infoColor:a,successColor:o,warningColor:s,errorColor:c,baseColor:l,borderColor:u,opacityDisabled:d,tagColor:f,closeIconColor:m,closeIconColorHover:g,closeIconColorPressed:_,borderRadiusSmall:v,fontSizeMini:y,fontSizeTiny:b,fontSizeSmall:x,fontSizeMedium:S,heightMini:C,heightTiny:w,heightSmall:T,heightMedium:E,closeColorHover:D,closeColorPressed:O,buttonColor2Hover:k,buttonColor2Pressed:A,fontWeightStrong:j}=e;return{...h,closeBorderRadius:v,heightTiny:C,heightSmall:w,heightMedium:T,heightLarge:E,borderRadius:v,opacityDisabled:d,fontSizeTiny:y,fontSizeSmall:b,fontSizeMedium:x,fontSizeLarge:S,fontWeightStrong:j,textColorCheckable:t,textColorHoverCheckable:t,textColorPressedCheckable:t,textColorChecked:l,colorCheckable:`#0000`,colorHoverCheckable:k,colorPressedCheckable:A,colorChecked:i,colorCheckedHover:n,colorCheckedPressed:r,border:`1px solid ${u}`,textColor:t,color:f,colorBordered:`rgb(250, 250, 252)`,closeIconColor:m,closeIconColorHover:g,closeIconColorPressed:_,closeColorHover:D,closeColorPressed:O,borderPrimary:`1px solid ${p(i,{alpha:.3})}`,textColorPrimary:i,colorPrimary:p(i,{alpha:.12}),colorBorderedPrimary:p(i,{alpha:.1}),closeIconColorPrimary:i,closeIconColorHoverPrimary:i,closeIconColorPressedPrimary:i,closeColorHoverPrimary:p(i,{alpha:.12}),closeColorPressedPrimary:p(i,{alpha:.18}),borderInfo:`1px solid ${p(a,{alpha:.3})}`,textColorInfo:a,colorInfo:p(a,{alpha:.12}),colorBorderedInfo:p(a,{alpha:.1}),closeIconColorInfo:a,closeIconColorHoverInfo:a,closeIconColorPressedInfo:a,closeColorHoverInfo:p(a,{alpha:.12}),closeColorPressedInfo:p(a,{alpha:.18}),borderSuccess:`1px solid ${p(o,{alpha:.3})}`,textColorSuccess:o,colorSuccess:p(o,{alpha:.12}),colorBorderedSuccess:p(o,{alpha:.1}),closeIconColorSuccess:o,closeIconColorHoverSuccess:o,closeIconColorPressedSuccess:o,closeColorHoverSuccess:p(o,{alpha:.12}),closeColorPressedSuccess:p(o,{alpha:.18}),borderWarning:`1px solid ${p(s,{alpha:.35})}`,textColorWarning:s,colorWarning:p(s,{alpha:.15}),colorBorderedWarning:p(s,{alpha:.12}),closeIconColorWarning:s,closeIconColorHoverWarning:s,closeIconColorPressedWarning:s,closeColorHoverWarning:p(s,{alpha:.12}),closeColorPressedWarning:p(s,{alpha:.18}),borderError:`1px solid ${p(c,{alpha:.23})}`,textColorError:c,colorError:p(c,{alpha:.1}),colorBorderedError:p(c,{alpha:.08}),closeIconColorError:c,closeIconColorHoverError:c,closeIconColorPressedError:c,closeColorHoverError:p(c,{alpha:.12}),closeColorPressedError:p(c,{alpha:.18})}}},M={color:Object,type:{type:String,default:`default`},round:Boolean,size:String,closable:Boolean,disabled:{type:Boolean,default:void 0}},N=k(`tag`,`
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
`,[T(`strong`,`
 font-weight: var(--n-font-weight-strong);
 `),m(`border`,`
 pointer-events: none;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 border-radius: inherit;
 border: var(--n-border);
 transition: border-color .3s var(--n-bezier);
 `),m(`icon`,`
 display: flex;
 margin: 0 4px 0 0;
 color: var(--n-text-color);
 transition: color .3s var(--n-bezier);
 font-size: var(--n-avatar-size-override);
 `),m(`avatar`,`
 display: flex;
 margin: 0 6px 0 0;
 `),m(`close`,`
 margin: var(--n-close-margin);
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 `),T(`round`,`
 padding: 0 calc(var(--n-height) / 3);
 border-radius: calc(var(--n-height) / 2);
 `,[m(`icon`,`
 margin: 0 4px 0 calc((var(--n-height) - 8px) / -2);
 `),m(`avatar`,`
 margin: 0 6px 0 calc((var(--n-height) - 8px) / -2);
 `),T(`closable`,`
 padding: 0 calc(var(--n-height) / 4) 0 calc(var(--n-height) / 3);
 `)]),T(`icon, avatar`,[T(`round`,`
 padding: 0 calc(var(--n-height) / 3) 0 calc(var(--n-height) / 2);
 `)]),T(`disabled`,`
 cursor: not-allowed !important;
 opacity: var(--n-opacity-disabled);
 `),T(`checkable`,`
 cursor: pointer;
 box-shadow: none;
 color: var(--n-text-color-checkable);
 background-color: var(--n-color-checkable);
 `,[x(`disabled`,[b(`&:hover`,`background-color: var(--n-color-hover-checkable);`,[x(`checked`,`color: var(--n-text-color-hover-checkable);`)]),b(`&:active`,`background-color: var(--n-color-pressed-checkable);`,[x(`checked`,`color: var(--n-text-color-pressed-checkable);`)])]),T(`checked`,`
 color: var(--n-text-color-checked);
 background-color: var(--n-color-checked);
 `,[x(`disabled`,[b(`&:hover`,`background-color: var(--n-color-checked-hover);`),b(`&:active`,`background-color: var(--n-color-checked-pressed);`)])])])]),P=[`onClick`,`onMouseenter`,`onMouseleave`],F={...D.props,...M,bordered:{type:Boolean,default:void 0},checked:Boolean,checkable:Boolean,strong:Boolean,triggerClickOnClose:Boolean,onClose:[Array,Function],onMouseenter:Function,onMouseleave:Function,"onUpdate:checked":Function,onUpdateChecked:Function,internalCloseFocusable:{type:Boolean,default:!0},internalCloseIsButtonTag:{type:Boolean,default:!0},onCheckedChange:Function},I=i(`n-tag`),L=n({name:`Tag`,props:F,slots:Object,setup(e){let n=y(null),{mergedBorderedRef:r,mergedClsPrefixRef:i,inlineThemeDisabled:o,mergedRtlRef:l,mergedComponentPropsRef:u}=s(e),d=a(()=>e.size||u?.value?.Tag?.size||`medium`),f=D(`Tag`,`-tag`,N,j,e,i);c(I,{roundRef:O(e,`round`)});let p={setTextContent(e){let{value:t}=n;t&&(t.textContent=e)}},m=t(`Tag`,l,i),h=a(()=>{let{type:t,color:{color:n,textColor:i}={}}=e,a=d.value,{common:{cubicBezierEaseInOut:o},self:{padding:s,closeMargin:c,borderRadius:l,opacityDisabled:u,textColorCheckable:p,textColorHoverCheckable:m,textColorPressedCheckable:h,textColorChecked:_,colorCheckable:v,colorHoverCheckable:y,colorPressedCheckable:b,colorChecked:x,colorCheckedHover:S,colorCheckedPressed:C,closeBorderRadius:T,fontWeightStrong:E,[g(`colorBordered`,t)]:D,[g(`closeSize`,a)]:O,[g(`closeIconSize`,a)]:k,[g(`fontSize`,a)]:A,[g(`height`,a)]:j,[g(`color`,t)]:M,[g(`textColor`,t)]:N,[g(`border`,t)]:P,[g(`closeIconColor`,t)]:F,[g(`closeIconColorHover`,t)]:I,[g(`closeIconColorPressed`,t)]:L,[g(`closeColorHover`,t)]:R,[g(`closeColorPressed`,t)]:z}}=f.value,B=w(c);return{"--n-font-weight-strong":E,"--n-avatar-size-override":`calc(${j} - 8px)`,"--n-bezier":o,"--n-border-radius":l,"--n-border":P,"--n-close-icon-size":k,"--n-close-color-pressed":z,"--n-close-color-hover":R,"--n-close-border-radius":T,"--n-close-icon-color":F,"--n-close-icon-color-hover":I,"--n-close-icon-color-pressed":L,"--n-close-icon-color-disabled":F,"--n-close-margin-top":B.top,"--n-close-margin-right":B.right,"--n-close-margin-bottom":B.bottom,"--n-close-margin-left":B.left,"--n-close-size":O,"--n-color":n||(r.value?D:M),"--n-color-checkable":v,"--n-color-checked":x,"--n-color-checked-hover":S,"--n-color-checked-pressed":C,"--n-color-hover-checkable":y,"--n-color-pressed-checkable":b,"--n-font-size":A,"--n-height":j,"--n-opacity-disabled":u,"--n-padding":s,"--n-text-color":i||N,"--n-text-color-checkable":p,"--n-text-color-checked":_,"--n-text-color-hover-checkable":m,"--n-text-color-pressed-checkable":h}}),v=o?S(`tag`,a(()=>{let t=``,{type:n,color:{color:i,textColor:a}={}}=e;return t+=n[0],t+=d.value[0],i&&(t+=`a${_(i)}`),a&&(t+=`b${_(a)}`),r.value&&(t+=`c`),t}),h,e):void 0;return{...p,rtlEnabled:m,mergedClsPrefix:i,contentRef:n,mergedBordered:r,handleClick:function(){if(!e.disabled&&e.checkable){let{checked:t,onCheckedChange:n,onUpdateChecked:r,"onUpdate:checked":i}=e;r&&r(!t),i&&i(!t),n&&n(!t)}},handleCloseClick:function(t){if(e.triggerClickOnClose||t.stopPropagation(),!e.disabled){let{onClose:n}=e;n&&A(n,t)}},cssVars:o?void 0:h,themeClass:v?.themeClass,onRender:v?.onRender}},render(){let{mergedClsPrefix:t,rtlEnabled:n,closable:i,color:{borderColor:a}={},round:s,onRender:c,$slots:d}=this;c?.();let p=o(d.avatar,e=>e&&(l(),r(`div`,{class:u(`${t}-tag__avatar`)},[f(()=>e)],2))),m=o(d.icon,e=>e&&(l(),r(`div`,{class:u(`${t}-tag__icon`)},[f(()=>e)],2)));return l(),r(`div`,{class:u([`${t}-tag`,this.themeClass,{[`${t}-tag--rtl`]:n,[`${t}-tag--strong`]:this.strong,[`${t}-tag--disabled`]:this.disabled,[`${t}-tag--checkable`]:this.checkable,[`${t}-tag--checked`]:this.checkable&&this.checked,[`${t}-tag--round`]:s,[`${t}-tag--avatar`]:p,[`${t}-tag--icon`]:m,[`${t}-tag--closable`]:i}]),style:C(this.cssVars),onClick:this.handleClick,onMouseenter:this.onMouseenter,onMouseleave:this.onMouseleave},[f(()=>m||p),v(`span`,{class:u(`${t}-tag__content`),ref:`contentRef`},[f(()=>this.$slots.default?.())],2),!this.checkable&&i?(l(),e(E,{key:0,clsPrefix:t,class:u(`${t}-tag__close`),disabled:this.disabled,onClick:this.handleCloseClick,focusable:this.internalCloseFocusable,round:s,isButtonTag:this.internalCloseIsButtonTag,absolute:!0},null,8,[`clsPrefix`,`class`,`disabled`,`onClick`,`focusable`,`round`,`isButtonTag`])):f(()=>null),!this.checkable&&this.mergedBordered?(l(),r(`div`,{key:2,class:u(`${t}-tag__border`),style:C({borderColor:a})},null,6)):f(()=>null)],46,P)}});export{I as n,L as t};