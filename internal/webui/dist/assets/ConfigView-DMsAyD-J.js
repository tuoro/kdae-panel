import{Ar as e,Fr as t,Ir as n,Lr as r,W as i,Zr as a,_i as o,ci as s,gi as c,jr as l,kr as u,ui as d,yi as f}from"./index-YDnLTFal.js";import{i as p,t as m}from"./Input-D2709IHn.js";import{n as h,t as g}from"./text-B1B1R3kW.js";import{t as _}from"./Spin-C7AORhsV.js";import{n as v}from"./useConfigDraft-BTkMre_Y.js";import{n as y,o as b,t as x}from"./format-gc9NRBr1.js";var S={class:`editor-meta`},C={class:`editor-path`},w={class:`mono`},T=r({__name:`ConfigView`,setup(r){let{loading:T,content:E,document:D,dirty:O}=v();return(r,v)=>(a(),e(c(i),{class:`editor-card`,"content-style":`padding: 0;`},{default:s(()=>[u(`div`,S,[u(`div`,C,[u(`span`,{class:o([`status-dot`,{changed:c(O)}])},null,2),u(`span`,w,f(c(D)?.path||`/etc/dae/config.dae`),1),c(O)?(a(),e(c(p),{key:0,size:`small`,type:`warning`,bordered:!1},{default:s(()=>[...v[1]||=[t(`未保存`,-1)]]),_:1})):l(``,!0)]),n(c(h),{size:`small`,wrap:``},{default:s(()=>[n(c(g),{depth:`3`},{default:s(()=>[t(f(c(x)(c(D)?.size)),1)]),_:1}),n(c(g),{depth:`3`},{default:s(()=>[t(`权限 `+f(c(D)?.mode||`—`),1)]),_:1}),n(c(g),{depth:`3`},{default:s(()=>[t(`SHA `+f(c(b)(c(D)?.hash)),1)]),_:1}),n(c(g),{depth:`3`},{default:s(()=>[t(f(c(y)(c(D)?.modifiedAt)),1)]),_:1})]),_:1})]),n(c(_),{show:c(T)},{default:s(()=>[n(c(m),{value:c(E),"onUpdate:value":v[0]||=e=>d(E)?E.value=e:null,type:`textarea`,class:`config-editor`,placeholder:`global {
  ...
}

dns {
  upstream {
    ...
  }
}

routing {
  fallback: direct
}`,autosize:!1,rows:30,spellcheck:`false`},null,8,[`value`])]),_:1},8,[`show`])]),_:1}))}});export{T as default};