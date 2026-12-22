import{A as e,Ar as t,Gr as n,Gt as r,Ir as i,It as a,J as o,Jt as s,Kt as c,Mr as l,On as u,Or as d,Rr as f,Tn as p,Tr as m,Ut as h,Vr as g,Vt as _,Wr as v,X as y,Xr as b,Yr as x,Yt as S,_n as C,bn as w,ci as T,fr as E,gn as D,hr as O,j as ee,jn as te,kr as k,li as A,lr as j,mr as M,nn as ne,pr as N,qr as re,qt as P,ri as F,si as ie,tn as I,ui as L,ur as R,vn as z,vt as ae,yr as oe,zr as B,zt as V}from"./index-BuXDRYIw.js";import{a as se,d as ce,g as H,i as U,r as W,s as le,t as ue,u as de}from"./create-DeQ-pMZG.js";import{t as et}from"./use-merged-state-DCPzghIO.js";import{t as tt}from"./Icon-CH0kdclA.js";function nt(e={},t){let i=ie({ctrl:!1,command:!1,win:!1,shift:!1,tab:!1}),{keydown:a,keyup:o}=e,s=e=>{switch(e.key){case`Control`:i.ctrl=!0;break;case`Meta`:i.command=!0,i.win=!0;break;case`Shift`:i.shift=!0;break;case`Tab`:i.tab=!0}a!==void 0&&Object.keys(a).forEach(t=>{if(t!==e.key)return;let n=a[t];if(typeof n==`function`)n(e);else{let{stop:t=!1,prevent:r=!1}=n;t&&e.stopPropagation(),r&&e.preventDefault(),n.handler(e)}})},l=e=>{switch(e.key){case`Control`:i.ctrl=!1;break;case`Meta`:i.command=!1,i.win=!1;break;case`Shift`:i.shift=!1;break;case`Tab`:i.tab=!1}o!==void 0&&Object.keys(o).forEach(t=>{if(t!==e.key)return;let n=o[t];if(typeof n==`function`)n(e);else{let{stop:t=!1,prevent:r=!1}=n;t&&e.stopPropagation(),r&&e.preventDefault(),n.handler(e)}})},u=()=>{(t===void 0||t.value)&&(c(`keydown`,document,s),c(`keyup`,document,l)),t!==void 0&&F(t,e=>{e?(c(`keydown`,document,s),c(`keyup`,document,l)):(r(`keydown`,document,s),r(`keyup`,document,l))})};return _()?(v(u),n(()=>{(t===void 0||t.value)&&(r(`keydown`,document,s),r(`keyup`,document,l))})):u(),T(i)}var G=i({name:`ChevronRight`,render(){return(()=>{let e=D(`6ab04425f4fcb756`);return e[0]||=k(`svg`,{viewBox:`0 0 16 16`,fill:`none`,xmlns:`http://www.w3.org/2000/svg`},[k(`path`,{d:`M5.64645 3.14645C5.45118 3.34171 5.45118 3.65829 5.64645 3.85355L9.79289 8L5.64645 12.1464C5.45118 12.3417 5.45118 12.6583 5.64645 12.8536C5.84171 13.0488 6.15829 13.0488 6.35355 12.8536L10.8536 8.35355C11.0488 8.15829 11.0488 7.84171 10.8536 7.64645L6.35355 3.14645C6.15829 2.95118 5.84171 2.95118 5.64645 3.14645Z`,fill:`currentColor`})],-1)})()}});function K(e){return t=>{e.value=t?t.$el:null}}var rt={...U,...I.props},it=i({name:`Tooltip`,props:rt,slots:Object,__popover__:!0,setup(t){let{mergedClsPrefixRef:n}=p(t),r=I(`Tooltip`,`-tooltip`,void 0,e,t,n),i=A(null);return{syncPosition(){i.value.syncPosition()},setShow(e){i.value.setShow(e)},popoverRef:i,mergedTheme:r,popoverThemeOverrides:d(()=>r.value.self)}},render(){let{mergedTheme:e,internalExtraClass:t}=this;return f(W,{...this.$props,theme:e.peers.Popover,themeOverrides:e.peerOverrides.Popover,builtinThemeOverrides:this.popoverThemeOverrides,internalExtraClass:t.concat(`tooltip`),ref:`popoverRef`},this.$slots)}}),q=u(`n-dropdown-menu`),J=u(`n-dropdown`),Y=u(`n-dropdown-option`),X=i({name:`DropdownDivider`,props:{clsPrefix:{type:String,required:!0}},render(){return x(),l(`div`,{class:C(`${this.clsPrefix}-dropdown-divider`)},null,2)}});function Z(e,t){return e.type===`submenu`||e.type===void 0&&e[t]!==void 0}function Q(e){return e.type===`divider`}function at(e,t,n){if(!t)return e;let r=A(e.value),i=null;return F(e,e=>{i!==null&&window.clearTimeout(i),e===!0?n&&!n.value?r.value=!0:i=window.setTimeout(()=>{r.value=!0},t):r.value=!1}),r}var ot=i({name:`DropdownOption`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0},parentKey:{type:[String,Number],default:null},placement:{type:String,default:`right-start`},props:Object,scrollable:Boolean},setup(e){let t=B(J),{hoverKeyRef:n,keyboardKeyRef:r,lastToggledSubmenuKeyRef:i,pendingKeyPathRef:a,activeKeyPathRef:o,animatedRef:s,mergedShowRef:c,renderLabelRef:l,renderIconRef:u,labelFieldRef:f,childrenFieldRef:p,renderOptionRef:m,nodePropsRef:g,menuPropsRef:_}=t,v=B(Y,null),y=B(q),x=B(P),S=d(()=>e.tmNode.rawNode),C=d(()=>{let{value:t}=p;return Z(e.tmNode.rawNode,t)}),w=d(()=>{let{disabled:t}=e.tmNode;return t}),T=at(d(()=>{if(!C.value)return!1;let{key:t,disabled:o}=e.tmNode;if(o)return!1;let{value:s}=n,{value:c}=r,{value:l}=i,{value:u}=a;return s===null?c===null?l!==null&&u.includes(t):u.includes(t)&&u[u.length-1]!==t:u.includes(t)}),300,d(()=>r.value===null&&!s.value)),E=d(()=>!!v?.enteringSubmenuRef.value),D=A(!1);b(Y,{enteringSubmenuRef:D});function O(){let{parentKey:t,tmNode:a}=e;a.disabled||c.value&&(i.value=t,r.value=null,n.value=a.key)}return{labelField:f,renderLabel:l,renderIcon:u,siblingHasIcon:y.showIconRef,siblingHasSubmenu:y.hasSubmenuRef,menuProps:_,popoverBody:x,animated:s,mergedShowSubmenu:d(()=>T.value&&!E.value),rawNode:S,hasSubmenu:C,pending:h(()=>{let{value:t}=a,{key:n}=e.tmNode;return t.includes(n)}),childActive:h(()=>{let{value:t}=o,{key:n}=e.tmNode,r=t.findIndex(e=>n===e);return r!==-1&&r<t.length-1}),active:h(()=>{let{value:t}=o,{key:n}=e.tmNode,r=t.findIndex(e=>n===e);return r!==-1&&r===t.length-1}),mergedDisabled:w,renderOption:m,nodeProps:g,handleClick:function(){let{value:n}=C,{tmNode:r}=e;c.value&&!n&&!r.disabled&&(t.doSelect(r.key,r.rawNode),t.doUpdateShow(!1))},handleMouseMove:function(){let{tmNode:t}=e;t.disabled||c.value&&n.value!==t.key&&O()},handleMouseEnter:O,handleMouseLeave:function(t){if(e.tmNode.disabled||!c.value)return;let{relatedTarget:r}=t;r&&!H({target:r},`dropdownOption`)&&!H({target:r},`scrollbarRail`)&&(n.value=null)},handleSubmenuBeforeEnter:function(){D.value=!0},handleSubmenuAfterEnter:function(){D.value=!1}}},render(){let{animated:e,rawNode:n,mergedShowSubmenu:r,clsPrefix:i,siblingHasIcon:a,siblingHasSubmenu:o,renderLabel:s,renderIcon:c,renderOption:u,nodeProps:d,props:p,scrollable:h}=this,_=null;if(r){let e=this.menuProps?.(n,n.children);_=(x(),t($,g({key:1},e,{clsPrefix:i,scrollable:this.scrollable,tmNodes:this.tmNode.children,parentKey:this.tmNode.key}),null,16,[`clsPrefix`,`scrollable`,`tmNodes`,`parentKey`]))}let v={class:[`${i}-dropdown-option-body`,this.pending&&`${i}-dropdown-option-body--pending`,this.active&&`${i}-dropdown-option-body--active`,this.childActive&&`${i}-dropdown-option-body--child-active`,this.mergedDisabled&&`${i}-dropdown-option-body--disabled`],onMousemove:this.handleMouseMove,onMouseenter:this.handleMouseEnter,onMouseleave:this.handleMouseLeave,onClick:this.handleClick},b=d?.(n),S=(x(),l(`div`,g({class:[`${i}-dropdown-option`,b?.class],"data-dropdown-option":!0},b),[w(()=>f(`div`,g(v,p),[(x(),l(`div`,{class:C([`${i}-dropdown-option-body__prefix`,a&&`${i}-dropdown-option-body__prefix--show-icon`])},[w(()=>[c?c(n):y(n.icon)])],2)),(x(),l(`div`,{"data-dropdown-option":!0,class:C(`${i}-dropdown-option-body__label`)},[s?(x(),l(m,{key:0},[w(()=>s(n))],64)):(x(),l(m,{key:1},[w(()=>y(n[this.labelField]??n.title))],64))],2)),(x(),l(`div`,{"data-dropdown-option":!0,class:C([`${i}-dropdown-option-body__suffix`,o&&`${i}-dropdown-option-body__suffix--has-submenu`])},[this.hasSubmenu?(x(),t(tt,{key:0},{_:1,default:z(()=>(x(),t(G)))})):w(()=>null)],2))])),this.hasSubmenu?(x(),t(ce,{key:0},{default:()=>[(x(),t(de,null,{default:()=>(x(),l(`div`,{class:C(`${i}-dropdown-offset-container`)},[(x(),t(le,{show:this.mergedShowSubmenu,placement:this.placement,to:h&&this.popoverBody||void 0,teleportDisabled:!h},{default:()=>(x(),l(`div`,{class:C(`${i}-dropdown-menu-wrapper`)},[e?(x(),t(oe,{key:0,onBeforeEnter:this.handleSubmenuBeforeEnter,onAfterEnter:this.handleSubmenuAfterEnter,name:`fade-in-scale-up-transition`,appear:!0},{default:()=>_},1032,[`onBeforeEnter`,`onAfterEnter`])):(x(),l(m,{key:1},[w(()=>_)],64))],2))},1032,[`show`,`placement`,`to`,`teleportDisabled`]))],2))},1024))]},1024)):w(()=>null)],16));return u?u({node:S,option:n}):S}}),st=i({name:`DropdownGroupHeader`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0}},setup(){let{showIconRef:e,hasSubmenuRef:t}=B(q),{renderLabelRef:n,labelFieldRef:r,nodePropsRef:i,renderOptionRef:a}=B(J);return{labelField:r,showIcon:e,hasSubmenu:t,renderLabel:n,nodeProps:i,renderOption:a}},render(){let{clsPrefix:e,hasSubmenu:t,showIcon:n,nodeProps:r,renderLabel:i,renderOption:a}=this,{rawNode:o}=this.tmNode,s=(x(),l(`div`,g({class:`${e}-dropdown-option`},r?.(o)),[k(`div`,{class:C(`${e}-dropdown-option-body ${e}-dropdown-option-body--group`)},[k(`div`,{"data-dropdown-option":!0,class:C([`${e}-dropdown-option-body__prefix`,n&&`${e}-dropdown-option-body__prefix--show-icon`])},[w(()=>y(o.icon))],2),k(`div`,{class:C(`${e}-dropdown-option-body__label`),"data-dropdown-option":!0},[i?(x(),l(m,{key:0},[w(()=>i(o))],64)):(x(),l(m,{key:1},[w(()=>y(o.title??o[this.labelField]))],64))],2),k(`div`,{class:C([`${e}-dropdown-option-body__suffix`,t&&`${e}-dropdown-option-body__suffix--has-submenu`]),"data-dropdown-option":!0},null,2)],2)],16));return a?a({node:s,option:o}):s}}),ct=i({name:`NDropdownGroup`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0},parentKey:{type:[String,Number],default:null}},render(){let{tmNode:e,parentKey:n,clsPrefix:r}=this,{children:i}=e;return x(),l(m,null,[(x(),t(st,{clsPrefix:r,tmNode:e,key:e.key},null,8,[`clsPrefix`,`tmNode`])),w(()=>i?.map(e=>{let{rawNode:i}=e;return i.show===!1?null:Q(i)?f(X,{clsPrefix:r,key:e.key}):e.isGroup?(te(`dropdown`,"`group` node is not allowed to be put in `group` node."),null):(x(),t(ot,{clsPrefix:r,tmNode:e,parentKey:n,key:e.key},null,8,[`clsPrefix`,`tmNode`,`parentKey`]))}))],64)}}),lt=i({name:`DropdownRenderOption`,props:{tmNode:{type:Object,required:!0}},render(){let{rawNode:{render:e,props:t}}=this.tmNode;return f(`div`,t,[e?.()])}}),$=i({name:`DropdownMenu`,props:{scrollable:Boolean,showArrow:Boolean,arrowStyle:[String,Object],clsPrefix:{type:String,required:!0},tmNodes:{type:Array,default:()=>[]},parentKey:{type:[String,Number],default:null}},setup(e){let{renderIconRef:t,childrenFieldRef:n}=B(J);b(q,{showIconRef:d(()=>{let n=t.value;return e.tmNodes.some(e=>{if(e.isGroup)return e.children?.some(({rawNode:e})=>n?n(e):e.icon);let{rawNode:t}=e;return n?n(t):t.icon})}),hasSubmenuRef:d(()=>{let{value:t}=n;return e.tmNodes.some(e=>{if(e.isGroup)return e.children?.some(({rawNode:e})=>Z(e,t));let{rawNode:n}=e;return Z(n,t)})})});let r=A(null);return b(s,null),b(S,null),b(P,r),{bodyRef:r}},render(){let{parentKey:e,clsPrefix:n,scrollable:r}=this,i=this.tmNodes.map(i=>{let{rawNode:a}=i;return a.show===!1?null:a.type===`render`?(x(),t(lt,{tmNode:i,key:i.key},null,8,[`tmNode`])):Q(a)?(x(),t(X,{clsPrefix:n,key:i.key},null,8,[`clsPrefix`])):a.type===`group`?(x(),t(ct,{clsPrefix:n,tmNode:i,parentKey:e,key:i.key},null,8,[`clsPrefix`,`tmNode`,`parentKey`])):(x(),t(ot,{clsPrefix:n,tmNode:i,parentKey:e,key:i.key,props:a.props,scrollable:r},null,8,[`clsPrefix`,`tmNode`,`parentKey`,`props`,`scrollable`]))});return x(),l(`div`,{class:C([`${n}-dropdown-menu`,r&&`${n}-dropdown-menu--scrollable`]),ref:`bodyRef`},[r?(x(),t(ae,{key:0,contentClass:`${n}-dropdown-menu__content`},{default:()=>i},1032,[`contentClass`])):(x(),l(m,{key:1},[w(()=>i)],64)),this.showArrow?(x(),l(m,{key:2},[w(()=>se({clsPrefix:n,arrowStyle:this.arrowStyle,arrowClass:void 0,arrowWrapperClass:void 0,arrowWrapperStyle:void 0}))],64)):w(()=>null)],2)}}),ut=R(`dropdown-menu`,`
 transform-origin: var(--v-transform-origin);
 background-color: var(--n-color);
 border-radius: var(--n-border-radius);
 box-shadow: var(--n-box-shadow);
 position: relative;
 transition:
 background-color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier);
`,[o(),R(`dropdown-option`,`
 position: relative;
 `,[j(`a`,`
 text-decoration: none;
 color: inherit;
 outline: none;
 `,[j(`&::before`,`
 content: "";
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `)]),R(`dropdown-option-body`,`
 display: flex;
 cursor: pointer;
 position: relative;
 height: var(--n-option-height);
 line-height: var(--n-option-height);
 font-size: var(--n-font-size);
 color: var(--n-option-text-color);
 transition: color .3s var(--n-bezier);
 `,[j(`&::before`,`
 content: "";
 position: absolute;
 top: 0;
 bottom: 0;
 left: 4px;
 right: 4px;
 transition: background-color .3s var(--n-bezier);
 border-radius: var(--n-border-radius);
 `),M(`disabled`,[N(`pending`,`
 color: var(--n-option-text-color-hover);
 `,[E(`prefix, suffix`,`
 color: var(--n-option-text-color-hover);
 `),j(`&::before`,`background-color: var(--n-option-color-hover);`)]),N(`active`,`
 color: var(--n-option-text-color-active);
 `,[E(`prefix, suffix`,`
 color: var(--n-option-text-color-active);
 `),j(`&::before`,`background-color: var(--n-option-color-active);`)]),N(`child-active`,`
 color: var(--n-option-text-color-child-active);
 `,[E(`prefix, suffix`,`
 color: var(--n-option-text-color-child-active);
 `)])]),N(`disabled`,`
 cursor: not-allowed;
 opacity: var(--n-option-opacity-disabled);
 `),N(`group`,`
 font-size: calc(var(--n-font-size) - 1px);
 color: var(--n-group-header-text-color);
 `,[E(`prefix`,`
 width: calc(var(--n-option-prefix-width) / 2);
 `,[N(`show-icon`,`
 width: calc(var(--n-option-icon-prefix-width) / 2);
 `)])]),E(`prefix`,`
 width: var(--n-option-prefix-width);
 display: flex;
 justify-content: center;
 align-items: center;
 color: var(--n-prefix-color);
 transition: color .3s var(--n-bezier);
 z-index: 1;
 `,[N(`show-icon`,`
 width: var(--n-option-icon-prefix-width);
 `),R(`icon`,`
 font-size: var(--n-option-icon-size);
 `)]),E(`label`,`
 white-space: nowrap;
 flex: 1;
 z-index: 1;
 `),E(`suffix`,`
 box-sizing: border-box;
 flex-grow: 0;
 flex-shrink: 0;
 display: flex;
 justify-content: flex-end;
 align-items: center;
 min-width: var(--n-option-suffix-width);
 padding: 0 8px;
 transition: color .3s var(--n-bezier);
 color: var(--n-suffix-color);
 z-index: 1;
 `,[N(`has-submenu`,`
 width: var(--n-option-icon-suffix-width);
 `),R(`icon`,`
 font-size: var(--n-option-icon-size);
 `)]),R(`dropdown-menu`,`pointer-events: all;`)]),R(`dropdown-offset-container`,`
 pointer-events: none;
 position: absolute;
 left: 0;
 right: 0;
 top: -4px;
 bottom: -4px;
 `)]),R(`dropdown-divider`,`
 transition: background-color .3s var(--n-bezier);
 background-color: var(--n-divider-color);
 height: 1px;
 margin: 4px 0;
 `),R(`dropdown-menu-wrapper`,`
 transform-origin: var(--v-transform-origin);
 width: fit-content;
 `),j(`>`,[R(`scrollbar`,`
 height: inherit;
 max-height: inherit;
 `)]),M(`scrollable`,`
 padding: var(--n-padding);
 `),N(`scrollable`,[E(`content`,`
 padding: var(--n-padding);
 `)])]),dt={animated:{type:Boolean,default:!0},keyboard:{type:Boolean,default:!0},size:String,inverted:Boolean,placement:{type:String,default:`bottom`},onSelect:[Function,Array],options:{type:Array,default:()=>[]},menuProps:Function,showArrow:Boolean,renderLabel:Function,renderIcon:Function,renderOption:Function,nodeProps:Function,labelField:{type:String,default:`label`},keyField:{type:String,default:`key`},childrenField:{type:String,default:`children`},value:[String,Number]},en=Object.keys(U),tn={...U,...dt,...I.props},nn=i({name:`Dropdown`,inheritAttrs:!1,props:tn,setup(e){let t=A(!1),n=et(L(e,`show`),t),r=d(()=>{let{keyField:t,childrenField:n}=e;return ue(e.options,{getKey(e){return e[t]},getDisabled(e){return e.disabled===!0},getIgnored(e){return e.type===`divider`||e.type===`render`},getChildren(e){return e[n]}})}),i=d(()=>r.value.treeNodes),a=A(null),o=A(null),s=A(null),c=d(()=>a.value??o.value??s.value??null),l=d(()=>r.value.getPath(c.value).keyPath),u=d(()=>r.value.getPath(e.value).keyPath);nt({keydown:{ArrowUp:{prevent:!0,handler:function(){w(`up`)}},ArrowRight:{prevent:!0,handler:function(){w(`right`)}},ArrowDown:{prevent:!0,handler:function(){w(`down`)}},ArrowLeft:{prevent:!0,handler:function(){w(`left`)}},Enter:{prevent:!0,handler:function(){let e=C();e?.isLeaf&&n.value&&(y(e.key,e.rawNode),x(!1))}},Escape:function(){x(!1)}}},h(()=>e.keyboard&&n.value));let{mergedClsPrefixRef:f,inlineThemeDisabled:m,mergedComponentPropsRef:g}=p(e),_=d(()=>e.size||g?.value?.Dropdown?.size||`medium`),v=I(`Dropdown`,`-dropdown`,ut,ee,e,f);b(J,{labelFieldRef:L(e,`labelField`),childrenFieldRef:L(e,`childrenField`),renderLabelRef:L(e,`renderLabel`),renderIconRef:L(e,`renderIcon`),hoverKeyRef:a,keyboardKeyRef:o,lastToggledSubmenuKeyRef:s,pendingKeyPathRef:l,activeKeyPathRef:u,animatedRef:L(e,`animated`),mergedShowRef:n,nodePropsRef:L(e,`nodeProps`),renderOptionRef:L(e,`renderOption`),menuPropsRef:L(e,`menuProps`),doSelect:y,doUpdateShow:x}),F(n,t=>{!e.animated&&!t&&S()});function y(t,n){let{onSelect:r}=e;r&&V(r,t,n)}function x(n){let{"onUpdate:show":r,onUpdateShow:i}=e;r&&V(r,n),i&&V(i,n),t.value=n}function S(){a.value=null,o.value=null,s.value=null}function C(){let{value:e}=r,{value:t}=c;return!e||t===null?null:e.getNode(t)??null}function w(e){let{value:t}=c,{value:{getFirstAvailableNode:n}}=r,i=null;if(t===null){let e=n();e!==null&&(i=e.key)}else{let t=C();if(t){let n;switch(e){case`down`:n=t.getNext();break;case`up`:n=t.getPrev();break;case`right`:n=t.getChild();break;case`left`:n=t.getParent()}n&&(i=n.key)}}i!==null&&(a.value=null,o.value=i)}let T=d(()=>{let{inverted:t}=e,n=_.value,{common:{cubicBezierEaseInOut:r},self:i}=v.value,{padding:a,dividerColor:o,borderRadius:s,optionOpacityDisabled:c,[O(`optionIconSuffixWidth`,n)]:l,[O(`optionSuffixWidth`,n)]:u,[O(`optionIconPrefixWidth`,n)]:d,[O(`optionPrefixWidth`,n)]:f,[O(`fontSize`,n)]:p,[O(`optionHeight`,n)]:m,[O(`optionIconSize`,n)]:h}=i,g={"--n-bezier":r,"--n-font-size":p,"--n-padding":a,"--n-border-radius":s,"--n-option-height":m,"--n-option-prefix-width":f,"--n-option-icon-prefix-width":d,"--n-option-suffix-width":u,"--n-option-icon-suffix-width":l,"--n-option-icon-size":h,"--n-divider-color":o,"--n-option-opacity-disabled":c};return t?(g[`--n-color`]=i.colorInverted,g[`--n-option-color-hover`]=i.optionColorHoverInverted,g[`--n-option-color-active`]=i.optionColorActiveInverted,g[`--n-option-text-color`]=i.optionTextColorInverted,g[`--n-option-text-color-hover`]=i.optionTextColorHoverInverted,g[`--n-option-text-color-active`]=i.optionTextColorActiveInverted,g[`--n-option-text-color-child-active`]=i.optionTextColorChildActiveInverted,g[`--n-prefix-color`]=i.prefixColorInverted,g[`--n-suffix-color`]=i.suffixColorInverted,g[`--n-group-header-text-color`]=i.groupHeaderTextColorInverted):(g[`--n-color`]=i.color,g[`--n-option-color-hover`]=i.optionColorHover,g[`--n-option-color-active`]=i.optionColorActive,g[`--n-option-text-color`]=i.optionTextColor,g[`--n-option-text-color-hover`]=i.optionTextColorHover,g[`--n-option-text-color-active`]=i.optionTextColorActive,g[`--n-option-text-color-child-active`]=i.optionTextColorChildActive,g[`--n-prefix-color`]=i.prefixColor,g[`--n-suffix-color`]=i.suffixColor,g[`--n-group-header-text-color`]=i.groupHeaderTextColor),g}),E=m?ne(`dropdown`,d(()=>`${_.value[0]}${e.inverted?`i`:``}`),T,e):void 0;return{mergedClsPrefix:f,mergedTheme:v,mergedSize:_,tmNodes:i,mergedShow:n,handleAfterLeave:()=>{e.animated&&S()},doUpdateShow:x,cssVars:m?void 0:T,themeClass:E?.themeClass,onRender:E?.onRender}},render(){let e=(e,t,n,r,i)=>{let{mergedClsPrefix:a,menuProps:o}=this;this.onRender?.();let s=o?.(void 0,this.tmNodes.map(e=>e.rawNode))||{},c={ref:K(t),class:[e,`${a}-dropdown`,`${a}-dropdown--${this.mergedSize}-size`,this.themeClass],clsPrefix:a,tmNodes:this.tmNodes,style:[...n,this.cssVars],showArrow:this.showArrow,arrowStyle:this.arrowStyle,scrollable:this.scrollable,onMouseenter:r,onMouseleave:i};return f($,g(this.$attrs,c,s))},{mergedTheme:n}=this,r={show:this.mergedShow,theme:n.peers.Popover,themeOverrides:n.peerOverrides.Popover,internalOnAfterLeave:this.handleAfterLeave,internalRenderBody:e,onUpdateShow:this.doUpdateShow,"onUpdate:show":void 0};return x(),t(W,a(this.$props,en,r),{_:1,trigger:z(()=>this.$slots.default?.())},16)}}),rn=`(max-width: 767px)`;function an(){let e=window.matchMedia(rn),t=A(e.matches),r=e=>{t.value=e.matches};return re(()=>e.addEventListener(`change`,r)),n(()=>e.removeEventListener(`change`,r)),T(t)}export{G as a,K as i,nn as n,it as r,an as t};