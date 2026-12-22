import{Ar as e,Cn as t,En as n,Ir as r,Mr as i,Nt as a,Or as o,Rt as s,Xr as c,Yr as l,cr as u,dn as d,dr as f,en as p,fr as m,gt as h,hn as g,ht as _,kr as v,kt as y,li as b,on as x,pi as S,pr as C,pt as w,rn as T,sr as E,tn as D,ui as O,ur as k,vn as A}from"./index-Pj6wKMVH.js";var j={name:`Tag`,common:T,self:function(e){let{textColor2:t,primaryColorHover:n,primaryColorPressed:r,primaryColor:i,infoColor:a,successColor:o,warningColor:s,errorColor:c,baseColor:l,borderColor:u,opacityDisabled:d,tagColor:f,closeIconColor:p,closeIconColorHover:m,closeIconColorPressed:g,borderRadiusSmall:_,fontSizeMini:v,fontSizeTiny:y,fontSizeSmall:b,fontSizeMedium:S,heightMini:C,heightTiny:w,heightSmall:T,heightMedium:E,closeColorHover:D,closeColorPressed:O,buttonColor2Hover:k,buttonColor2Pressed:A,fontWeightStrong:j}=e;return{...h,closeBorderRadius:_,heightTiny:C,heightSmall:w,heightMedium:T,heightLarge:E,borderRadius:_,opacityDisabled:d,fontSizeTiny:v,fontSizeSmall:y,fontSizeMedium:b,fontSizeLarge:S,fontWeightStrong:j,textColorCheckable:t,textColorHoverCheckable:t,textColorPressedCheckable:t,textColorChecked:l,colorCheckable:`#0000`,colorHoverCheckable:k,colorPressedCheckable:A,colorChecked:i,colorCheckedHover:n,colorCheckedPressed:r,border:`1px solid ${u}`,textColor:t,color:f,colorBordered:`rgb(250, 250, 252)`,closeIconColor:p,closeIconColorHover:m,closeIconColorPressed:g,closeColorHover:D,closeColorPressed:O,borderPrimary:`1px solid ${x(i,{alpha:.3})}`,textColorPrimary:i,colorPrimary:x(i,{alpha:.12}),colorBorderedPrimary:x(i,{alpha:.1}),closeIconColorPrimary:i,closeIconColorHoverPrimary:i,closeIconColorPressedPrimary:i,closeColorHoverPrimary:x(i,{alpha:.12}),closeColorPressedPrimary:x(i,{alpha:.18}),borderInfo:`1px solid ${x(a,{alpha:.3})}`,textColorInfo:a,colorInfo:x(a,{alpha:.12}),colorBorderedInfo:x(a,{alpha:.1}),closeIconColorInfo:a,closeIconColorHoverInfo:a,closeIconColorPressedInfo:a,closeColorHoverInfo:x(a,{alpha:.12}),closeColorPressedInfo:x(a,{alpha:.18}),borderSuccess:`1px solid ${x(o,{alpha:.3})}`,textColorSuccess:o,colorSuccess:x(o,{alpha:.12}),colorBorderedSuccess:x(o,{alpha:.1}),closeIconColorSuccess:o,closeIconColorHoverSuccess:o,closeIconColorPressedSuccess:o,closeColorHoverSuccess:x(o,{alpha:.12}),closeColorPressedSuccess:x(o,{alpha:.18}),borderWarning:`1px solid ${x(s,{alpha:.35})}`,textColorWarning:s,colorWarning:x(s,{alpha:.15}),colorBorderedWarning:x(s,{alpha:.12}),closeIconColorWarning:s,closeIconColorHoverWarning:s,closeIconColorPressedWarning:s,closeColorHoverWarning:x(s,{alpha:.12}),closeColorPressedWarning:x(s,{alpha:.18}),borderError:`1px solid ${x(c,{alpha:.23})}`,textColorError:c,colorError:x(c,{alpha:.1}),colorBorderedError:x(c,{alpha:.08}),closeIconColorError:c,closeIconColorHoverError:c,closeIconColorPressedError:c,closeColorHoverError:x(c,{alpha:.12}),closeColorPressedError:x(c,{alpha:.18})}}},M={color:Object,type:{type:String,default:`default`},round:Boolean,size:String,closable:Boolean,disabled:{type:Boolean,default:void 0}},N=u(`tag`,`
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
`,[f(`strong`,`
 font-weight: var(--n-font-weight-strong);
 `),k(`border`,`
 pointer-events: none;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 border-radius: inherit;
 border: var(--n-border);
 transition: border-color .3s var(--n-bezier);
 `),k(`icon`,`
 display: flex;
 margin: 0 4px 0 0;
 color: var(--n-text-color);
 transition: color .3s var(--n-bezier);
 font-size: var(--n-avatar-size-override);
 `),k(`avatar`,`
 display: flex;
 margin: 0 6px 0 0;
 `),k(`close`,`
 margin: var(--n-close-margin);
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 `),f(`round`,`
 padding: 0 calc(var(--n-height) / 3);
 border-radius: calc(var(--n-height) / 2);
 `,[k(`icon`,`
 margin: 0 4px 0 calc((var(--n-height) - 8px) / -2);
 `),k(`avatar`,`
 margin: 0 6px 0 calc((var(--n-height) - 8px) / -2);
 `),f(`closable`,`
 padding: 0 calc(var(--n-height) / 4) 0 calc(var(--n-height) / 3);
 `)]),f(`icon, avatar`,[f(`round`,`
 padding: 0 calc(var(--n-height) / 3) 0 calc(var(--n-height) / 2);
 `)]),f(`disabled`,`
 cursor: not-allowed !important;
 opacity: var(--n-opacity-disabled);
 `),f(`checkable`,`
 cursor: pointer;
 box-shadow: none;
 color: var(--n-text-color-checkable);
 background-color: var(--n-color-checkable);
 `,[m(`disabled`,[E(`&:hover`,`background-color: var(--n-color-hover-checkable);`,[m(`checked`,`color: var(--n-text-color-hover-checkable);`)]),E(`&:active`,`background-color: var(--n-color-pressed-checkable);`,[m(`checked`,`color: var(--n-text-color-pressed-checkable);`)])]),f(`checked`,`
 color: var(--n-text-color-checked);
 background-color: var(--n-color-checked);
 `,[m(`disabled`,[E(`&:hover`,`background-color: var(--n-color-checked-hover);`),E(`&:active`,`background-color: var(--n-color-checked-pressed);`)])])])]),P=[`onClick`,`onMouseenter`,`onMouseleave`],F={...p.props,...M,bordered:{type:Boolean,default:void 0},checked:Boolean,checkable:Boolean,strong:Boolean,triggerClickOnClose:Boolean,onClose:[Array,Function],onMouseenter:Function,onMouseleave:Function,"onUpdate:checked":Function,onUpdateChecked:Function,internalCloseFocusable:{type:Boolean,default:!0},internalCloseIsButtonTag:{type:Boolean,default:!0},onCheckedChange:Function},I=n(`n-tag`),L=r({name:`Tag`,props:F,slots:Object,setup(e){let n=b(null),{mergedBorderedRef:r,mergedClsPrefixRef:i,inlineThemeDisabled:a,mergedRtlRef:l,mergedComponentPropsRef:u}=t(e),f=o(()=>e.size||u?.value?.Tag?.size||`medium`),m=p(`Tag`,`-tag`,N,j,e,i);c(I,{roundRef:O(e,`round`)});let h={setTextContent(e){let{value:t}=n;t&&(t.textContent=e)}},g=y(`Tag`,l,i),v=o(()=>{let{type:t,color:{color:n,textColor:i}={}}=e,a=f.value,{common:{cubicBezierEaseInOut:o},self:{padding:s,closeMargin:c,borderRadius:l,opacityDisabled:u,textColorCheckable:p,textColorHoverCheckable:h,textColorPressedCheckable:g,textColorChecked:_,colorCheckable:v,colorHoverCheckable:y,colorPressedCheckable:b,colorChecked:x,colorCheckedHover:S,colorCheckedPressed:w,closeBorderRadius:T,fontWeightStrong:E,[C(`colorBordered`,t)]:D,[C(`closeSize`,a)]:O,[C(`closeIconSize`,a)]:k,[C(`fontSize`,a)]:A,[C(`height`,a)]:j,[C(`color`,t)]:M,[C(`textColor`,t)]:N,[C(`border`,t)]:P,[C(`closeIconColor`,t)]:F,[C(`closeIconColorHover`,t)]:I,[C(`closeIconColorPressed`,t)]:L,[C(`closeColorHover`,t)]:R,[C(`closeColorPressed`,t)]:z}}=m.value,B=d(c);return{"--n-font-weight-strong":E,"--n-avatar-size-override":`calc(${j} - 8px)`,"--n-bezier":o,"--n-border-radius":l,"--n-border":P,"--n-close-icon-size":k,"--n-close-color-pressed":z,"--n-close-color-hover":R,"--n-close-border-radius":T,"--n-close-icon-color":F,"--n-close-icon-color-hover":I,"--n-close-icon-color-pressed":L,"--n-close-icon-color-disabled":F,"--n-close-margin-top":B.top,"--n-close-margin-right":B.right,"--n-close-margin-bottom":B.bottom,"--n-close-margin-left":B.left,"--n-close-size":O,"--n-color":n||(r.value?D:M),"--n-color-checkable":v,"--n-color-checked":x,"--n-color-checked-hover":S,"--n-color-checked-pressed":w,"--n-color-hover-checkable":y,"--n-color-pressed-checkable":b,"--n-font-size":A,"--n-height":j,"--n-opacity-disabled":u,"--n-padding":s,"--n-text-color":i||N,"--n-text-color-checkable":p,"--n-text-color-checked":_,"--n-text-color-hover-checkable":h,"--n-text-color-pressed-checkable":g}}),x=a?D(`tag`,o(()=>{let t=``,{type:n,color:{color:i,textColor:a}={}}=e;return t+=n[0],t+=f.value[0],i&&(t+=`a${_(i)}`),a&&(t+=`b${_(a)}`),r.value&&(t+=`c`),t}),v,e):void 0;return{...h,rtlEnabled:g,mergedClsPrefix:i,contentRef:n,mergedBordered:r,handleClick:function(){if(!e.disabled&&e.checkable){let{checked:t,onCheckedChange:n,onUpdateChecked:r,"onUpdate:checked":i}=e;r&&r(!t),i&&i(!t),n&&n(!t)}},handleCloseClick:function(t){if(e.triggerClickOnClose||t.stopPropagation(),!e.disabled){let{onClose:n}=e;n&&s(n,t)}},cssVars:a?void 0:v,themeClass:x?.themeClass,onRender:x?.onRender}},render(){let{mergedClsPrefix:t,rtlEnabled:n,closable:r,color:{borderColor:o}={},round:s,onRender:c,$slots:u}=this;c?.();let d=a(u.avatar,e=>e&&(l(),i(`div`,{class:g(`${t}-tag__avatar`)},[A(()=>e)],2))),f=a(u.icon,e=>e&&(l(),i(`div`,{class:g(`${t}-tag__icon`)},[A(()=>e)],2)));return l(),i(`div`,{class:g([`${t}-tag`,this.themeClass,{[`${t}-tag--rtl`]:n,[`${t}-tag--strong`]:this.strong,[`${t}-tag--disabled`]:this.disabled,[`${t}-tag--checkable`]:this.checkable,[`${t}-tag--checked`]:this.checkable&&this.checked,[`${t}-tag--round`]:s,[`${t}-tag--avatar`]:d,[`${t}-tag--icon`]:f,[`${t}-tag--closable`]:r}]),style:S(this.cssVars),onClick:this.handleClick,onMouseenter:this.onMouseenter,onMouseleave:this.onMouseleave},[A(()=>f||d),v(`span`,{class:g(`${t}-tag__content`),ref:`contentRef`},[A(()=>this.$slots.default?.())],2),!this.checkable&&r?(l(),e(w,{key:0,clsPrefix:t,class:g(`${t}-tag__close`),disabled:this.disabled,onClick:this.handleCloseClick,focusable:this.internalCloseFocusable,round:s,isButtonTag:this.internalCloseIsButtonTag,absolute:!0},null,8,[`clsPrefix`,`class`,`disabled`,`onClick`,`focusable`,`round`,`isButtonTag`])):A(()=>null),!this.checkable&&this.mergedBordered?(l(),i(`div`,{key:2,class:g(`${t}-tag__border`),style:S({borderColor:o})},null,6)):A(()=>null)],46,P)}});export{L as t};