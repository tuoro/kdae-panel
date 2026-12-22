import{An as e,Ar as t,Br as n,Dn as r,Er as i,Gr as a,Gt as o,Hr as s,It as c,Jt as l,Kr as u,Kt as d,Lr as f,Nr as p,P as m,Ut as h,Vt as g,X as _,Xr as v,Yt as y,Z as b,Zr as x,_n as S,cr as C,di as w,dr as T,fi as E,fr as D,gn as O,hn as k,ii as A,jr as j,kr as M,li as ee,lr as N,mr as P,nn as te,pr as F,qt as I,tn as L,ui as ne,vr as re,wn as ie,yn as R,yt as ae,zr as z,zt as B}from"./index-Dlxb3G16.js";import{a as oe,h as V,i as H,l as se,o as ce,r as le,t as ue,u as de}from"./create-BAwq_J_E.js";import{t as et}from"./Icon-BG9bIZvo.js";import{r as tt}from"./Space-C0F-9s9P.js";function nt(e={},t){let n=ee({ctrl:!1,command:!1,win:!1,shift:!1,tab:!1}),{keydown:r,keyup:i}=e,s=e=>{switch(e.key){case`Control`:n.ctrl=!0;break;case`Meta`:n.command=!0,n.win=!0;break;case`Shift`:n.shift=!0;break;case`Tab`:n.tab=!0}r!==void 0&&Object.keys(r).forEach(t=>{if(t!==e.key)return;let n=r[t];if(typeof n==`function`)n(e);else{let{stop:t=!1,prevent:r=!1}=n;t&&e.stopPropagation(),r&&e.preventDefault(),n.handler(e)}})},c=e=>{switch(e.key){case`Control`:n.ctrl=!1;break;case`Meta`:n.command=!1,n.win=!1;break;case`Shift`:n.shift=!1;break;case`Tab`:n.tab=!1}i!==void 0&&Object.keys(i).forEach(t=>{if(t!==e.key)return;let n=i[t];if(typeof n==`function`)n(e);else{let{stop:t=!1,prevent:r=!1}=n;t&&e.stopPropagation(),r&&e.preventDefault(),n.handler(e)}})},l=()=>{(t===void 0||t.value)&&(d(`keydown`,document,s),d(`keyup`,document,c)),t!==void 0&&A(t,e=>{e?(d(`keydown`,document,s),d(`keyup`,document,c)):(o(`keydown`,document,s),o(`keyup`,document,c))})};return g()?(a(l),u(()=>{(t===void 0||t.value)&&(o(`keydown`,document,s),o(`keyup`,document,c))})):l(),ne(n)}var U=f({name:`ChevronRight`,render(){return(()=>{let e=k(`6ab04425f4fcb756`);return e[0]||=t(`svg`,{viewBox:`0 0 16 16`,fill:`none`,xmlns:`http://www.w3.org/2000/svg`},[t(`path`,{d:`M5.64645 3.14645C5.45118 3.34171 5.45118 3.65829 5.64645 3.85355L9.79289 8L5.64645 12.1464C5.45118 12.3417 5.45118 12.6583 5.64645 12.8536C5.84171 13.0488 6.15829 13.0488 6.35355 12.8536L10.8536 8.35355C11.0488 8.15829 11.0488 7.84171 10.8536 7.64645L6.35355 3.14645C6.15829 2.95118 5.84171 2.95118 5.64645 3.14645Z`,fill:`currentColor`})],-1)})()}});function W(e){return t=>{e.value=t?t.$el:null}}var G=r(`n-dropdown-menu`),K=r(`n-dropdown`),q=r(`n-dropdown-option`),J=f({name:`DropdownDivider`,props:{clsPrefix:{type:String,required:!0}},render(){return v(),p(`div`,{class:O(`${this.clsPrefix}-dropdown-divider`)},null,2)}});function Y(e,t){return e.type===`submenu`||e.type===void 0&&e[t]!==void 0}function X(e){return e.type===`divider`}function rt(e,t,n){if(!t)return e;let r=w(e.value),i=null;return A(e,e=>{i!==null&&window.clearTimeout(i),e===!0?n&&!n.value?r.value=!0:i=window.setTimeout(()=>{r.value=!0},t):r.value=!1}),r}var Z=f({name:`DropdownOption`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0},parentKey:{type:[String,Number],default:null},placement:{type:String,default:`right-start`},props:Object,scrollable:Boolean},setup(e){let t=n(K),{hoverKeyRef:r,keyboardKeyRef:i,lastToggledSubmenuKeyRef:a,pendingKeyPathRef:o,activeKeyPathRef:s,animatedRef:c,mergedShowRef:l,renderLabelRef:u,renderIconRef:d,labelFieldRef:f,childrenFieldRef:p,renderOptionRef:m,nodePropsRef:g,menuPropsRef:_}=t,v=n(q,null),y=n(G),b=n(I),S=M(()=>e.tmNode.rawNode),C=M(()=>{let{value:t}=p;return Y(e.tmNode.rawNode,t)}),T=M(()=>{let{disabled:t}=e.tmNode;return t}),E=rt(M(()=>{if(!C.value)return!1;let{key:t,disabled:n}=e.tmNode;if(n)return!1;let{value:s}=r,{value:c}=i,{value:l}=a,{value:u}=o;return s===null?c===null?l!==null&&u.includes(t):u.includes(t)&&u[u.length-1]!==t:u.includes(t)}),300,M(()=>i.value===null&&!c.value)),D=M(()=>!!v?.enteringSubmenuRef.value),O=w(!1);x(q,{enteringSubmenuRef:O});function k(){let{parentKey:t,tmNode:n}=e;n.disabled||l.value&&(a.value=t,i.value=null,r.value=n.key)}return{labelField:f,renderLabel:u,renderIcon:d,siblingHasIcon:y.showIconRef,siblingHasSubmenu:y.hasSubmenuRef,menuProps:_,popoverBody:b,animated:c,mergedShowSubmenu:M(()=>E.value&&!D.value),rawNode:S,hasSubmenu:C,pending:h(()=>{let{value:t}=o,{key:n}=e.tmNode;return t.includes(n)}),childActive:h(()=>{let{value:t}=s,{key:n}=e.tmNode,r=t.findIndex(e=>n===e);return r!==-1&&r<t.length-1}),active:h(()=>{let{value:t}=s,{key:n}=e.tmNode,r=t.findIndex(e=>n===e);return r!==-1&&r===t.length-1}),mergedDisabled:T,renderOption:m,nodeProps:g,handleClick:function(){let{value:n}=C,{tmNode:r}=e;l.value&&!n&&!r.disabled&&(t.doSelect(r.key,r.rawNode),t.doUpdateShow(!1))},handleMouseMove:function(){let{tmNode:t}=e;t.disabled||l.value&&r.value!==t.key&&k()},handleMouseEnter:k,handleMouseLeave:function(t){if(e.tmNode.disabled||!l.value)return;let{relatedTarget:n}=t;n&&!V({target:n},`dropdownOption`)&&!V({target:n},`scrollbarRail`)&&(r.value=null)},handleSubmenuBeforeEnter:function(){O.value=!0},handleSubmenuAfterEnter:function(){O.value=!1}}},render(){let{animated:e,rawNode:t,mergedShowSubmenu:n,clsPrefix:r,siblingHasIcon:a,siblingHasSubmenu:o,renderLabel:c,renderIcon:l,renderOption:u,nodeProps:d,props:f,scrollable:m}=this,h=null;if(n){let e=this.menuProps?.(t,t.children);h=(v(),j($,s({key:1},e,{clsPrefix:r,scrollable:this.scrollable,tmNodes:this.tmNode.children,parentKey:this.tmNode.key}),null,16,[`clsPrefix`,`scrollable`,`tmNodes`,`parentKey`]))}let g={class:[`${r}-dropdown-option-body`,this.pending&&`${r}-dropdown-option-body--pending`,this.active&&`${r}-dropdown-option-body--active`,this.childActive&&`${r}-dropdown-option-body--child-active`,this.mergedDisabled&&`${r}-dropdown-option-body--disabled`],onMousemove:this.handleMouseMove,onMouseenter:this.handleMouseEnter,onMouseleave:this.handleMouseLeave,onClick:this.handleClick},_=d?.(t),y=(v(),p(`div`,s({class:[`${r}-dropdown-option`,_?.class],"data-dropdown-option":!0},_),[R(()=>z(`div`,s(g,f),[(v(),p(`div`,{class:O([`${r}-dropdown-option-body__prefix`,a&&`${r}-dropdown-option-body__prefix--show-icon`])},[R(()=>[l?l(t):b(t.icon)])],2)),(v(),p(`div`,{"data-dropdown-option":!0,class:O(`${r}-dropdown-option-body__label`)},[c?(v(),p(i,{key:0},[R(()=>c(t))],64)):(v(),p(i,{key:1},[R(()=>b(t[this.labelField]??t.title))],64))],2)),(v(),p(`div`,{"data-dropdown-option":!0,class:O([`${r}-dropdown-option-body__suffix`,o&&`${r}-dropdown-option-body__suffix--has-submenu`])},[this.hasSubmenu?(v(),j(et,{key:0},{_:1,default:S(()=>(v(),j(U)))})):R(()=>null)],2))])),this.hasSubmenu?(v(),j(de,{key:0},{default:()=>[(v(),j(se,null,{default:()=>(v(),p(`div`,{class:O(`${r}-dropdown-offset-container`)},[(v(),j(ce,{show:this.mergedShowSubmenu,placement:this.placement,to:m&&this.popoverBody||void 0,teleportDisabled:!m},{default:()=>(v(),p(`div`,{class:O(`${r}-dropdown-menu-wrapper`)},[e?(v(),j(re,{key:0,onBeforeEnter:this.handleSubmenuBeforeEnter,onAfterEnter:this.handleSubmenuAfterEnter,name:`fade-in-scale-up-transition`,appear:!0},{default:()=>h},1032,[`onBeforeEnter`,`onAfterEnter`])):(v(),p(i,{key:1},[R(()=>h)],64))],2))},1032,[`show`,`placement`,`to`,`teleportDisabled`]))],2))},1024))]},1024)):R(()=>null)],16));return u?u({node:y,option:t}):y}}),it=f({name:`DropdownGroupHeader`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0}},setup(){let{showIconRef:e,hasSubmenuRef:t}=n(G),{renderLabelRef:r,labelFieldRef:i,nodePropsRef:a,renderOptionRef:o}=n(K);return{labelField:i,showIcon:e,hasSubmenu:t,renderLabel:r,nodeProps:a,renderOption:o}},render(){let{clsPrefix:e,hasSubmenu:n,showIcon:r,nodeProps:a,renderLabel:o,renderOption:c}=this,{rawNode:l}=this.tmNode,u=(v(),p(`div`,s({class:`${e}-dropdown-option`},a?.(l)),[t(`div`,{class:O(`${e}-dropdown-option-body ${e}-dropdown-option-body--group`)},[t(`div`,{"data-dropdown-option":!0,class:O([`${e}-dropdown-option-body__prefix`,r&&`${e}-dropdown-option-body__prefix--show-icon`])},[R(()=>b(l.icon))],2),t(`div`,{class:O(`${e}-dropdown-option-body__label`),"data-dropdown-option":!0},[o?(v(),p(i,{key:0},[R(()=>o(l))],64)):(v(),p(i,{key:1},[R(()=>b(l.title??l[this.labelField]))],64))],2),t(`div`,{class:O([`${e}-dropdown-option-body__suffix`,n&&`${e}-dropdown-option-body__suffix--has-submenu`]),"data-dropdown-option":!0},null,2)],2)],16));return c?c({node:u,option:l}):u}}),at=f({name:`NDropdownGroup`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0},parentKey:{type:[String,Number],default:null}},render(){let{tmNode:t,parentKey:n,clsPrefix:r}=this,{children:a}=t;return v(),p(i,null,[(v(),j(it,{clsPrefix:r,tmNode:t,key:t.key},null,8,[`clsPrefix`,`tmNode`])),R(()=>a?.map(t=>{let{rawNode:i}=t;return i.show===!1?null:X(i)?z(J,{clsPrefix:r,key:t.key}):t.isGroup?(e(`dropdown`,"`group` node is not allowed to be put in `group` node."),null):(v(),j(Z,{clsPrefix:r,tmNode:t,parentKey:n,key:t.key},null,8,[`clsPrefix`,`tmNode`,`parentKey`]))}))],64)}}),Q=f({name:`DropdownRenderOption`,props:{tmNode:{type:Object,required:!0}},render(){let{rawNode:{render:e,props:t}}=this.tmNode;return z(`div`,t,[e?.()])}}),$=f({name:`DropdownMenu`,props:{scrollable:Boolean,showArrow:Boolean,arrowStyle:[String,Object],clsPrefix:{type:String,required:!0},tmNodes:{type:Array,default:()=>[]},parentKey:{type:[String,Number],default:null}},setup(e){let{renderIconRef:t,childrenFieldRef:r}=n(K);x(G,{showIconRef:M(()=>{let n=t.value;return e.tmNodes.some(e=>{if(e.isGroup)return e.children?.some(({rawNode:e})=>n?n(e):e.icon);let{rawNode:t}=e;return n?n(t):t.icon})}),hasSubmenuRef:M(()=>{let{value:t}=r;return e.tmNodes.some(e=>{if(e.isGroup)return e.children?.some(({rawNode:e})=>Y(e,t));let{rawNode:n}=e;return Y(n,t)})})});let i=w(null);return x(l,null),x(y,null),x(I,i),{bodyRef:i}},render(){let{parentKey:e,clsPrefix:t,scrollable:n}=this,r=this.tmNodes.map(r=>{let{rawNode:i}=r;return i.show===!1?null:i.type===`render`?(v(),j(Q,{tmNode:r,key:r.key},null,8,[`tmNode`])):X(i)?(v(),j(J,{clsPrefix:t,key:r.key},null,8,[`clsPrefix`])):i.type===`group`?(v(),j(at,{clsPrefix:t,tmNode:r,parentKey:e,key:r.key},null,8,[`clsPrefix`,`tmNode`,`parentKey`])):(v(),j(Z,{clsPrefix:t,tmNode:r,parentKey:e,key:r.key,props:i.props,scrollable:n},null,8,[`clsPrefix`,`tmNode`,`parentKey`,`props`,`scrollable`]))});return v(),p(`div`,{class:O([`${t}-dropdown-menu`,n&&`${t}-dropdown-menu--scrollable`]),ref:`bodyRef`},[n?(v(),j(ae,{key:0,contentClass:`${t}-dropdown-menu__content`},{default:()=>r},1032,[`contentClass`])):(v(),p(i,{key:1},[R(()=>r)],64)),this.showArrow?(v(),p(i,{key:2},[R(()=>oe({clsPrefix:t,arrowStyle:this.arrowStyle,arrowClass:void 0,arrowWrapperClass:void 0,arrowWrapperStyle:void 0}))],64)):R(()=>null)],2)}}),ot=N(`dropdown-menu`,`
 transform-origin: var(--v-transform-origin);
 background-color: var(--n-color);
 border-radius: var(--n-border-radius);
 box-shadow: var(--n-box-shadow);
 position: relative;
 transition:
 background-color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier);
`,[_(),N(`dropdown-option`,`
 position: relative;
 `,[C(`a`,`
 text-decoration: none;
 color: inherit;
 outline: none;
 `,[C(`&::before`,`
 content: "";
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `)]),N(`dropdown-option-body`,`
 display: flex;
 cursor: pointer;
 position: relative;
 height: var(--n-option-height);
 line-height: var(--n-option-height);
 font-size: var(--n-font-size);
 color: var(--n-option-text-color);
 transition: color .3s var(--n-bezier);
 `,[C(`&::before`,`
 content: "";
 position: absolute;
 top: 0;
 bottom: 0;
 left: 4px;
 right: 4px;
 transition: background-color .3s var(--n-bezier);
 border-radius: var(--n-border-radius);
 `),F(`disabled`,[D(`pending`,`
 color: var(--n-option-text-color-hover);
 `,[T(`prefix, suffix`,`
 color: var(--n-option-text-color-hover);
 `),C(`&::before`,`background-color: var(--n-option-color-hover);`)]),D(`active`,`
 color: var(--n-option-text-color-active);
 `,[T(`prefix, suffix`,`
 color: var(--n-option-text-color-active);
 `),C(`&::before`,`background-color: var(--n-option-color-active);`)]),D(`child-active`,`
 color: var(--n-option-text-color-child-active);
 `,[T(`prefix, suffix`,`
 color: var(--n-option-text-color-child-active);
 `)])]),D(`disabled`,`
 cursor: not-allowed;
 opacity: var(--n-option-opacity-disabled);
 `),D(`group`,`
 font-size: calc(var(--n-font-size) - 1px);
 color: var(--n-group-header-text-color);
 `,[T(`prefix`,`
 width: calc(var(--n-option-prefix-width) / 2);
 `,[D(`show-icon`,`
 width: calc(var(--n-option-icon-prefix-width) / 2);
 `)])]),T(`prefix`,`
 width: var(--n-option-prefix-width);
 display: flex;
 justify-content: center;
 align-items: center;
 color: var(--n-prefix-color);
 transition: color .3s var(--n-bezier);
 z-index: 1;
 `,[D(`show-icon`,`
 width: var(--n-option-icon-prefix-width);
 `),N(`icon`,`
 font-size: var(--n-option-icon-size);
 `)]),T(`label`,`
 white-space: nowrap;
 flex: 1;
 z-index: 1;
 `),T(`suffix`,`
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
 `,[D(`has-submenu`,`
 width: var(--n-option-icon-suffix-width);
 `),N(`icon`,`
 font-size: var(--n-option-icon-size);
 `)]),N(`dropdown-menu`,`pointer-events: all;`)]),N(`dropdown-offset-container`,`
 pointer-events: none;
 position: absolute;
 left: 0;
 right: 0;
 top: -4px;
 bottom: -4px;
 `)]),N(`dropdown-divider`,`
 transition: background-color .3s var(--n-bezier);
 background-color: var(--n-divider-color);
 height: 1px;
 margin: 4px 0;
 `),N(`dropdown-menu-wrapper`,`
 transform-origin: var(--v-transform-origin);
 width: fit-content;
 `),C(`>`,[N(`scrollbar`,`
 height: inherit;
 max-height: inherit;
 `)]),F(`scrollable`,`
 padding: var(--n-padding);
 `),D(`scrollable`,[T(`content`,`
 padding: var(--n-padding);
 `)])]),st={animated:{type:Boolean,default:!0},keyboard:{type:Boolean,default:!0},size:String,inverted:Boolean,placement:{type:String,default:`bottom`},onSelect:[Function,Array],options:{type:Array,default:()=>[]},menuProps:Function,showArrow:Boolean,renderLabel:Function,renderIcon:Function,renderOption:Function,nodeProps:Function,labelField:{type:String,default:`label`},keyField:{type:String,default:`key`},childrenField:{type:String,default:`children`},value:[String,Number]},ct=Object.keys(H),lt={...H,...st,...L.props},ut=f({name:`Dropdown`,inheritAttrs:!1,props:lt,setup(e){let t=w(!1),n=tt(E(e,`show`),t),r=M(()=>{let{keyField:t,childrenField:n}=e;return ue(e.options,{getKey(e){return e[t]},getDisabled(e){return e.disabled===!0},getIgnored(e){return e.type===`divider`||e.type===`render`},getChildren(e){return e[n]}})}),i=M(()=>r.value.treeNodes),a=w(null),o=w(null),s=w(null),c=M(()=>a.value??o.value??s.value??null),l=M(()=>r.value.getPath(c.value).keyPath),u=M(()=>r.value.getPath(e.value).keyPath);nt({keydown:{ArrowUp:{prevent:!0,handler:function(){C(`up`)}},ArrowRight:{prevent:!0,handler:function(){C(`right`)}},ArrowDown:{prevent:!0,handler:function(){C(`down`)}},ArrowLeft:{prevent:!0,handler:function(){C(`left`)}},Enter:{prevent:!0,handler:function(){let e=S();e?.isLeaf&&n.value&&(v(e.key,e.rawNode),y(!1))}},Escape:function(){y(!1)}}},h(()=>e.keyboard&&n.value));let{mergedClsPrefixRef:d,inlineThemeDisabled:f,mergedComponentPropsRef:p}=ie(e),g=M(()=>e.size||p?.value?.Dropdown?.size||`medium`),_=L(`Dropdown`,`-dropdown`,ot,m,e,d);x(K,{labelFieldRef:E(e,`labelField`),childrenFieldRef:E(e,`childrenField`),renderLabelRef:E(e,`renderLabel`),renderIconRef:E(e,`renderIcon`),hoverKeyRef:a,keyboardKeyRef:o,lastToggledSubmenuKeyRef:s,pendingKeyPathRef:l,activeKeyPathRef:u,animatedRef:E(e,`animated`),mergedShowRef:n,nodePropsRef:E(e,`nodeProps`),renderOptionRef:E(e,`renderOption`),menuPropsRef:E(e,`menuProps`),doSelect:v,doUpdateShow:y}),A(n,t=>{!e.animated&&!t&&b()});function v(t,n){let{onSelect:r}=e;r&&B(r,t,n)}function y(n){let{"onUpdate:show":r,onUpdateShow:i}=e;r&&B(r,n),i&&B(i,n),t.value=n}function b(){a.value=null,o.value=null,s.value=null}function S(){let{value:e}=r,{value:t}=c;return!e||t===null?null:e.getNode(t)??null}function C(e){let{value:t}=c,{value:{getFirstAvailableNode:n}}=r,i=null;if(t===null){let e=n();e!==null&&(i=e.key)}else{let t=S();if(t){let n;switch(e){case`down`:n=t.getNext();break;case`up`:n=t.getPrev();break;case`right`:n=t.getChild();break;case`left`:n=t.getParent()}n&&(i=n.key)}}i!==null&&(a.value=null,o.value=i)}let T=M(()=>{let{inverted:t}=e,n=g.value,{common:{cubicBezierEaseInOut:r},self:i}=_.value,{padding:a,dividerColor:o,borderRadius:s,optionOpacityDisabled:c,[P(`optionIconSuffixWidth`,n)]:l,[P(`optionSuffixWidth`,n)]:u,[P(`optionIconPrefixWidth`,n)]:d,[P(`optionPrefixWidth`,n)]:f,[P(`fontSize`,n)]:p,[P(`optionHeight`,n)]:m,[P(`optionIconSize`,n)]:h}=i,v={"--n-bezier":r,"--n-font-size":p,"--n-padding":a,"--n-border-radius":s,"--n-option-height":m,"--n-option-prefix-width":f,"--n-option-icon-prefix-width":d,"--n-option-suffix-width":u,"--n-option-icon-suffix-width":l,"--n-option-icon-size":h,"--n-divider-color":o,"--n-option-opacity-disabled":c};return t?(v[`--n-color`]=i.colorInverted,v[`--n-option-color-hover`]=i.optionColorHoverInverted,v[`--n-option-color-active`]=i.optionColorActiveInverted,v[`--n-option-text-color`]=i.optionTextColorInverted,v[`--n-option-text-color-hover`]=i.optionTextColorHoverInverted,v[`--n-option-text-color-active`]=i.optionTextColorActiveInverted,v[`--n-option-text-color-child-active`]=i.optionTextColorChildActiveInverted,v[`--n-prefix-color`]=i.prefixColorInverted,v[`--n-suffix-color`]=i.suffixColorInverted,v[`--n-group-header-text-color`]=i.groupHeaderTextColorInverted):(v[`--n-color`]=i.color,v[`--n-option-color-hover`]=i.optionColorHover,v[`--n-option-color-active`]=i.optionColorActive,v[`--n-option-text-color`]=i.optionTextColor,v[`--n-option-text-color-hover`]=i.optionTextColorHover,v[`--n-option-text-color-active`]=i.optionTextColorActive,v[`--n-option-text-color-child-active`]=i.optionTextColorChildActive,v[`--n-prefix-color`]=i.prefixColor,v[`--n-suffix-color`]=i.suffixColor,v[`--n-group-header-text-color`]=i.groupHeaderTextColor),v}),D=f?te(`dropdown`,M(()=>`${g.value[0]}${e.inverted?`i`:``}`),T,e):void 0;return{mergedClsPrefix:d,mergedTheme:_,mergedSize:g,tmNodes:i,mergedShow:n,handleAfterLeave:()=>{e.animated&&b()},doUpdateShow:y,cssVars:f?void 0:T,themeClass:D?.themeClass,onRender:D?.onRender}},render(){let e=(e,t,n,r,i)=>{let{mergedClsPrefix:a,menuProps:o}=this;this.onRender?.();let c=o?.(void 0,this.tmNodes.map(e=>e.rawNode))||{},l={ref:W(t),class:[e,`${a}-dropdown`,`${a}-dropdown--${this.mergedSize}-size`,this.themeClass],clsPrefix:a,tmNodes:this.tmNodes,style:[...n,this.cssVars],showArrow:this.showArrow,arrowStyle:this.arrowStyle,scrollable:this.scrollable,onMouseenter:r,onMouseleave:i};return z($,s(this.$attrs,l,c))},{mergedTheme:t}=this,n={show:this.mergedShow,theme:t.peers.Popover,themeOverrides:t.peerOverrides.Popover,internalOnAfterLeave:this.handleAfterLeave,internalRenderBody:e,onUpdateShow:this.doUpdateShow,"onUpdate:show":void 0};return v(),j(le,c(this.$props,ct,n),{_:1,trigger:S(()=>this.$slots.default?.())},16)}});export{W as n,U as r,ut as t};