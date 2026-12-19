import{Ar as e,At as t,Fr as n,Ir as r,Kt as i,Mr as a,On as o,Or as s,Pt as c,Tn as l,Tr as u,Ut as d,V as f,Xr as p,Yr as m,_n as h,_r as g,at as _,bn as v,fr as y,gn as b,gr as x,hr as S,kr as C,li as w,lr as T,nn as E,nt as D,on as O,pi as k,pr as A,rt as j,tn as M,ui as N,ur as P,zr as F,zt as I}from"./index-Cxz0VP9P.js";import{t as L}from"./use-merged-state-BBANQ05_.js";var R=()=>(()=>{let e=b(`75be776d8875fa17`);return e[0]||=C(`svg`,{viewBox:`0 0 64 64`,class:`check-icon`},[C(`path`,{d:`M50.42,16.76L22.34,39.45l-8.1-11.46c-1.12-1.58-3.3-1.96-4.88-0.84c-1.58,1.12-1.95,3.3-0.84,4.88l10.26,14.51  c0.56,0.79,1.42,1.31,2.38,1.45c0.16,0.02,0.32,0.03,0.48,0.03c0.8,0,1.57-0.27,2.2-0.78l30.99-25.03c1.5-1.21,1.74-3.42,0.52-4.92  C54.13,15.78,51.93,15.55,50.42,16.76z`})],-1)})(),z=()=>(()=>{let e=b(`c6eed899356c8404`);return e[0]||=C(`svg`,{viewBox:`0 0 100 100`,class:`line-icon`},[C(`path`,{d:`M80.2,55.5H21.4c-2.8,0-5.1-2.5-5.1-5.5l0,0c0-3,2.3-5.5,5.1-5.5h58.7c2.8,0,5.1,2.5,5.1,5.5l0,0C85.2,53.1,82.9,55.5,80.2,55.5z`})],-1)})(),B=T([P(`checkbox`,`
 font-size: var(--n-font-size);
 outline: none;
 cursor: pointer;
 display: inline-flex;
 flex-wrap: nowrap;
 align-items: flex-start;
 word-break: break-word;
 line-height: var(--n-size);
 --n-merged-color-table: var(--n-color-table);
 `,[A(`show-label`,`line-height: var(--n-label-line-height);`),T(`&:hover`,[P(`checkbox-box`,[y(`border`,`border: var(--n-border-checked);`)])]),T(`&:focus:not(:active)`,[P(`checkbox-box`,[y(`border`,`
 border: var(--n-border-focus);
 box-shadow: var(--n-box-shadow-focus);
 `)])]),A(`inside-table`,[P(`checkbox-box`,`
 background-color: var(--n-merged-color-table);
 `)]),A(`checked`,[P(`checkbox-box`,`
 background-color: var(--n-color-checked);
 `,[P(`checkbox-icon`,[T(`.check-icon`,`
 opacity: 1;
 transform: scale(1);
 `)])])]),A(`indeterminate`,[P(`checkbox-box`,[P(`checkbox-icon`,[T(`.check-icon`,`
 opacity: 0;
 transform: scale(.5);
 `),T(`.line-icon`,`
 opacity: 1;
 transform: scale(1);
 `)])])]),A(`checked, indeterminate`,[T(`&:focus:not(:active)`,[P(`checkbox-box`,[y(`border`,`
 border: var(--n-border-checked);
 box-shadow: var(--n-box-shadow-focus);
 `)])]),P(`checkbox-box`,`
 background-color: var(--n-color-checked);
 border-left: 0;
 border-top: 0;
 `,[y(`border`,{border:`var(--n-border-checked)`})])]),A(`disabled`,{cursor:`not-allowed`},[A(`checked`,[P(`checkbox-box`,`
 background-color: var(--n-color-disabled-checked);
 `,[y(`border`,{border:`var(--n-border-disabled-checked)`}),P(`checkbox-icon`,[T(`.check-icon, .line-icon`,{fill:`var(--n-check-mark-color-disabled-checked)`})])])]),P(`checkbox-box`,`
 background-color: var(--n-color-disabled);
 `,[y(`border`,`
 border: var(--n-border-disabled);
 `),P(`checkbox-icon`,[T(`.check-icon, .line-icon`,`
 fill: var(--n-check-mark-color-disabled);
 `)])]),y(`label`,`
 color: var(--n-text-color-disabled);
 `)]),P(`checkbox-box-wrapper`,`
 position: relative;
 width: var(--n-size);
 flex-shrink: 0;
 flex-grow: 0;
 user-select: none;
 -webkit-user-select: none;
 `),P(`checkbox-box`,`
 position: absolute;
 left: 0;
 top: 50%;
 transform: translateY(-50%);
 height: var(--n-size);
 width: var(--n-size);
 display: inline-block;
 box-sizing: border-box;
 border-radius: var(--n-border-radius);
 background-color: var(--n-color);
 transition: background-color 0.3s var(--n-bezier);
 `,[y(`border`,`
 transition:
 border-color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier);
 border-radius: inherit;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 border: var(--n-border);
 `),P(`checkbox-icon`,`
 display: flex;
 align-items: center;
 justify-content: center;
 position: absolute;
 left: 1px;
 right: 1px;
 top: 1px;
 bottom: 1px;
 `,[T(`.check-icon, .line-icon`,`
 width: 100%;
 fill: var(--n-check-mark-color);
 opacity: 0;
 transform: scale(0.5);
 transform-origin: center;
 transition:
 fill 0.3s var(--n-bezier),
 transform 0.3s var(--n-bezier),
 opacity 0.3s var(--n-bezier),
 border-color 0.3s var(--n-bezier);
 `),D({left:`1px`,top:`1px`})])]),y(`label`,`
 color: var(--n-text-color);
 transition: color .3s var(--n-bezier);
 user-select: none;
 -webkit-user-select: none;
 padding: var(--n-label-padding);
 font-weight: var(--n-label-font-weight);
 `,[T(`&:empty`,{display:`none`})])]),x(P(`checkbox`,`
 --n-merged-color-table: var(--n-color-table-modal);
 `)),g(P(`checkbox`,`
 --n-merged-color-table: var(--n-color-table-popover);
 `))]),V=[`id`],H=[`tabindex`,`aria-checked`,`aria-labelledby`,`onKeyup`,`onKeydown`,`onClick`],U={...M.props,size:String,checked:{type:[Boolean,String,Number],default:void 0},defaultChecked:{type:[Boolean,String,Number],default:!1},value:[String,Number],disabled:{type:Boolean,default:void 0},indeterminate:Boolean,label:String,focusable:{type:Boolean,default:!0},checkedValue:{type:[Boolean,String,Number],default:!0},uncheckedValue:{type:[Boolean,String,Number],default:!1},"onUpdate:checked":[Function,Array],onUpdateChecked:[Function,Array],privateInsideTable:Boolean,onChange:[Function,Array]},W=r({name:`Checkbox`,props:U,setup(e){let n=F(G,null),r=w(null),{mergedClsPrefixRef:i,inlineThemeDisabled:a,mergedRtlRef:o,mergedComponentPropsRef:c}=l(e),u=w(e.defaultChecked),p=N(e,`checked`),m=L(p,u),h=d(()=>{if(n){let t=n.valueSetRef.value;return t&&e.value!==void 0?t.has(e.value):!1}return m.value===e.checkedValue}),g=_(e,{mergedSize(t){let{size:r}=e;if(r!==void 0)return r;if(n){let{value:e}=n.mergedSizeRef;if(e!==void 0)return e}if(t){let{mergedSize:e}=t;if(e!==void 0)return e.value}return c?.value?.Checkbox?.size||`medium`},mergedDisabled(t){let{disabled:r}=e;if(r!==void 0)return r;if(n){if(n.disabledRef.value)return!0;let{maxRef:{value:e},checkedCountRef:t}=n;if(e!==void 0&&t.value>=e&&!h.value)return!0;let{minRef:{value:r}}=n;if(r!==void 0&&t.value<=r&&h.value)return!0}return t?t.disabled.value:!1}}),{mergedDisabledRef:v,mergedSizeRef:y}=g,b=M(`Checkbox`,`-checkbox`,B,f,e,i);function x(t){if(n&&e.value!==void 0)n.toggleCheckbox(!h.value,e.value);else{let{onChange:n,"onUpdate:checked":r,onUpdateChecked:i}=e,{nTriggerFormInput:a,nTriggerFormChange:o}=g,s=h.value?e.uncheckedValue:e.checkedValue;r&&I(r,s,t),i&&I(i,s,t),n&&I(n,s,t),a(),o(),u.value=s}}let C={focus:()=>{r.value?.focus()},blur:()=>{r.value?.blur()}},T=t(`Checkbox`,o,i),D=s(()=>{let{value:e}=y,{common:{cubicBezierEaseInOut:t},self:{borderRadius:n,color:r,colorChecked:i,colorDisabled:a,colorTableHeader:o,colorTableHeaderModal:s,colorTableHeaderPopover:c,checkMarkColor:l,checkMarkColorDisabled:u,border:d,borderFocus:f,borderDisabled:p,borderChecked:m,boxShadowFocus:h,textColor:g,textColorDisabled:_,checkMarkColorDisabledChecked:v,colorDisabledChecked:x,borderDisabledChecked:C,labelPadding:w,labelLineHeight:T,labelFontWeight:E,[S(`fontSize`,e)]:D,[S(`size`,e)]:O}}=b.value;return{"--n-label-line-height":T,"--n-label-font-weight":E,"--n-size":O,"--n-bezier":t,"--n-border-radius":n,"--n-border":d,"--n-border-checked":m,"--n-border-focus":f,"--n-border-disabled":p,"--n-border-disabled-checked":C,"--n-box-shadow-focus":h,"--n-color":r,"--n-color-checked":i,"--n-color-table":o,"--n-color-table-modal":s,"--n-color-table-popover":c,"--n-color-disabled":a,"--n-color-disabled-checked":x,"--n-text-color":g,"--n-text-color-disabled":_,"--n-check-mark-color":l,"--n-check-mark-color-disabled":u,"--n-check-mark-color-disabled-checked":v,"--n-font-size":D,"--n-label-padding":w}}),k=a?E(`checkbox`,s(()=>y.value[0]),D,e):void 0;return Object.assign(g,C,{rtlEnabled:T,selfRef:r,mergedClsPrefix:i,mergedDisabled:v,renderedChecked:h,mergedTheme:b,labelId:O(),handleClick:function(e){v.value||x(e)},handleKeyUp:function(e){if(!v.value)switch(e.key){case` `:case`Enter`:x(e)}},handleKeyDown:function(e){e.key===` `&&e.preventDefault()},cssVars:a?void 0:D,themeClass:k?.themeClass,onRender:k?.onRender})},render(){let{$slots:e,renderedChecked:t,mergedDisabled:r,indeterminate:o,privateInsideTable:s,cssVars:l,labelId:u,label:d,mergedClsPrefix:f,focusable:p,handleKeyUp:g,handleKeyDown:_,handleClick:y}=this;this.onRender?.();let x=c(e.default,e=>d||e?(m(),a(`span`,{key:1,class:h(`${f}-checkbox__label`),id:u},[v(()=>d||e)],10,V)):null);return(()=>{let e=b(`70be6e74cd27cb50`);return m(),a(`div`,{ref:`selfRef`,class:h([`${f}-checkbox`,this.themeClass,this.rtlEnabled&&`${f}-checkbox--rtl`,t&&`${f}-checkbox--checked`,r&&`${f}-checkbox--disabled`,o&&`${f}-checkbox--indeterminate`,s&&`${f}-checkbox--inside-table`,x&&`${f}-checkbox--show-label`]),tabindex:r||!p?void 0:0,role:`checkbox`,"aria-checked":o?`mixed`:t,"aria-labelledby":u,style:k(l),onKeyup:g,onKeydown:_,onClick:y,onMousedown:e[0]||=()=>{i(`selectstart`,window,e=>{e.preventDefault()},{once:!0})}},[C(`div`,{class:h(`${f}-checkbox-box-wrapper`)},[e[1]||=v(`\xA0`,-1),C(`div`,{class:h(`${f}-checkbox-box`)},[n(j,null,{default:()=>this.indeterminate?(m(),a(`div`,{key:`indeterminate`,class:h(`${f}-checkbox-icon`)},[v(()=>z())],2)):(m(),a(`div`,{key:`check`,class:h(`${f}-checkbox-icon`)},[v(()=>R())],2))},1024),C(`div`,{class:h(`${f}-checkbox-box__border`)},null,2)],2)],2),v(()=>x)],46,H)})()}}),G=o(`n-checkbox-group`),K=r({name:`CheckboxGroup`,props:{min:Number,max:Number,size:String,options:Array,labelField:{type:String,default:`label`},valueField:{type:String,default:`value`},value:Array,defaultValue:{type:Array,default:null},disabled:{type:Boolean,default:void 0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],onChange:[Function,Array]},setup(e){let{mergedClsPrefixRef:t}=l(e),n=_(e),{mergedSizeRef:r,mergedDisabledRef:i}=n,a=w(e.defaultValue),o=s(()=>e.value),c=L(o,a),u=s(()=>c.value?.length||0),d=s(()=>Array.isArray(c.value)?new Set(c.value):new Set);return p(G,{checkedCountRef:u,maxRef:N(e,`max`),minRef:N(e,`min`),valueSetRef:d,disabledRef:i,mergedSizeRef:r,toggleCheckbox:function(t,r){let{nTriggerFormInput:i,nTriggerFormChange:o}=n,{onChange:s,"onUpdate:value":l,onUpdateValue:u}=e;if(Array.isArray(c.value)){let e=Array.from(c.value),n=e.findIndex(e=>e===r);t?~n||(e.push(r),u&&I(u,e,{actionType:`check`,value:r}),l&&I(l,e,{actionType:`check`,value:r}),i(),o(),a.value=e,s&&I(s,e)):~n&&(e.splice(n,1),u&&I(u,e,{actionType:`uncheck`,value:r}),l&&I(l,e,{actionType:`uncheck`,value:r}),s&&I(s,e),a.value=e,i(),o())}else t?(u&&I(u,[r],{actionType:`check`,value:r}),l&&I(l,[r],{actionType:`check`,value:r}),s&&I(s,[r]),a.value=[r],i(),o()):(u&&I(u,[],{actionType:`uncheck`,value:r}),l&&I(l,[],{actionType:`uncheck`,value:r}),s&&I(s,[]),a.value=[],i(),o())}}),{mergedClsPrefix:t}},render(){let{options:t,labelField:n,valueField:r}=this.$props;return m(),a(`div`,{class:h(`${this.mergedClsPrefix}-checkbox-group`),role:`group`},[t?(m(),a(u,{key:0},[v(()=>t.map(t=>{let i=t[r];return m(),e(W,{key:i,value:i,disabled:t.disabled,label:t[n]},null,8,[`value`,`disabled`,`label`])}))],64)):(m(),a(u,{key:1},[v(()=>this.$slots.default?.())],64))],2)}});export{W as n,K as t};