import{Ar as e,Br as t,Bt as n,Cn as r,En as i,Ft as a,Gt as o,Ht as s,Jt as c,Kr as l,Kt as u,Lr as d,Mr as f,Or as p,P as m,Qr as h,Rt as g,Tr as _,Ur as v,Wt as y,X as b,Y as x,Zr as S,_r as C,cr as w,di as T,dr as E,en as D,fi as O,fr as k,gn as A,hi as j,hn as M,kn as ee,kr as N,mn as te,oi as P,pi as F,pr as I,qr as ne,qt as re,sr as L,tn as ie,ur as R,vn as z,vt as ae,zr as B}from"./index-DOFOXb2E.js";import{a as oe,h as V,i as H,l as se,o as ce,r as le,t as ue,u as de}from"./create-jKYNJtKC.js";import{t as et}from"./Icon-CBqaFlII.js";import{a as tt}from"./text-DYVsHF_C.js";function U(e={},t){let r=T({ctrl:!1,command:!1,win:!1,shift:!1,tab:!1}),{keydown:i,keyup:a}=e,s=e=>{switch(e.key){case`Control`:r.ctrl=!0;break;case`Meta`:r.command=!0,r.win=!0;break;case`Shift`:r.shift=!0;break;case`Tab`:r.tab=!0}i!==void 0&&Object.keys(i).forEach(t=>{if(t!==e.key)return;let n=i[t];if(typeof n==`function`)n(e);else{let{stop:t=!1,prevent:r=!1}=n;t&&e.stopPropagation(),r&&e.preventDefault(),n.handler(e)}})},c=e=>{switch(e.key){case`Control`:r.ctrl=!1;break;case`Meta`:r.command=!1,r.win=!1;break;case`Shift`:r.shift=!1;break;case`Tab`:r.tab=!1}a!==void 0&&Object.keys(a).forEach(t=>{if(t!==e.key)return;let n=a[t];if(typeof n==`function`)n(e);else{let{stop:t=!1,prevent:r=!1}=n;t&&e.stopPropagation(),r&&e.preventDefault(),n.handler(e)}})},u=()=>{(t===void 0||t.value)&&(o(`keydown`,document,s),o(`keyup`,document,c)),t!==void 0&&P(t,e=>{e?(o(`keydown`,document,s),o(`keyup`,document,c)):(y(`keydown`,document,s),y(`keyup`,document,c))})};return n()?(l(u),ne(()=>{(t===void 0||t.value)&&(y(`keydown`,document,s),y(`keyup`,document,c))})):u(),O(r)}var W=d({name:`ChevronRight`,render(){return(()=>{let e=te(`6ab04425f4fcb756`);return e[0]||=N(`svg`,{viewBox:`0 0 16 16`,fill:`none`,xmlns:`http://www.w3.org/2000/svg`},[N(`path`,{d:`M5.64645 3.14645C5.45118 3.34171 5.45118 3.65829 5.64645 3.85355L9.79289 8L5.64645 12.1464C5.45118 12.3417 5.45118 12.6583 5.64645 12.8536C5.84171 13.0488 6.15829 13.0488 6.35355 12.8536L10.8536 8.35355C11.0488 8.15829 11.0488 7.84171 10.8536 7.64645L6.35355 3.14645C6.15829 2.95118 5.84171 2.95118 5.64645 3.14645Z`,fill:`currentColor`})],-1)})()}});function G(e){return t=>{e.value=t?t.$el:null}}var K=i(`n-dropdown-menu`),q=i(`n-dropdown`),J=i(`n-dropdown-option`),Y=d({name:`DropdownDivider`,props:{clsPrefix:{type:String,required:!0}},render(){return S(),f(`div`,{class:M(`${this.clsPrefix}-dropdown-divider`)},null,2)}});function X(e,t){return e.type===`submenu`||e.type===void 0&&e[t]!==void 0}function Z(e){return e.type===`divider`}function nt(e,t,n){if(!t)return e;let r=F(e.value),i=null;return P(e,e=>{i!==null&&window.clearTimeout(i),e===!0?n&&!n.value?r.value=!0:i=window.setTimeout(()=>{r.value=!0},t):r.value=!1}),r}var Q=d({name:`DropdownOption`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0},parentKey:{type:[String,Number],default:null},placement:{type:String,default:`right-start`},props:Object,scrollable:Boolean},setup(e){let n=t(q),{hoverKeyRef:r,keyboardKeyRef:i,lastToggledSubmenuKeyRef:a,pendingKeyPathRef:o,activeKeyPathRef:c,animatedRef:l,mergedShowRef:d,renderLabelRef:f,renderIconRef:m,labelFieldRef:g,childrenFieldRef:_,renderOptionRef:v,nodePropsRef:y,menuPropsRef:b}=n,x=t(J,null),S=t(K),C=t(u),w=p(()=>e.tmNode.rawNode),T=p(()=>{let{value:t}=_;return X(e.tmNode.rawNode,t)}),E=p(()=>{let{disabled:t}=e.tmNode;return t}),D=nt(p(()=>{if(!T.value)return!1;let{key:t,disabled:n}=e.tmNode;if(n)return!1;let{value:s}=r,{value:c}=i,{value:l}=a,{value:u}=o;return s===null?c===null?l!==null&&u.includes(t):u.includes(t)&&u[u.length-1]!==t:u.includes(t)}),300,p(()=>i.value===null&&!l.value)),O=p(()=>!!x?.enteringSubmenuRef.value),k=F(!1);h(J,{enteringSubmenuRef:k});function A(){let{parentKey:t,tmNode:n}=e;n.disabled||d.value&&(a.value=t,i.value=null,r.value=n.key)}return{labelField:g,renderLabel:f,renderIcon:m,siblingHasIcon:S.showIconRef,siblingHasSubmenu:S.hasSubmenuRef,menuProps:b,popoverBody:C,animated:l,mergedShowSubmenu:p(()=>D.value&&!O.value),rawNode:w,hasSubmenu:T,pending:s(()=>{let{value:t}=o,{key:n}=e.tmNode;return t.includes(n)}),childActive:s(()=>{let{value:t}=c,{key:n}=e.tmNode,r=t.findIndex(e=>n===e);return r!==-1&&r<t.length-1}),active:s(()=>{let{value:t}=c,{key:n}=e.tmNode,r=t.findIndex(e=>n===e);return r!==-1&&r===t.length-1}),mergedDisabled:E,renderOption:v,nodeProps:y,handleClick:function(){let{value:t}=T,{tmNode:r}=e;d.value&&!t&&!r.disabled&&(n.doSelect(r.key,r.rawNode),n.doUpdateShow(!1))},handleMouseMove:function(){let{tmNode:t}=e;t.disabled||d.value&&r.value!==t.key&&A()},handleMouseEnter:A,handleMouseLeave:function(t){if(e.tmNode.disabled||!d.value)return;let{relatedTarget:n}=t;n&&!V({target:n},`dropdownOption`)&&!V({target:n},`scrollbarRail`)&&(r.value=null)},handleSubmenuBeforeEnter:function(){k.value=!0},handleSubmenuAfterEnter:function(){k.value=!1}}},render(){let{animated:t,rawNode:n,mergedShowSubmenu:r,clsPrefix:i,siblingHasIcon:a,siblingHasSubmenu:o,renderLabel:s,renderIcon:c,renderOption:l,nodeProps:u,props:d,scrollable:p}=this,m=null;if(r){let t=this.menuProps?.(n,n.children);m=(S(),e($,v({key:1},t,{clsPrefix:i,scrollable:this.scrollable,tmNodes:this.tmNode.children,parentKey:this.tmNode.key}),null,16,[`clsPrefix`,`scrollable`,`tmNodes`,`parentKey`]))}let h={class:[`${i}-dropdown-option-body`,this.pending&&`${i}-dropdown-option-body--pending`,this.active&&`${i}-dropdown-option-body--active`,this.childActive&&`${i}-dropdown-option-body--child-active`,this.mergedDisabled&&`${i}-dropdown-option-body--disabled`],onMousemove:this.handleMouseMove,onMouseenter:this.handleMouseEnter,onMouseleave:this.handleMouseLeave,onClick:this.handleClick},g=u?.(n),y=(S(),f(`div`,v({class:[`${i}-dropdown-option`,g?.class],"data-dropdown-option":!0},g),[z(()=>B(`div`,v(h,d),[(S(),f(`div`,{class:M([`${i}-dropdown-option-body__prefix`,a&&`${i}-dropdown-option-body__prefix--show-icon`])},[z(()=>[c?c(n):b(n.icon)])],2)),(S(),f(`div`,{"data-dropdown-option":!0,class:M(`${i}-dropdown-option-body__label`)},[s?(S(),f(_,{key:0},[z(()=>s(n))],64)):(S(),f(_,{key:1},[z(()=>b(n[this.labelField]??n.title))],64))],2)),(S(),f(`div`,{"data-dropdown-option":!0,class:M([`${i}-dropdown-option-body__suffix`,o&&`${i}-dropdown-option-body__suffix--has-submenu`])},[this.hasSubmenu?(S(),e(et,{key:0},{_:1,default:A(()=>(S(),e(W)))})):z(()=>null)],2))])),this.hasSubmenu?(S(),e(de,{key:0},{default:()=>[(S(),e(se,null,{default:()=>(S(),f(`div`,{class:M(`${i}-dropdown-offset-container`)},[(S(),e(ce,{show:this.mergedShowSubmenu,placement:this.placement,to:p&&this.popoverBody||void 0,teleportDisabled:!p},{default:()=>(S(),f(`div`,{class:M(`${i}-dropdown-menu-wrapper`)},[t?(S(),e(C,{key:0,onBeforeEnter:this.handleSubmenuBeforeEnter,onAfterEnter:this.handleSubmenuAfterEnter,name:`fade-in-scale-up-transition`,appear:!0},{default:()=>m},1032,[`onBeforeEnter`,`onAfterEnter`])):(S(),f(_,{key:1},[z(()=>m)],64))],2))},1032,[`show`,`placement`,`to`,`teleportDisabled`]))],2))},1024))]},1024)):z(()=>null)],16));return l?l({node:y,option:n}):y}}),rt=d({name:`DropdownGroupHeader`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0}},setup(){let{showIconRef:e,hasSubmenuRef:n}=t(K),{renderLabelRef:r,labelFieldRef:i,nodePropsRef:a,renderOptionRef:o}=t(q);return{labelField:i,showIcon:e,hasSubmenu:n,renderLabel:r,nodeProps:a,renderOption:o}},render(){let{clsPrefix:e,hasSubmenu:t,showIcon:n,nodeProps:r,renderLabel:i,renderOption:a}=this,{rawNode:o}=this.tmNode,s=(S(),f(`div`,v({class:`${e}-dropdown-option`},r?.(o)),[N(`div`,{class:M(`${e}-dropdown-option-body ${e}-dropdown-option-body--group`)},[N(`div`,{"data-dropdown-option":!0,class:M([`${e}-dropdown-option-body__prefix`,n&&`${e}-dropdown-option-body__prefix--show-icon`])},[z(()=>b(o.icon))],2),N(`div`,{class:M(`${e}-dropdown-option-body__label`),"data-dropdown-option":!0},[i?(S(),f(_,{key:0},[z(()=>i(o))],64)):(S(),f(_,{key:1},[z(()=>b(o.title??o[this.labelField]))],64))],2),N(`div`,{class:M([`${e}-dropdown-option-body__suffix`,t&&`${e}-dropdown-option-body__suffix--has-submenu`]),"data-dropdown-option":!0},null,2)],2)],16));return a?a({node:s,option:o}):s}}),it=d({name:`NDropdownGroup`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0},parentKey:{type:[String,Number],default:null}},render(){let{tmNode:t,parentKey:n,clsPrefix:r}=this,{children:i}=t;return S(),f(_,null,[(S(),e(rt,{clsPrefix:r,tmNode:t,key:t.key},null,8,[`clsPrefix`,`tmNode`])),z(()=>i?.map(t=>{let{rawNode:i}=t;return i.show===!1?null:Z(i)?B(Y,{clsPrefix:r,key:t.key}):t.isGroup?(ee(`dropdown`,"`group` node is not allowed to be put in `group` node."),null):(S(),e(Q,{clsPrefix:r,tmNode:t,parentKey:n,key:t.key},null,8,[`clsPrefix`,`tmNode`,`parentKey`]))}))],64)}}),at=d({name:`DropdownRenderOption`,props:{tmNode:{type:Object,required:!0}},render(){let{rawNode:{render:e,props:t}}=this.tmNode;return B(`div`,t,[e?.()])}}),$=d({name:`DropdownMenu`,props:{scrollable:Boolean,showArrow:Boolean,arrowStyle:[String,Object],clsPrefix:{type:String,required:!0},tmNodes:{type:Array,default:()=>[]},parentKey:{type:[String,Number],default:null}},setup(e){let{renderIconRef:n,childrenFieldRef:r}=t(q);h(K,{showIconRef:p(()=>{let t=n.value;return e.tmNodes.some(e=>{if(e.isGroup)return e.children?.some(({rawNode:e})=>t?t(e):e.icon);let{rawNode:n}=e;return t?t(n):n.icon})}),hasSubmenuRef:p(()=>{let{value:t}=r;return e.tmNodes.some(e=>{if(e.isGroup)return e.children?.some(({rawNode:e})=>X(e,t));let{rawNode:n}=e;return X(n,t)})})});let i=F(null);return h(re,null),h(c,null),h(u,i),{bodyRef:i}},render(){let{parentKey:t,clsPrefix:n,scrollable:r}=this,i=this.tmNodes.map(i=>{let{rawNode:a}=i;return a.show===!1?null:a.type===`render`?(S(),e(at,{tmNode:i,key:i.key},null,8,[`tmNode`])):Z(a)?(S(),e(Y,{clsPrefix:n,key:i.key},null,8,[`clsPrefix`])):a.type===`group`?(S(),e(it,{clsPrefix:n,tmNode:i,parentKey:t,key:i.key},null,8,[`clsPrefix`,`tmNode`,`parentKey`])):(S(),e(Q,{clsPrefix:n,tmNode:i,parentKey:t,key:i.key,props:a.props,scrollable:r},null,8,[`clsPrefix`,`tmNode`,`parentKey`,`props`,`scrollable`]))});return S(),f(`div`,{class:M([`${n}-dropdown-menu`,r&&`${n}-dropdown-menu--scrollable`]),ref:`bodyRef`},[r?(S(),e(ae,{key:0,contentClass:`${n}-dropdown-menu__content`},{default:()=>i},1032,[`contentClass`])):(S(),f(_,{key:1},[z(()=>i)],64)),this.showArrow?(S(),f(_,{key:2},[z(()=>oe({clsPrefix:n,arrowStyle:this.arrowStyle,arrowClass:void 0,arrowWrapperClass:void 0,arrowWrapperStyle:void 0}))],64)):z(()=>null)],2)}}),ot=w(`dropdown-menu`,`
 transform-origin: var(--v-transform-origin);
 background-color: var(--n-color);
 border-radius: var(--n-border-radius);
 box-shadow: var(--n-box-shadow);
 position: relative;
 transition:
 background-color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier);
`,[x(),w(`dropdown-option`,`
 position: relative;
 `,[L(`a`,`
 text-decoration: none;
 color: inherit;
 outline: none;
 `,[L(`&::before`,`
 content: "";
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `)]),w(`dropdown-option-body`,`
 display: flex;
 cursor: pointer;
 position: relative;
 height: var(--n-option-height);
 line-height: var(--n-option-height);
 font-size: var(--n-font-size);
 color: var(--n-option-text-color);
 transition: color .3s var(--n-bezier);
 `,[L(`&::before`,`
 content: "";
 position: absolute;
 top: 0;
 bottom: 0;
 left: 4px;
 right: 4px;
 transition: background-color .3s var(--n-bezier);
 border-radius: var(--n-border-radius);
 `),k(`disabled`,[E(`pending`,`
 color: var(--n-option-text-color-hover);
 `,[R(`prefix, suffix`,`
 color: var(--n-option-text-color-hover);
 `),L(`&::before`,`background-color: var(--n-option-color-hover);`)]),E(`active`,`
 color: var(--n-option-text-color-active);
 `,[R(`prefix, suffix`,`
 color: var(--n-option-text-color-active);
 `),L(`&::before`,`background-color: var(--n-option-color-active);`)]),E(`child-active`,`
 color: var(--n-option-text-color-child-active);
 `,[R(`prefix, suffix`,`
 color: var(--n-option-text-color-child-active);
 `)])]),E(`disabled`,`
 cursor: not-allowed;
 opacity: var(--n-option-opacity-disabled);
 `),E(`group`,`
 font-size: calc(var(--n-font-size) - 1px);
 color: var(--n-group-header-text-color);
 `,[R(`prefix`,`
 width: calc(var(--n-option-prefix-width) / 2);
 `,[E(`show-icon`,`
 width: calc(var(--n-option-icon-prefix-width) / 2);
 `)])]),R(`prefix`,`
 width: var(--n-option-prefix-width);
 display: flex;
 justify-content: center;
 align-items: center;
 color: var(--n-prefix-color);
 transition: color .3s var(--n-bezier);
 z-index: 1;
 `,[E(`show-icon`,`
 width: var(--n-option-icon-prefix-width);
 `),w(`icon`,`
 font-size: var(--n-option-icon-size);
 `)]),R(`label`,`
 white-space: nowrap;
 flex: 1;
 z-index: 1;
 `),R(`suffix`,`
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
 `,[E(`has-submenu`,`
 width: var(--n-option-icon-suffix-width);
 `),w(`icon`,`
 font-size: var(--n-option-icon-size);
 `)]),w(`dropdown-menu`,`pointer-events: all;`)]),w(`dropdown-offset-container`,`
 pointer-events: none;
 position: absolute;
 left: 0;
 right: 0;
 top: -4px;
 bottom: -4px;
 `)]),w(`dropdown-divider`,`
 transition: background-color .3s var(--n-bezier);
 background-color: var(--n-divider-color);
 height: 1px;
 margin: 4px 0;
 `),w(`dropdown-menu-wrapper`,`
 transform-origin: var(--v-transform-origin);
 width: fit-content;
 `),L(`>`,[w(`scrollbar`,`
 height: inherit;
 max-height: inherit;
 `)]),k(`scrollable`,`
 padding: var(--n-padding);
 `),E(`scrollable`,[R(`content`,`
 padding: var(--n-padding);
 `)])]),st={animated:{type:Boolean,default:!0},keyboard:{type:Boolean,default:!0},size:String,inverted:Boolean,placement:{type:String,default:`bottom`},onSelect:[Function,Array],options:{type:Array,default:()=>[]},menuProps:Function,showArrow:Boolean,renderLabel:Function,renderIcon:Function,renderOption:Function,nodeProps:Function,labelField:{type:String,default:`label`},keyField:{type:String,default:`key`},childrenField:{type:String,default:`children`},value:[String,Number]},ct=Object.keys(H),lt={...H,...st,...D.props},ut=d({name:`Dropdown`,inheritAttrs:!1,props:lt,setup(e){let t=F(!1),n=tt(j(e,`show`),t),i=p(()=>{let{keyField:t,childrenField:n}=e;return ue(e.options,{getKey(e){return e[t]},getDisabled(e){return e.disabled===!0},getIgnored(e){return e.type===`divider`||e.type===`render`},getChildren(e){return e[n]}})}),a=p(()=>i.value.treeNodes),o=F(null),c=F(null),l=F(null),u=p(()=>o.value??c.value??l.value??null),d=p(()=>i.value.getPath(u.value).keyPath),f=p(()=>i.value.getPath(e.value).keyPath);U({keydown:{ArrowUp:{prevent:!0,handler:function(){E(`up`)}},ArrowRight:{prevent:!0,handler:function(){E(`right`)}},ArrowDown:{prevent:!0,handler:function(){E(`down`)}},ArrowLeft:{prevent:!0,handler:function(){E(`left`)}},Enter:{prevent:!0,handler:function(){let e=T();e?.isLeaf&&n.value&&(S(e.key,e.rawNode),C(!1))}},Escape:function(){C(!1)}}},s(()=>e.keyboard&&n.value));let{mergedClsPrefixRef:_,inlineThemeDisabled:v,mergedComponentPropsRef:y}=r(e),b=p(()=>e.size||y?.value?.Dropdown?.size||`medium`),x=D(`Dropdown`,`-dropdown`,ot,m,e,_);h(q,{labelFieldRef:j(e,`labelField`),childrenFieldRef:j(e,`childrenField`),renderLabelRef:j(e,`renderLabel`),renderIconRef:j(e,`renderIcon`),hoverKeyRef:o,keyboardKeyRef:c,lastToggledSubmenuKeyRef:l,pendingKeyPathRef:d,activeKeyPathRef:f,animatedRef:j(e,`animated`),mergedShowRef:n,nodePropsRef:j(e,`nodeProps`),renderOptionRef:j(e,`renderOption`),menuPropsRef:j(e,`menuProps`),doSelect:S,doUpdateShow:C}),P(n,t=>{!e.animated&&!t&&w()});function S(t,n){let{onSelect:r}=e;r&&g(r,t,n)}function C(n){let{"onUpdate:show":r,onUpdateShow:i}=e;r&&g(r,n),i&&g(i,n),t.value=n}function w(){o.value=null,c.value=null,l.value=null}function T(){let{value:e}=i,{value:t}=u;return!e||t===null?null:e.getNode(t)??null}function E(e){let{value:t}=u,{value:{getFirstAvailableNode:n}}=i,r=null;if(t===null){let e=n();e!==null&&(r=e.key)}else{let t=T();if(t){let n;switch(e){case`down`:n=t.getNext();break;case`up`:n=t.getPrev();break;case`right`:n=t.getChild();break;case`left`:n=t.getParent()}n&&(r=n.key)}}r!==null&&(o.value=null,c.value=r)}let O=p(()=>{let{inverted:t}=e,n=b.value,{common:{cubicBezierEaseInOut:r},self:i}=x.value,{padding:a,dividerColor:o,borderRadius:s,optionOpacityDisabled:c,[I(`optionIconSuffixWidth`,n)]:l,[I(`optionSuffixWidth`,n)]:u,[I(`optionIconPrefixWidth`,n)]:d,[I(`optionPrefixWidth`,n)]:f,[I(`fontSize`,n)]:p,[I(`optionHeight`,n)]:m,[I(`optionIconSize`,n)]:h}=i,g={"--n-bezier":r,"--n-font-size":p,"--n-padding":a,"--n-border-radius":s,"--n-option-height":m,"--n-option-prefix-width":f,"--n-option-icon-prefix-width":d,"--n-option-suffix-width":u,"--n-option-icon-suffix-width":l,"--n-option-icon-size":h,"--n-divider-color":o,"--n-option-opacity-disabled":c};return t?(g[`--n-color`]=i.colorInverted,g[`--n-option-color-hover`]=i.optionColorHoverInverted,g[`--n-option-color-active`]=i.optionColorActiveInverted,g[`--n-option-text-color`]=i.optionTextColorInverted,g[`--n-option-text-color-hover`]=i.optionTextColorHoverInverted,g[`--n-option-text-color-active`]=i.optionTextColorActiveInverted,g[`--n-option-text-color-child-active`]=i.optionTextColorChildActiveInverted,g[`--n-prefix-color`]=i.prefixColorInverted,g[`--n-suffix-color`]=i.suffixColorInverted,g[`--n-group-header-text-color`]=i.groupHeaderTextColorInverted):(g[`--n-color`]=i.color,g[`--n-option-color-hover`]=i.optionColorHover,g[`--n-option-color-active`]=i.optionColorActive,g[`--n-option-text-color`]=i.optionTextColor,g[`--n-option-text-color-hover`]=i.optionTextColorHover,g[`--n-option-text-color-active`]=i.optionTextColorActive,g[`--n-option-text-color-child-active`]=i.optionTextColorChildActive,g[`--n-prefix-color`]=i.prefixColor,g[`--n-suffix-color`]=i.suffixColor,g[`--n-group-header-text-color`]=i.groupHeaderTextColor),g}),k=v?ie(`dropdown`,p(()=>`${b.value[0]}${e.inverted?`i`:``}`),O,e):void 0;return{mergedClsPrefix:_,mergedTheme:x,mergedSize:b,tmNodes:a,mergedShow:n,handleAfterLeave:()=>{e.animated&&w()},doUpdateShow:C,cssVars:v?void 0:O,themeClass:k?.themeClass,onRender:k?.onRender}},render(){let t=(e,t,n,r,i)=>{let{mergedClsPrefix:a,menuProps:o}=this;this.onRender?.();let s=o?.(void 0,this.tmNodes.map(e=>e.rawNode))||{},c={ref:G(t),class:[e,`${a}-dropdown`,`${a}-dropdown--${this.mergedSize}-size`,this.themeClass],clsPrefix:a,tmNodes:this.tmNodes,style:[...n,this.cssVars],showArrow:this.showArrow,arrowStyle:this.arrowStyle,scrollable:this.scrollable,onMouseenter:r,onMouseleave:i};return B($,v(this.$attrs,c,s))},{mergedTheme:n}=this,r={show:this.mergedShow,theme:n.peers.Popover,themeOverrides:n.peerOverrides.Popover,internalOnAfterLeave:this.handleAfterLeave,internalRenderBody:t,onUpdateShow:this.doUpdateShow,"onUpdate:show":void 0};return S(),e(le,a(this.$props,ct,r),{_:1,trigger:A(()=>this.$slots.default?.())},16)}});export{G as n,W as r,ut as t};