import{An as e,Ar as t,Dn as n,Dr as r,Gt as i,It as a,Jt as o,Lr as s,Mr as c,Mt as l,Pr as u,Qr as d,Rr as f,Sn as p,U as m,Vr as h,Vt as g,Zr as _,_r as v,at as y,cn as b,di as x,dr as S,fi as C,fr as w,hi as T,hr as E,in as D,it as O,jr as k,mr as A,rn as j,st as M,vn as N,vr as P,yn as F,yr as I}from"./index-6tnULBUj.js";import{t as L}from"./use-merged-state-5lhVmT7a.js";var R=()=>(()=>{let e=N(`75be776d8875fa17`);return e[0]||=k(`svg`,{viewBox:`0 0 64 64`,class:`check-icon`},[k(`path`,{d:`M50.42,16.76L22.34,39.45l-8.1-11.46c-1.12-1.58-3.3-1.96-4.88-0.84c-1.58,1.12-1.95,3.3-0.84,4.88l10.26,14.51  c0.56,0.79,1.42,1.31,2.38,1.45c0.16,0.02,0.32,0.03,0.48,0.03c0.8,0,1.57-0.27,2.2-0.78l30.99-25.03c1.5-1.21,1.74-3.42,0.52-4.92  C54.13,15.78,51.93,15.55,50.42,16.76z`})],-1)})(),z=()=>(()=>{let e=N(`c6eed899356c8404`);return e[0]||=k(`svg`,{viewBox:`0 0 100 100`,class:`line-icon`},[k(`path`,{d:`M80.2,55.5H21.4c-2.8,0-5.1-2.5-5.1-5.5l0,0c0-3,2.3-5.5,5.1-5.5h58.7c2.8,0,5.1,2.5,5.1,5.5l0,0C85.2,53.1,82.9,55.5,80.2,55.5z`})],-1)})(),B=S([w(`checkbox`,`
 font-size: var(--n-font-size);
 outline: none;
 cursor: pointer;
 display: inline-flex;
 flex-wrap: nowrap;
 align-items: flex-start;
 word-break: break-word;
 line-height: var(--n-size);
 --n-merged-color-table: var(--n-color-table);
 `,[E(`show-label`,`line-height: var(--n-label-line-height);`),S(`&:hover`,[w(`checkbox-box`,[A(`border`,`border: var(--n-border-checked);`)])]),S(`&:focus:not(:active)`,[w(`checkbox-box`,[A(`border`,`
 border: var(--n-border-focus);
 box-shadow: var(--n-box-shadow-focus);
 `)])]),E(`inside-table`,[w(`checkbox-box`,`
 background-color: var(--n-merged-color-table);
 `)]),E(`checked`,[w(`checkbox-box`,`
 background-color: var(--n-color-checked);
 `,[w(`checkbox-icon`,[S(`.check-icon`,`
 opacity: 1;
 transform: scale(1);
 `)])])]),E(`indeterminate`,[w(`checkbox-box`,[w(`checkbox-icon`,[S(`.check-icon`,`
 opacity: 0;
 transform: scale(.5);
 `),S(`.line-icon`,`
 opacity: 1;
 transform: scale(1);
 `)])])]),E(`checked, indeterminate`,[S(`&:focus:not(:active)`,[w(`checkbox-box`,[A(`border`,`
 border: var(--n-border-checked);
 box-shadow: var(--n-box-shadow-focus);
 `)])]),w(`checkbox-box`,`
 background-color: var(--n-color-checked);
 border-left: 0;
 border-top: 0;
 `,[A(`border`,{border:`var(--n-border-checked)`})])]),E(`disabled`,{cursor:`not-allowed`},[E(`checked`,[w(`checkbox-box`,`
 background-color: var(--n-color-disabled-checked);
 `,[A(`border`,{border:`var(--n-border-disabled-checked)`}),w(`checkbox-icon`,[S(`.check-icon, .line-icon`,{fill:`var(--n-check-mark-color-disabled-checked)`})])])]),w(`checkbox-box`,`
 background-color: var(--n-color-disabled);
 `,[A(`border`,`
 border: var(--n-border-disabled);
 `),w(`checkbox-icon`,[S(`.check-icon, .line-icon`,`
 fill: var(--n-check-mark-color-disabled);
 `)])]),A(`label`,`
 color: var(--n-text-color-disabled);
 `)]),w(`checkbox-box-wrapper`,`
 position: relative;
 width: var(--n-size);
 flex-shrink: 0;
 flex-grow: 0;
 user-select: none;
 -webkit-user-select: none;
 `),w(`checkbox-box`,`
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
 `,[A(`border`,`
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
 `),w(`checkbox-icon`,`
 display: flex;
 align-items: center;
 justify-content: center;
 position: absolute;
 left: 1px;
 right: 1px;
 top: 1px;
 bottom: 1px;
 `,[S(`.check-icon, .line-icon`,`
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
 `),O({left:`1px`,top:`1px`})])]),A(`label`,`
 color: var(--n-text-color);
 transition: color .3s var(--n-bezier);
 user-select: none;
 -webkit-user-select: none;
 padding: var(--n-label-padding);
 font-weight: var(--n-label-font-weight);
 `,[S(`&:empty`,{display:`none`})])]),P(w(`checkbox`,`
 --n-merged-color-table: var(--n-color-table-modal);
 `)),I(w(`checkbox`,`
 --n-merged-color-table: var(--n-color-table-popover);
 `))]),V=[`id`],H=[`tabindex`,`aria-checked`,`aria-labelledby`,`onKeyup`,`onKeydown`,`onClick`],U={...j.props,size:String,checked:{type:[Boolean,String,Number],default:void 0},defaultChecked:{type:[Boolean,String,Number],default:!1},value:[String,Number],disabled:{type:Boolean,default:void 0},indeterminate:Boolean,label:String,focusable:{type:Boolean,default:!0},checkedValue:{type:[Boolean,String,Number],default:!0},uncheckedValue:{type:[Boolean,String,Number],default:!1},"onUpdate:checked":[Function,Array],onUpdateChecked:[Function,Array],privateInsideTable:Boolean,onChange:[Function,Array]},W=f({name:`Checkbox`,props:U,setup(e){let r=h(G,null),a=x(null),{mergedClsPrefixRef:o,inlineThemeDisabled:s,mergedRtlRef:c,mergedComponentPropsRef:u}=n(e),d=x(e.defaultChecked),f=C(e,`checked`),p=L(f,d),_=i(()=>{if(r){let t=r.valueSetRef.value;return t&&e.value!==void 0?t.has(e.value):!1}return p.value===e.checkedValue}),y=M(e,{mergedSize(t){let{size:n}=e;if(n!==void 0)return n;if(r){let{value:e}=r.mergedSizeRef;if(e!==void 0)return e}if(t){let{mergedSize:e}=t;if(e!==void 0)return e.value}return u?.value?.Checkbox?.size||`medium`},mergedDisabled(t){let{disabled:n}=e;if(n!==void 0)return n;if(r){if(r.disabledRef.value)return!0;let{maxRef:{value:e},checkedCountRef:t}=r;if(e!==void 0&&t.value>=e&&!_.value)return!0;let{minRef:{value:n}}=r;if(n!==void 0&&t.value<=n&&_.value)return!0}return t?t.disabled.value:!1}}),{mergedDisabledRef:S,mergedSizeRef:w}=y,T=j(`Checkbox`,`-checkbox`,B,m,e,o);function E(t){if(r&&e.value!==void 0)r.toggleCheckbox(!_.value,e.value);else{let{onChange:n,"onUpdate:checked":r,onUpdateChecked:i}=e,{nTriggerFormInput:a,nTriggerFormChange:o}=y,s=_.value?e.uncheckedValue:e.checkedValue;r&&g(r,s,t),i&&g(i,s,t),n&&g(n,s,t),a(),o(),d.value=s}}let O={focus:()=>{a.value?.focus()},blur:()=>{a.value?.blur()}},k=l(`Checkbox`,c,o),A=t(()=>{let{value:e}=w,{common:{cubicBezierEaseInOut:t},self:{borderRadius:n,color:r,colorChecked:i,colorDisabled:a,colorTableHeader:o,colorTableHeaderModal:s,colorTableHeaderPopover:c,checkMarkColor:l,checkMarkColorDisabled:u,border:d,borderFocus:f,borderDisabled:p,borderChecked:m,boxShadowFocus:h,textColor:g,textColorDisabled:_,checkMarkColorDisabledChecked:y,colorDisabledChecked:b,borderDisabledChecked:x,labelPadding:S,labelLineHeight:C,labelFontWeight:E,[v(`fontSize`,e)]:D,[v(`size`,e)]:O}}=T.value;return{"--n-label-line-height":C,"--n-label-font-weight":E,"--n-size":O,"--n-bezier":t,"--n-border-radius":n,"--n-border":d,"--n-border-checked":m,"--n-border-focus":f,"--n-border-disabled":p,"--n-border-disabled-checked":x,"--n-box-shadow-focus":h,"--n-color":r,"--n-color-checked":i,"--n-color-table":o,"--n-color-table-modal":s,"--n-color-table-popover":c,"--n-color-disabled":a,"--n-color-disabled-checked":b,"--n-text-color":g,"--n-text-color-disabled":_,"--n-check-mark-color":l,"--n-check-mark-color-disabled":u,"--n-check-mark-color-disabled-checked":y,"--n-font-size":D,"--n-label-padding":S}}),N=s?D(`checkbox`,t(()=>w.value[0]),A,e):void 0;return Object.assign(y,O,{rtlEnabled:k,selfRef:a,mergedClsPrefix:o,mergedDisabled:S,renderedChecked:_,mergedTheme:T,labelId:b(),handleClick:function(e){S.value||E(e)},handleKeyUp:function(e){if(!S.value)switch(e.key){case` `:case`Enter`:E(e)}},handleKeyDown:function(e){e.key===` `&&e.preventDefault()},cssVars:s?void 0:A,themeClass:N?.themeClass,onRender:N?.onRender})},render(){let{$slots:e,renderedChecked:t,mergedDisabled:n,indeterminate:r,privateInsideTable:i,cssVars:c,labelId:l,label:d,mergedClsPrefix:f,focusable:m,handleKeyUp:h,handleKeyDown:g,handleClick:v}=this;this.onRender?.();let b=a(e.default,e=>d||e?(_(),u(`span`,{key:1,class:F(`${f}-checkbox__label`),id:l},[p(()=>d||e)],10,V)):null);return(()=>{let e=N(`70be6e74cd27cb50`);return _(),u(`div`,{ref:`selfRef`,class:F([`${f}-checkbox`,this.themeClass,this.rtlEnabled&&`${f}-checkbox--rtl`,t&&`${f}-checkbox--checked`,n&&`${f}-checkbox--disabled`,r&&`${f}-checkbox--indeterminate`,i&&`${f}-checkbox--inside-table`,b&&`${f}-checkbox--show-label`]),tabindex:n||!m?void 0:0,role:`checkbox`,"aria-checked":r?`mixed`:t,"aria-labelledby":l,style:T(c),onKeyup:h,onKeydown:g,onClick:v,onMousedown:e[0]||=()=>{o(`selectstart`,window,e=>{e.preventDefault()},{once:!0})}},[k(`div`,{class:F(`${f}-checkbox-box-wrapper`)},[e[1]||=p(`\xA0`,-1),k(`div`,{class:F(`${f}-checkbox-box`)},[s(y,null,{default:()=>this.indeterminate?(_(),u(`div`,{key:`indeterminate`,class:F(`${f}-checkbox-icon`)},[p(()=>z())],2)):(_(),u(`div`,{key:`check`,class:F(`${f}-checkbox-icon`)},[p(()=>R())],2))},1024),k(`div`,{class:F(`${f}-checkbox-box__border`)},null,2)],2)],2),p(()=>b)],46,H)})()}}),G=e(`n-checkbox-group`),K=f({name:`CheckboxGroup`,props:{min:Number,max:Number,size:String,options:Array,labelField:{type:String,default:`label`},valueField:{type:String,default:`value`},value:Array,defaultValue:{type:Array,default:null},disabled:{type:Boolean,default:void 0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],onChange:[Function,Array]},setup(e){let{mergedClsPrefixRef:r}=n(e),i=M(e),{mergedSizeRef:a,mergedDisabledRef:o}=i,s=x(e.defaultValue),c=t(()=>e.value),l=L(c,s),u=t(()=>l.value?.length||0),f=t(()=>Array.isArray(l.value)?new Set(l.value):new Set);return d(G,{checkedCountRef:u,maxRef:C(e,`max`),minRef:C(e,`min`),valueSetRef:f,disabledRef:o,mergedSizeRef:a,toggleCheckbox:function(t,n){let{nTriggerFormInput:r,nTriggerFormChange:a}=i,{onChange:o,"onUpdate:value":c,onUpdateValue:u}=e;if(Array.isArray(l.value)){let e=Array.from(l.value),i=e.findIndex(e=>e===n);t?~i||(e.push(n),u&&g(u,e,{actionType:`check`,value:n}),c&&g(c,e,{actionType:`check`,value:n}),r(),a(),s.value=e,o&&g(o,e)):~i&&(e.splice(i,1),u&&g(u,e,{actionType:`uncheck`,value:n}),c&&g(c,e,{actionType:`uncheck`,value:n}),o&&g(o,e),s.value=e,r(),a())}else t?(u&&g(u,[n],{actionType:`check`,value:n}),c&&g(c,[n],{actionType:`check`,value:n}),o&&g(o,[n]),s.value=[n],r(),a()):(u&&g(u,[],{actionType:`uncheck`,value:n}),c&&g(c,[],{actionType:`uncheck`,value:n}),o&&g(o,[]),s.value=[],r(),a())}}),{mergedClsPrefix:r}},render(){let{options:e,labelField:t,valueField:n}=this.$props;return _(),u(`div`,{class:F(`${this.mergedClsPrefix}-checkbox-group`),role:`group`},[e?(_(),u(r,{key:0},[p(()=>e.map(e=>{let r=e[n];return _(),c(W,{key:r,value:r,disabled:e.disabled,label:e[t]},null,8,[`value`,`disabled`,`label`])}))],64)):(_(),u(r,{key:1},[p(()=>this.$slots.default?.())],64))],2)}});export{W as n,K as t};