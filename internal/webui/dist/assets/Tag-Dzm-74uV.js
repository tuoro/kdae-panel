import{Cn as e,Dr as t,En as n,Fr as r,Jr as i,Nt as a,Or as o,Rt as s,Yr as c,ci as l,cr as u,dn as d,dr as f,en as p,fi as m,fr as h,gt as g,hn as _,ht as v,jr as y,kr as b,kt as x,li as S,on as C,pr as w,pt as T,rn as E,sr as D,tn as O,ur as k,vn as A}from"./index-Bqj4be9o.js";var j={name:`Tag`,common:E,self:function(e){let{textColor2:t,primaryColorHover:n,primaryColorPressed:r,primaryColor:i,infoColor:a,successColor:o,warningColor:s,errorColor:c,baseColor:l,borderColor:u,opacityDisabled:d,tagColor:f,closeIconColor:p,closeIconColorHover:m,closeIconColorPressed:h,borderRadiusSmall:_,fontSizeMini:v,fontSizeTiny:y,fontSizeSmall:b,fontSizeMedium:x,heightMini:S,heightTiny:w,heightSmall:T,heightMedium:E,closeColorHover:D,closeColorPressed:O,buttonColor2Hover:k,buttonColor2Pressed:A,fontWeightStrong:j}=e;return{...g,closeBorderRadius:_,heightTiny:S,heightSmall:w,heightMedium:T,heightLarge:E,borderRadius:_,opacityDisabled:d,fontSizeTiny:v,fontSizeSmall:y,fontSizeMedium:b,fontSizeLarge:x,fontWeightStrong:j,textColorCheckable:t,textColorHoverCheckable:t,textColorPressedCheckable:t,textColorChecked:l,colorCheckable:`#0000`,colorHoverCheckable:k,colorPressedCheckable:A,colorChecked:i,colorCheckedHover:n,colorCheckedPressed:r,border:`1px solid ${u}`,textColor:t,color:f,colorBordered:`rgb(250, 250, 252)`,closeIconColor:p,closeIconColorHover:m,closeIconColorPressed:h,closeColorHover:D,closeColorPressed:O,borderPrimary:`1px solid ${C(i,{alpha:.3})}`,textColorPrimary:i,colorPrimary:C(i,{alpha:.12}),colorBorderedPrimary:C(i,{alpha:.1}),closeIconColorPrimary:i,closeIconColorHoverPrimary:i,closeIconColorPressedPrimary:i,closeColorHoverPrimary:C(i,{alpha:.12}),closeColorPressedPrimary:C(i,{alpha:.18}),borderInfo:`1px solid ${C(a,{alpha:.3})}`,textColorInfo:a,colorInfo:C(a,{alpha:.12}),colorBorderedInfo:C(a,{alpha:.1}),closeIconColorInfo:a,closeIconColorHoverInfo:a,closeIconColorPressedInfo:a,closeColorHoverInfo:C(a,{alpha:.12}),closeColorPressedInfo:C(a,{alpha:.18}),borderSuccess:`1px solid ${C(o,{alpha:.3})}`,textColorSuccess:o,colorSuccess:C(o,{alpha:.12}),colorBorderedSuccess:C(o,{alpha:.1}),closeIconColorSuccess:o,closeIconColorHoverSuccess:o,closeIconColorPressedSuccess:o,closeColorHoverSuccess:C(o,{alpha:.12}),closeColorPressedSuccess:C(o,{alpha:.18}),borderWarning:`1px solid ${C(s,{alpha:.35})}`,textColorWarning:s,colorWarning:C(s,{alpha:.15}),colorBorderedWarning:C(s,{alpha:.12}),closeIconColorWarning:s,closeIconColorHoverWarning:s,closeIconColorPressedWarning:s,closeColorHoverWarning:C(s,{alpha:.12}),closeColorPressedWarning:C(s,{alpha:.18}),borderError:`1px solid ${C(c,{alpha:.23})}`,textColorError:c,colorError:C(c,{alpha:.1}),colorBorderedError:C(c,{alpha:.08}),closeIconColorError:c,closeIconColorHoverError:c,closeIconColorPressedError:c,closeColorHoverError:C(c,{alpha:.12}),closeColorPressedError:C(c,{alpha:.18})}}},M={color:Object,type:{type:String,default:`default`},round:Boolean,size:String,closable:Boolean,disabled:{type:Boolean,default:void 0}},N=u(`tag`,`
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
 `,[h(`disabled`,[D(`&:hover`,`background-color: var(--n-color-hover-checkable);`,[h(`checked`,`color: var(--n-text-color-hover-checkable);`)]),D(`&:active`,`background-color: var(--n-color-pressed-checkable);`,[h(`checked`,`color: var(--n-text-color-pressed-checkable);`)])]),f(`checked`,`
 color: var(--n-text-color-checked);
 background-color: var(--n-color-checked);
 `,[h(`disabled`,[D(`&:hover`,`background-color: var(--n-color-checked-hover);`),D(`&:active`,`background-color: var(--n-color-checked-pressed);`)])])])]),P=[`onClick`,`onMouseenter`,`onMouseleave`],F={...p.props,...M,bordered:{type:Boolean,default:void 0},checked:Boolean,checkable:Boolean,strong:Boolean,triggerClickOnClose:Boolean,onClose:[Array,Function],onMouseenter:Function,onMouseleave:Function,"onUpdate:checked":Function,onUpdateChecked:Function,internalCloseFocusable:{type:Boolean,default:!0},internalCloseIsButtonTag:{type:Boolean,default:!0},onCheckedChange:Function},I=n(`n-tag`),L=r({name:`Tag`,props:F,slots:Object,setup(n){let r=l(null),{mergedBorderedRef:i,mergedClsPrefixRef:a,inlineThemeDisabled:o,mergedRtlRef:u,mergedComponentPropsRef:f}=e(n),m=t(()=>n.size||f?.value?.Tag?.size||`medium`),h=p(`Tag`,`-tag`,N,j,n,a);c(I,{roundRef:S(n,`round`)});let g={setTextContent(e){let{value:t}=r;t&&(t.textContent=e)}},_=x(`Tag`,u,a),y=t(()=>{let{type:e,color:{color:t,textColor:r}={}}=n,a=m.value,{common:{cubicBezierEaseInOut:o},self:{padding:s,closeMargin:c,borderRadius:l,opacityDisabled:u,textColorCheckable:f,textColorHoverCheckable:p,textColorPressedCheckable:g,textColorChecked:_,colorCheckable:v,colorHoverCheckable:y,colorPressedCheckable:b,colorChecked:x,colorCheckedHover:S,colorCheckedPressed:C,closeBorderRadius:T,fontWeightStrong:E,[w(`colorBordered`,e)]:D,[w(`closeSize`,a)]:O,[w(`closeIconSize`,a)]:k,[w(`fontSize`,a)]:A,[w(`height`,a)]:j,[w(`color`,e)]:M,[w(`textColor`,e)]:N,[w(`border`,e)]:P,[w(`closeIconColor`,e)]:F,[w(`closeIconColorHover`,e)]:I,[w(`closeIconColorPressed`,e)]:L,[w(`closeColorHover`,e)]:R,[w(`closeColorPressed`,e)]:z}}=h.value,B=d(c);return{"--n-font-weight-strong":E,"--n-avatar-size-override":`calc(${j} - 8px)`,"--n-bezier":o,"--n-border-radius":l,"--n-border":P,"--n-close-icon-size":k,"--n-close-color-pressed":z,"--n-close-color-hover":R,"--n-close-border-radius":T,"--n-close-icon-color":F,"--n-close-icon-color-hover":I,"--n-close-icon-color-pressed":L,"--n-close-icon-color-disabled":F,"--n-close-margin-top":B.top,"--n-close-margin-right":B.right,"--n-close-margin-bottom":B.bottom,"--n-close-margin-left":B.left,"--n-close-size":O,"--n-color":t||(i.value?D:M),"--n-color-checkable":v,"--n-color-checked":x,"--n-color-checked-hover":S,"--n-color-checked-pressed":C,"--n-color-hover-checkable":y,"--n-color-pressed-checkable":b,"--n-font-size":A,"--n-height":j,"--n-opacity-disabled":u,"--n-padding":s,"--n-text-color":r||N,"--n-text-color-checkable":f,"--n-text-color-checked":_,"--n-text-color-hover-checkable":p,"--n-text-color-pressed-checkable":g}}),b=o?O(`tag`,t(()=>{let e=``,{type:t,color:{color:r,textColor:a}={}}=n;return e+=t[0],e+=m.value[0],r&&(e+=`a${v(r)}`),a&&(e+=`b${v(a)}`),i.value&&(e+=`c`),e}),y,n):void 0;return{...g,rtlEnabled:_,mergedClsPrefix:a,contentRef:r,mergedBordered:i,handleClick:function(){if(!n.disabled&&n.checkable){let{checked:e,onCheckedChange:t,onUpdateChecked:r,"onUpdate:checked":i}=n;r&&r(!e),i&&i(!e),t&&t(!e)}},handleCloseClick:function(e){if(n.triggerClickOnClose||e.stopPropagation(),!n.disabled){let{onClose:t}=n;t&&s(t,e)}},cssVars:o?void 0:y,themeClass:b?.themeClass,onRender:b?.onRender}},render(){let{mergedClsPrefix:e,rtlEnabled:t,closable:n,color:{borderColor:r}={},round:s,onRender:c,$slots:l}=this;c?.();let u=a(l.avatar,t=>t&&(i(),y(`div`,{class:_(`${e}-tag__avatar`)},[A(()=>t)],2))),d=a(l.icon,t=>t&&(i(),y(`div`,{class:_(`${e}-tag__icon`)},[A(()=>t)],2)));return i(),y(`div`,{class:_([`${e}-tag`,this.themeClass,{[`${e}-tag--rtl`]:t,[`${e}-tag--strong`]:this.strong,[`${e}-tag--disabled`]:this.disabled,[`${e}-tag--checkable`]:this.checkable,[`${e}-tag--checked`]:this.checkable&&this.checked,[`${e}-tag--round`]:s,[`${e}-tag--avatar`]:u,[`${e}-tag--icon`]:d,[`${e}-tag--closable`]:n}]),style:m(this.cssVars),onClick:this.handleClick,onMouseenter:this.onMouseenter,onMouseleave:this.onMouseleave},[A(()=>d||u),o(`span`,{class:_(`${e}-tag__content`),ref:`contentRef`},[A(()=>this.$slots.default?.())],2),!this.checkable&&n?(i(),b(T,{key:0,clsPrefix:e,class:_(`${e}-tag__close`),disabled:this.disabled,onClick:this.handleCloseClick,focusable:this.internalCloseFocusable,round:s,isButtonTag:this.internalCloseIsButtonTag,absolute:!0},null,8,[`clsPrefix`,`class`,`disabled`,`onClick`,`focusable`,`round`,`isButtonTag`])):A(()=>null),!this.checkable&&this.mergedBordered?(i(),y(`div`,{key:2,class:_(`${e}-tag__border`),style:m({borderColor:r})},null,6)):A(()=>null)],46,P)}});export{L as t};