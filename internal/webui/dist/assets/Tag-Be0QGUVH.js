import{Cn as e,Dr as t,En as n,Fr as r,Jr as i,Nt as a,Or as o,Rt as s,Yr as c,cr as l,dn as u,dr as d,en as f,fr as p,gt as m,hn as h,ht as g,jr as _,kr as v,kt as y,li as b,on as x,pi as S,pr as C,pt as w,rn as T,sr as E,tn as D,ui as O,ur as k,vn as A}from"./index-B-WChpzn.js";var j={name:`Tag`,common:T,self:function(e){let{textColor2:t,primaryColorHover:n,primaryColorPressed:r,primaryColor:i,infoColor:a,successColor:o,warningColor:s,errorColor:c,baseColor:l,borderColor:u,opacityDisabled:d,tagColor:f,closeIconColor:p,closeIconColorHover:h,closeIconColorPressed:g,borderRadiusSmall:_,fontSizeMini:v,fontSizeTiny:y,fontSizeSmall:b,fontSizeMedium:S,heightMini:C,heightTiny:w,heightSmall:T,heightMedium:E,closeColorHover:D,closeColorPressed:O,buttonColor2Hover:k,buttonColor2Pressed:A,fontWeightStrong:j}=e;return{...m,closeBorderRadius:_,heightTiny:C,heightSmall:w,heightMedium:T,heightLarge:E,borderRadius:_,opacityDisabled:d,fontSizeTiny:v,fontSizeSmall:y,fontSizeMedium:b,fontSizeLarge:S,fontWeightStrong:j,textColorCheckable:t,textColorHoverCheckable:t,textColorPressedCheckable:t,textColorChecked:l,colorCheckable:`#0000`,colorHoverCheckable:k,colorPressedCheckable:A,colorChecked:i,colorCheckedHover:n,colorCheckedPressed:r,border:`1px solid ${u}`,textColor:t,color:f,colorBordered:`rgb(250, 250, 252)`,closeIconColor:p,closeIconColorHover:h,closeIconColorPressed:g,closeColorHover:D,closeColorPressed:O,borderPrimary:`1px solid ${x(i,{alpha:.3})}`,textColorPrimary:i,colorPrimary:x(i,{alpha:.12}),colorBorderedPrimary:x(i,{alpha:.1}),closeIconColorPrimary:i,closeIconColorHoverPrimary:i,closeIconColorPressedPrimary:i,closeColorHoverPrimary:x(i,{alpha:.12}),closeColorPressedPrimary:x(i,{alpha:.18}),borderInfo:`1px solid ${x(a,{alpha:.3})}`,textColorInfo:a,colorInfo:x(a,{alpha:.12}),colorBorderedInfo:x(a,{alpha:.1}),closeIconColorInfo:a,closeIconColorHoverInfo:a,closeIconColorPressedInfo:a,closeColorHoverInfo:x(a,{alpha:.12}),closeColorPressedInfo:x(a,{alpha:.18}),borderSuccess:`1px solid ${x(o,{alpha:.3})}`,textColorSuccess:o,colorSuccess:x(o,{alpha:.12}),colorBorderedSuccess:x(o,{alpha:.1}),closeIconColorSuccess:o,closeIconColorHoverSuccess:o,closeIconColorPressedSuccess:o,closeColorHoverSuccess:x(o,{alpha:.12}),closeColorPressedSuccess:x(o,{alpha:.18}),borderWarning:`1px solid ${x(s,{alpha:.35})}`,textColorWarning:s,colorWarning:x(s,{alpha:.15}),colorBorderedWarning:x(s,{alpha:.12}),closeIconColorWarning:s,closeIconColorHoverWarning:s,closeIconColorPressedWarning:s,closeColorHoverWarning:x(s,{alpha:.12}),closeColorPressedWarning:x(s,{alpha:.18}),borderError:`1px solid ${x(c,{alpha:.23})}`,textColorError:c,colorError:x(c,{alpha:.1}),colorBorderedError:x(c,{alpha:.08}),closeIconColorError:c,closeIconColorHoverError:c,closeIconColorPressedError:c,closeColorHoverError:x(c,{alpha:.12}),closeColorPressedError:x(c,{alpha:.18})}}},M={color:Object,type:{type:String,default:`default`},round:Boolean,size:String,closable:Boolean,disabled:{type:Boolean,default:void 0}},N=l(`tag`,`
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
`,[d(`strong`,`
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
 `),d(`round`,`
 padding: 0 calc(var(--n-height) / 3);
 border-radius: calc(var(--n-height) / 2);
 `,[k(`icon`,`
 margin: 0 4px 0 calc((var(--n-height) - 8px) / -2);
 `),k(`avatar`,`
 margin: 0 6px 0 calc((var(--n-height) - 8px) / -2);
 `),d(`closable`,`
 padding: 0 calc(var(--n-height) / 4) 0 calc(var(--n-height) / 3);
 `)]),d(`icon, avatar`,[d(`round`,`
 padding: 0 calc(var(--n-height) / 3) 0 calc(var(--n-height) / 2);
 `)]),d(`disabled`,`
 cursor: not-allowed !important;
 opacity: var(--n-opacity-disabled);
 `),d(`checkable`,`
 cursor: pointer;
 box-shadow: none;
 color: var(--n-text-color-checkable);
 background-color: var(--n-color-checkable);
 `,[p(`disabled`,[E(`&:hover`,`background-color: var(--n-color-hover-checkable);`,[p(`checked`,`color: var(--n-text-color-hover-checkable);`)]),E(`&:active`,`background-color: var(--n-color-pressed-checkable);`,[p(`checked`,`color: var(--n-text-color-pressed-checkable);`)])]),d(`checked`,`
 color: var(--n-text-color-checked);
 background-color: var(--n-color-checked);
 `,[p(`disabled`,[E(`&:hover`,`background-color: var(--n-color-checked-hover);`),E(`&:active`,`background-color: var(--n-color-checked-pressed);`)])])])]),P=[`onClick`,`onMouseenter`,`onMouseleave`],F={...f.props,...M,bordered:{type:Boolean,default:void 0},checked:Boolean,checkable:Boolean,strong:Boolean,triggerClickOnClose:Boolean,onClose:[Array,Function],onMouseenter:Function,onMouseleave:Function,"onUpdate:checked":Function,onUpdateChecked:Function,internalCloseFocusable:{type:Boolean,default:!0},internalCloseIsButtonTag:{type:Boolean,default:!0},onCheckedChange:Function},I=n(`n-tag`),L=r({name:`Tag`,props:F,slots:Object,setup(n){let r=b(null),{mergedBorderedRef:i,mergedClsPrefixRef:a,inlineThemeDisabled:o,mergedRtlRef:l,mergedComponentPropsRef:d}=e(n),p=t(()=>n.size||d?.value?.Tag?.size||`medium`),m=f(`Tag`,`-tag`,N,j,n,a);c(I,{roundRef:O(n,`round`)});let h={setTextContent(e){let{value:t}=r;t&&(t.textContent=e)}},_=y(`Tag`,l,a),v=t(()=>{let{type:e,color:{color:t,textColor:r}={}}=n,a=p.value,{common:{cubicBezierEaseInOut:o},self:{padding:s,closeMargin:c,borderRadius:l,opacityDisabled:d,textColorCheckable:f,textColorHoverCheckable:h,textColorPressedCheckable:g,textColorChecked:_,colorCheckable:v,colorHoverCheckable:y,colorPressedCheckable:b,colorChecked:x,colorCheckedHover:S,colorCheckedPressed:w,closeBorderRadius:T,fontWeightStrong:E,[C(`colorBordered`,e)]:D,[C(`closeSize`,a)]:O,[C(`closeIconSize`,a)]:k,[C(`fontSize`,a)]:A,[C(`height`,a)]:j,[C(`color`,e)]:M,[C(`textColor`,e)]:N,[C(`border`,e)]:P,[C(`closeIconColor`,e)]:F,[C(`closeIconColorHover`,e)]:I,[C(`closeIconColorPressed`,e)]:L,[C(`closeColorHover`,e)]:R,[C(`closeColorPressed`,e)]:z}}=m.value,B=u(c);return{"--n-font-weight-strong":E,"--n-avatar-size-override":`calc(${j} - 8px)`,"--n-bezier":o,"--n-border-radius":l,"--n-border":P,"--n-close-icon-size":k,"--n-close-color-pressed":z,"--n-close-color-hover":R,"--n-close-border-radius":T,"--n-close-icon-color":F,"--n-close-icon-color-hover":I,"--n-close-icon-color-pressed":L,"--n-close-icon-color-disabled":F,"--n-close-margin-top":B.top,"--n-close-margin-right":B.right,"--n-close-margin-bottom":B.bottom,"--n-close-margin-left":B.left,"--n-close-size":O,"--n-color":t||(i.value?D:M),"--n-color-checkable":v,"--n-color-checked":x,"--n-color-checked-hover":S,"--n-color-checked-pressed":w,"--n-color-hover-checkable":y,"--n-color-pressed-checkable":b,"--n-font-size":A,"--n-height":j,"--n-opacity-disabled":d,"--n-padding":s,"--n-text-color":r||N,"--n-text-color-checkable":f,"--n-text-color-checked":_,"--n-text-color-hover-checkable":h,"--n-text-color-pressed-checkable":g}}),x=o?D(`tag`,t(()=>{let e=``,{type:t,color:{color:r,textColor:a}={}}=n;return e+=t[0],e+=p.value[0],r&&(e+=`a${g(r)}`),a&&(e+=`b${g(a)}`),i.value&&(e+=`c`),e}),v,n):void 0;return{...h,rtlEnabled:_,mergedClsPrefix:a,contentRef:r,mergedBordered:i,handleClick:function(){if(!n.disabled&&n.checkable){let{checked:e,onCheckedChange:t,onUpdateChecked:r,"onUpdate:checked":i}=n;r&&r(!e),i&&i(!e),t&&t(!e)}},handleCloseClick:function(e){if(n.triggerClickOnClose||e.stopPropagation(),!n.disabled){let{onClose:t}=n;t&&s(t,e)}},cssVars:o?void 0:v,themeClass:x?.themeClass,onRender:x?.onRender}},render(){let{mergedClsPrefix:e,rtlEnabled:t,closable:n,color:{borderColor:r}={},round:s,onRender:c,$slots:l}=this;c?.();let u=a(l.avatar,t=>t&&(i(),_(`div`,{class:h(`${e}-tag__avatar`)},[A(()=>t)],2))),d=a(l.icon,t=>t&&(i(),_(`div`,{class:h(`${e}-tag__icon`)},[A(()=>t)],2)));return i(),_(`div`,{class:h([`${e}-tag`,this.themeClass,{[`${e}-tag--rtl`]:t,[`${e}-tag--strong`]:this.strong,[`${e}-tag--disabled`]:this.disabled,[`${e}-tag--checkable`]:this.checkable,[`${e}-tag--checked`]:this.checkable&&this.checked,[`${e}-tag--round`]:s,[`${e}-tag--avatar`]:u,[`${e}-tag--icon`]:d,[`${e}-tag--closable`]:n}]),style:S(this.cssVars),onClick:this.handleClick,onMouseenter:this.onMouseenter,onMouseleave:this.onMouseleave},[A(()=>d||u),o(`span`,{class:h(`${e}-tag__content`),ref:`contentRef`},[A(()=>this.$slots.default?.())],2),!this.checkable&&n?(i(),v(w,{key:0,clsPrefix:e,class:h(`${e}-tag__close`),disabled:this.disabled,onClick:this.handleCloseClick,focusable:this.internalCloseFocusable,round:s,isButtonTag:this.internalCloseIsButtonTag,absolute:!0},null,8,[`clsPrefix`,`class`,`disabled`,`onClick`,`focusable`,`round`,`isButtonTag`])):A(()=>null),!this.checkable&&this.mergedBordered?(i(),_(`div`,{key:2,class:h(`${e}-tag__border`),style:S({borderColor:r})},null,6)):A(()=>null)],46,P)}});export{L as t};