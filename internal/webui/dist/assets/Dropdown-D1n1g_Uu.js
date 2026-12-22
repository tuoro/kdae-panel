import{An as e,Ar as t,Br as n,Dn as r,Er as i,Gt as a,It as o,Jt as s,Kr as c,Kt as l,Lr as u,Nr as d,P as f,Qr as p,Ur as m,Ut as h,Vt as g,X as _,Yt as v,Z as y,Zr as b,_n as x,ai as S,cr as C,di as w,dr as T,fi as E,fr as D,gn as O,hn as k,jr as A,kr as j,lr as M,mi as N,mr as P,nn as ee,pr as F,qr as te,qt as I,tn as L,ui as ne,vr as re,wn as ie,yn as R,yt as ae,zr as z,zt as B}from"./index-VZRT3hLq.js";import{a as oe,h as V,i as H,l as se,o as ce,r as le,t as ue,u as de}from"./create-mvxKOmko.js";import{t as et}from"./Icon-B0yONopq.js";import{r as tt}from"./Space-DcPs63K6.js";function nt(e={},t){let n=ne({ctrl:!1,command:!1,win:!1,shift:!1,tab:!1}),{keydown:r,keyup:i}=e,o=e=>{switch(e.key){case`Control`:n.ctrl=!0;break;case`Meta`:n.command=!0,n.win=!0;break;case`Shift`:n.shift=!0;break;case`Tab`:n.tab=!0}r!==void 0&&Object.keys(r).forEach(t=>{if(t!==e.key)return;let n=r[t];if(typeof n==`function`)n(e);else{let{stop:t=!1,prevent:r=!1}=n;t&&e.stopPropagation(),r&&e.preventDefault(),n.handler(e)}})},s=e=>{switch(e.key){case`Control`:n.ctrl=!1;break;case`Meta`:n.command=!1,n.win=!1;break;case`Shift`:n.shift=!1;break;case`Tab`:n.tab=!1}i!==void 0&&Object.keys(i).forEach(t=>{if(t!==e.key)return;let n=i[t];if(typeof n==`function`)n(e);else{let{stop:t=!1,prevent:r=!1}=n;t&&e.stopPropagation(),r&&e.preventDefault(),n.handler(e)}})},u=()=>{(t===void 0||t.value)&&(l(`keydown`,document,o),l(`keyup`,document,s)),t!==void 0&&S(t,e=>{e?(l(`keydown`,document,o),l(`keyup`,document,s)):(a(`keydown`,document,o),a(`keyup`,document,s))})};return g()?(c(u),te(()=>{(t===void 0||t.value)&&(a(`keydown`,document,o),a(`keyup`,document,s))})):u(),w(n)}var U=u({name:`ChevronRight`,render(){return(()=>{let e=k(`6ab04425f4fcb756`);return e[0]||=t(`svg`,{viewBox:`0 0 16 16`,fill:`none`,xmlns:`http://www.w3.org/2000/svg`},[t(`path`,{d:`M5.64645 3.14645C5.45118 3.34171 5.45118 3.65829 5.64645 3.85355L9.79289 8L5.64645 12.1464C5.45118 12.3417 5.45118 12.6583 5.64645 12.8536C5.84171 13.0488 6.15829 13.0488 6.35355 12.8536L10.8536 8.35355C11.0488 8.15829 11.0488 7.84171 10.8536 7.64645L6.35355 3.14645C6.15829 2.95118 5.84171 2.95118 5.64645 3.14645Z`,fill:`currentColor`})],-1)})()}});function W(e){return t=>{e.value=t?t.$el:null}}var G=r(`n-dropdown-menu`),K=r(`n-dropdown`),q=r(`n-dropdown-option`),J=u({name:`DropdownDivider`,props:{clsPrefix:{type:String,required:!0}},render(){return b(),d(`div`,{class:O(`${this.clsPrefix}-dropdown-divider`)},null,2)}});function Y(e,t){return e.type===`submenu`||e.type===void 0&&e[t]!==void 0}function X(e){return e.type===`divider`}function rt(e,t,n){if(!t)return e;let r=E(e.value),i=null;return S(e,e=>{i!==null&&window.clearTimeout(i),e===!0?n&&!n.value?r.value=!0:i=window.setTimeout(()=>{r.value=!0},t):r.value=!1}),r}var Z=u({name:`DropdownOption`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0},parentKey:{type:[String,Number],default:null},placement:{type:String,default:`right-start`},props:Object,scrollable:Boolean},setup(e){let t=n(K),{hoverKeyRef:r,keyboardKeyRef:i,lastToggledSubmenuKeyRef:a,pendingKeyPathRef:o,activeKeyPathRef:s,animatedRef:c,mergedShowRef:l,renderLabelRef:u,renderIconRef:d,labelFieldRef:f,childrenFieldRef:m,renderOptionRef:g,nodePropsRef:_,menuPropsRef:v}=t,y=n(q,null),b=n(G),x=n(I),S=j(()=>e.tmNode.rawNode),C=j(()=>{let{value:t}=m;return Y(e.tmNode.rawNode,t)}),w=j(()=>{let{disabled:t}=e.tmNode;return t}),T=rt(j(()=>{if(!C.value)return!1;let{key:t,disabled:n}=e.tmNode;if(n)return!1;let{value:s}=r,{value:c}=i,{value:l}=a,{value:u}=o;return s===null?c===null?l!==null&&u.includes(t):u.includes(t)&&u[u.length-1]!==t:u.includes(t)}),300,j(()=>i.value===null&&!c.value)),D=j(()=>!!y?.enteringSubmenuRef.value),O=E(!1);p(q,{enteringSubmenuRef:O});function k(){let{parentKey:t,tmNode:n}=e;n.disabled||l.value&&(a.value=t,i.value=null,r.value=n.key)}return{labelField:f,renderLabel:u,renderIcon:d,siblingHasIcon:b.showIconRef,siblingHasSubmenu:b.hasSubmenuRef,menuProps:v,popoverBody:x,animated:c,mergedShowSubmenu:j(()=>T.value&&!D.value),rawNode:S,hasSubmenu:C,pending:h(()=>{let{value:t}=o,{key:n}=e.tmNode;return t.includes(n)}),childActive:h(()=>{let{value:t}=s,{key:n}=e.tmNode,r=t.findIndex(e=>n===e);return r!==-1&&r<t.length-1}),active:h(()=>{let{value:t}=s,{key:n}=e.tmNode,r=t.findIndex(e=>n===e);return r!==-1&&r===t.length-1}),mergedDisabled:w,renderOption:g,nodeProps:_,handleClick:function(){let{value:n}=C,{tmNode:r}=e;l.value&&!n&&!r.disabled&&(t.doSelect(r.key,r.rawNode),t.doUpdateShow(!1))},handleMouseMove:function(){let{tmNode:t}=e;t.disabled||l.value&&r.value!==t.key&&k()},handleMouseEnter:k,handleMouseLeave:function(t){if(e.tmNode.disabled||!l.value)return;let{relatedTarget:n}=t;n&&!V({target:n},`dropdownOption`)&&!V({target:n},`scrollbarRail`)&&(r.value=null)},handleSubmenuBeforeEnter:function(){O.value=!0},handleSubmenuAfterEnter:function(){O.value=!1}}},render(){let{animated:e,rawNode:t,mergedShowSubmenu:n,clsPrefix:r,siblingHasIcon:a,siblingHasSubmenu:o,renderLabel:s,renderIcon:c,renderOption:l,nodeProps:u,props:f,scrollable:p}=this,h=null;if(n){let e=this.menuProps?.(t,t.children);h=(b(),A($,m({key:1},e,{clsPrefix:r,scrollable:this.scrollable,tmNodes:this.tmNode.children,parentKey:this.tmNode.key}),null,16,[`clsPrefix`,`scrollable`,`tmNodes`,`parentKey`]))}let g={class:[`${r}-dropdown-option-body`,this.pending&&`${r}-dropdown-option-body--pending`,this.active&&`${r}-dropdown-option-body--active`,this.childActive&&`${r}-dropdown-option-body--child-active`,this.mergedDisabled&&`${r}-dropdown-option-body--disabled`],onMousemove:this.handleMouseMove,onMouseenter:this.handleMouseEnter,onMouseleave:this.handleMouseLeave,onClick:this.handleClick},_=u?.(t),v=(b(),d(`div`,m({class:[`${r}-dropdown-option`,_?.class],"data-dropdown-option":!0},_),[R(()=>z(`div`,m(g,f),[(b(),d(`div`,{class:O([`${r}-dropdown-option-body__prefix`,a&&`${r}-dropdown-option-body__prefix--show-icon`])},[R(()=>[c?c(t):y(t.icon)])],2)),(b(),d(`div`,{"data-dropdown-option":!0,class:O(`${r}-dropdown-option-body__label`)},[s?(b(),d(i,{key:0},[R(()=>s(t))],64)):(b(),d(i,{key:1},[R(()=>y(t[this.labelField]??t.title))],64))],2)),(b(),d(`div`,{"data-dropdown-option":!0,class:O([`${r}-dropdown-option-body__suffix`,o&&`${r}-dropdown-option-body__suffix--has-submenu`])},[this.hasSubmenu?(b(),A(et,{key:0},{_:1,default:x(()=>(b(),A(U)))})):R(()=>null)],2))])),this.hasSubmenu?(b(),A(de,{key:0},{default:()=>[(b(),A(se,null,{default:()=>(b(),d(`div`,{class:O(`${r}-dropdown-offset-container`)},[(b(),A(ce,{show:this.mergedShowSubmenu,placement:this.placement,to:p&&this.popoverBody||void 0,teleportDisabled:!p},{default:()=>(b(),d(`div`,{class:O(`${r}-dropdown-menu-wrapper`)},[e?(b(),A(re,{key:0,onBeforeEnter:this.handleSubmenuBeforeEnter,onAfterEnter:this.handleSubmenuAfterEnter,name:`fade-in-scale-up-transition`,appear:!0},{default:()=>h},1032,[`onBeforeEnter`,`onAfterEnter`])):(b(),d(i,{key:1},[R(()=>h)],64))],2))},1032,[`show`,`placement`,`to`,`teleportDisabled`]))],2))},1024))]},1024)):R(()=>null)],16));return l?l({node:v,option:t}):v}}),it=u({name:`DropdownGroupHeader`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0}},setup(){let{showIconRef:e,hasSubmenuRef:t}=n(G),{renderLabelRef:r,labelFieldRef:i,nodePropsRef:a,renderOptionRef:o}=n(K);return{labelField:i,showIcon:e,hasSubmenu:t,renderLabel:r,nodeProps:a,renderOption:o}},render(){let{clsPrefix:e,hasSubmenu:n,showIcon:r,nodeProps:a,renderLabel:o,renderOption:s}=this,{rawNode:c}=this.tmNode,l=(b(),d(`div`,m({class:`${e}-dropdown-option`},a?.(c)),[t(`div`,{class:O(`${e}-dropdown-option-body ${e}-dropdown-option-body--group`)},[t(`div`,{"data-dropdown-option":!0,class:O([`${e}-dropdown-option-body__prefix`,r&&`${e}-dropdown-option-body__prefix--show-icon`])},[R(()=>y(c.icon))],2),t(`div`,{class:O(`${e}-dropdown-option-body__label`),"data-dropdown-option":!0},[o?(b(),d(i,{key:0},[R(()=>o(c))],64)):(b(),d(i,{key:1},[R(()=>y(c.title??c[this.labelField]))],64))],2),t(`div`,{class:O([`${e}-dropdown-option-body__suffix`,n&&`${e}-dropdown-option-body__suffix--has-submenu`]),"data-dropdown-option":!0},null,2)],2)],16));return s?s({node:l,option:c}):l}}),at=u({name:`NDropdownGroup`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0},parentKey:{type:[String,Number],default:null}},render(){let{tmNode:t,parentKey:n,clsPrefix:r}=this,{children:a}=t;return b(),d(i,null,[(b(),A(it,{clsPrefix:r,tmNode:t,key:t.key},null,8,[`clsPrefix`,`tmNode`])),R(()=>a?.map(t=>{let{rawNode:i}=t;return i.show===!1?null:X(i)?z(J,{clsPrefix:r,key:t.key}):t.isGroup?(e(`dropdown`,"`group` node is not allowed to be put in `group` node."),null):(b(),A(Z,{clsPrefix:r,tmNode:t,parentKey:n,key:t.key},null,8,[`clsPrefix`,`tmNode`,`parentKey`]))}))],64)}}),Q=u({name:`DropdownRenderOption`,props:{tmNode:{type:Object,required:!0}},render(){let{rawNode:{render:e,props:t}}=this.tmNode;return z(`div`,t,[e?.()])}}),$=u({name:`DropdownMenu`,props:{scrollable:Boolean,showArrow:Boolean,arrowStyle:[String,Object],clsPrefix:{type:String,required:!0},tmNodes:{type:Array,default:()=>[]},parentKey:{type:[String,Number],default:null}},setup(e){let{renderIconRef:t,childrenFieldRef:r}=n(K);p(G,{showIconRef:j(()=>{let n=t.value;return e.tmNodes.some(e=>{if(e.isGroup)return e.children?.some(({rawNode:e})=>n?n(e):e.icon);let{rawNode:t}=e;return n?n(t):t.icon})}),hasSubmenuRef:j(()=>{let{value:t}=r;return e.tmNodes.some(e=>{if(e.isGroup)return e.children?.some(({rawNode:e})=>Y(e,t));let{rawNode:n}=e;return Y(n,t)})})});let i=E(null);return p(s,null),p(v,null),p(I,i),{bodyRef:i}},render(){let{parentKey:e,clsPrefix:t,scrollable:n}=this,r=this.tmNodes.map(r=>{let{rawNode:i}=r;return i.show===!1?null:i.type===`render`?(b(),A(Q,{tmNode:r,key:r.key},null,8,[`tmNode`])):X(i)?(b(),A(J,{clsPrefix:t,key:r.key},null,8,[`clsPrefix`])):i.type===`group`?(b(),A(at,{clsPrefix:t,tmNode:r,parentKey:e,key:r.key},null,8,[`clsPrefix`,`tmNode`,`parentKey`])):(b(),A(Z,{clsPrefix:t,tmNode:r,parentKey:e,key:r.key,props:i.props,scrollable:n},null,8,[`clsPrefix`,`tmNode`,`parentKey`,`props`,`scrollable`]))});return b(),d(`div`,{class:O([`${t}-dropdown-menu`,n&&`${t}-dropdown-menu--scrollable`]),ref:`bodyRef`},[n?(b(),A(ae,{key:0,contentClass:`${t}-dropdown-menu__content`},{default:()=>r},1032,[`contentClass`])):(b(),d(i,{key:1},[R(()=>r)],64)),this.showArrow?(b(),d(i,{key:2},[R(()=>oe({clsPrefix:t,arrowStyle:this.arrowStyle,arrowClass:void 0,arrowWrapperClass:void 0,arrowWrapperStyle:void 0}))],64)):R(()=>null)],2)}}),ot=M(`dropdown-menu`,`
 transform-origin: var(--v-transform-origin);
 background-color: var(--n-color);
 border-radius: var(--n-border-radius);
 box-shadow: var(--n-box-shadow);
 position: relative;
 transition:
 background-color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier);
`,[_(),M(`dropdown-option`,`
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
 `)]),M(`dropdown-option-body`,`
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
 `),M(`icon`,`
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
 `),M(`icon`,`
 font-size: var(--n-option-icon-size);
 `)]),M(`dropdown-menu`,`pointer-events: all;`)]),M(`dropdown-offset-container`,`
 pointer-events: none;
 position: absolute;
 left: 0;
 right: 0;
 top: -4px;
 bottom: -4px;
 `)]),M(`dropdown-divider`,`
 transition: background-color .3s var(--n-bezier);
 background-color: var(--n-divider-color);
 height: 1px;
 margin: 4px 0;
 `),M(`dropdown-menu-wrapper`,`
 transform-origin: var(--v-transform-origin);
 width: fit-content;
 `),C(`>`,[M(`scrollbar`,`
 height: inherit;
 max-height: inherit;
 `)]),F(`scrollable`,`
 padding: var(--n-padding);
 `),D(`scrollable`,[T(`content`,`
 padding: var(--n-padding);
 `)])]),st={animated:{type:Boolean,default:!0},keyboard:{type:Boolean,default:!0},size:String,inverted:Boolean,placement:{type:String,default:`bottom`},onSelect:[Function,Array],options:{type:Array,default:()=>[]},menuProps:Function,showArrow:Boolean,renderLabel:Function,renderIcon:Function,renderOption:Function,nodeProps:Function,labelField:{type:String,default:`label`},keyField:{type:String,default:`key`},childrenField:{type:String,default:`children`},value:[String,Number]},ct=Object.keys(H),lt={...H,...st,...L.props},ut=u({name:`Dropdown`,inheritAttrs:!1,props:lt,setup(e){let t=E(!1),n=tt(N(e,`show`),t),r=j(()=>{let{keyField:t,childrenField:n}=e;return ue(e.options,{getKey(e){return e[t]},getDisabled(e){return e.disabled===!0},getIgnored(e){return e.type===`divider`||e.type===`render`},getChildren(e){return e[n]}})}),i=j(()=>r.value.treeNodes),a=E(null),o=E(null),s=E(null),c=j(()=>a.value??o.value??s.value??null),l=j(()=>r.value.getPath(c.value).keyPath),u=j(()=>r.value.getPath(e.value).keyPath);nt({keydown:{ArrowUp:{prevent:!0,handler:function(){w(`up`)}},ArrowRight:{prevent:!0,handler:function(){w(`right`)}},ArrowDown:{prevent:!0,handler:function(){w(`down`)}},ArrowLeft:{prevent:!0,handler:function(){w(`left`)}},Enter:{prevent:!0,handler:function(){let e=C();e?.isLeaf&&n.value&&(y(e.key,e.rawNode),b(!1))}},Escape:function(){b(!1)}}},h(()=>e.keyboard&&n.value));let{mergedClsPrefixRef:d,inlineThemeDisabled:m,mergedComponentPropsRef:g}=ie(e),_=j(()=>e.size||g?.value?.Dropdown?.size||`medium`),v=L(`Dropdown`,`-dropdown`,ot,f,e,d);p(K,{labelFieldRef:N(e,`labelField`),childrenFieldRef:N(e,`childrenField`),renderLabelRef:N(e,`renderLabel`),renderIconRef:N(e,`renderIcon`),hoverKeyRef:a,keyboardKeyRef:o,lastToggledSubmenuKeyRef:s,pendingKeyPathRef:l,activeKeyPathRef:u,animatedRef:N(e,`animated`),mergedShowRef:n,nodePropsRef:N(e,`nodeProps`),renderOptionRef:N(e,`renderOption`),menuPropsRef:N(e,`menuProps`),doSelect:y,doUpdateShow:b}),S(n,t=>{!e.animated&&!t&&x()});function y(t,n){let{onSelect:r}=e;r&&B(r,t,n)}function b(n){let{"onUpdate:show":r,onUpdateShow:i}=e;r&&B(r,n),i&&B(i,n),t.value=n}function x(){a.value=null,o.value=null,s.value=null}function C(){let{value:e}=r,{value:t}=c;return!e||t===null?null:e.getNode(t)??null}function w(e){let{value:t}=c,{value:{getFirstAvailableNode:n}}=r,i=null;if(t===null){let e=n();e!==null&&(i=e.key)}else{let t=C();if(t){let n;switch(e){case`down`:n=t.getNext();break;case`up`:n=t.getPrev();break;case`right`:n=t.getChild();break;case`left`:n=t.getParent()}n&&(i=n.key)}}i!==null&&(a.value=null,o.value=i)}let T=j(()=>{let{inverted:t}=e,n=_.value,{common:{cubicBezierEaseInOut:r},self:i}=v.value,{padding:a,dividerColor:o,borderRadius:s,optionOpacityDisabled:c,[P(`optionIconSuffixWidth`,n)]:l,[P(`optionSuffixWidth`,n)]:u,[P(`optionIconPrefixWidth`,n)]:d,[P(`optionPrefixWidth`,n)]:f,[P(`fontSize`,n)]:p,[P(`optionHeight`,n)]:m,[P(`optionIconSize`,n)]:h}=i,g={"--n-bezier":r,"--n-font-size":p,"--n-padding":a,"--n-border-radius":s,"--n-option-height":m,"--n-option-prefix-width":f,"--n-option-icon-prefix-width":d,"--n-option-suffix-width":u,"--n-option-icon-suffix-width":l,"--n-option-icon-size":h,"--n-divider-color":o,"--n-option-opacity-disabled":c};return t?(g[`--n-color`]=i.colorInverted,g[`--n-option-color-hover`]=i.optionColorHoverInverted,g[`--n-option-color-active`]=i.optionColorActiveInverted,g[`--n-option-text-color`]=i.optionTextColorInverted,g[`--n-option-text-color-hover`]=i.optionTextColorHoverInverted,g[`--n-option-text-color-active`]=i.optionTextColorActiveInverted,g[`--n-option-text-color-child-active`]=i.optionTextColorChildActiveInverted,g[`--n-prefix-color`]=i.prefixColorInverted,g[`--n-suffix-color`]=i.suffixColorInverted,g[`--n-group-header-text-color`]=i.groupHeaderTextColorInverted):(g[`--n-color`]=i.color,g[`--n-option-color-hover`]=i.optionColorHover,g[`--n-option-color-active`]=i.optionColorActive,g[`--n-option-text-color`]=i.optionTextColor,g[`--n-option-text-color-hover`]=i.optionTextColorHover,g[`--n-option-text-color-active`]=i.optionTextColorActive,g[`--n-option-text-color-child-active`]=i.optionTextColorChildActive,g[`--n-prefix-color`]=i.prefixColor,g[`--n-suffix-color`]=i.suffixColor,g[`--n-group-header-text-color`]=i.groupHeaderTextColor),g}),D=m?ee(`dropdown`,j(()=>`${_.value[0]}${e.inverted?`i`:``}`),T,e):void 0;return{mergedClsPrefix:d,mergedTheme:v,mergedSize:_,tmNodes:i,mergedShow:n,handleAfterLeave:()=>{e.animated&&x()},doUpdateShow:b,cssVars:m?void 0:T,themeClass:D?.themeClass,onRender:D?.onRender}},render(){let e=(e,t,n,r,i)=>{let{mergedClsPrefix:a,menuProps:o}=this;this.onRender?.();let s=o?.(void 0,this.tmNodes.map(e=>e.rawNode))||{},c={ref:W(t),class:[e,`${a}-dropdown`,`${a}-dropdown--${this.mergedSize}-size`,this.themeClass],clsPrefix:a,tmNodes:this.tmNodes,style:[...n,this.cssVars],showArrow:this.showArrow,arrowStyle:this.arrowStyle,scrollable:this.scrollable,onMouseenter:r,onMouseleave:i};return z($,m(this.$attrs,c,s))},{mergedTheme:t}=this,n={show:this.mergedShow,theme:t.peers.Popover,themeOverrides:t.peerOverrides.Popover,internalOnAfterLeave:this.handleAfterLeave,internalRenderBody:e,onUpdateShow:this.doUpdateShow,"onUpdate:show":void 0};return b(),A(le,o(this.$props,ct,n),{_:1,trigger:x(()=>this.$slots.default?.())},16)}});export{W as n,U as r,ut as t};