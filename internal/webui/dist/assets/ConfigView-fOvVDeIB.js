import{Ar as e,Fr as t,Jr as n,Nr as r,Or as i,Pr as a,W as o,di as s,fi as c,ii as l,kr as u,mi as d,oi as f}from"./index-B-WChpzn.js";import{t as p}from"./Input-DoYCqM0i.js";import{t as m}from"./Space-2d52j7Jg.js";import{t as h}from"./Spin-Cqn-TBtD.js";import{t as g}from"./Tag-Be0QGUVH.js";import{t as _}from"./text-CwUMYzn9.js";import{n as v}from"./useConfigDraft-C3ZaURGq.js";import{i as y,n as b,t as x}from"./format-DTY8-1vO.js";var S={class:`editor-meta`},C={class:`editor-path`},w={class:`mono`},T=t({__name:`ConfigView`,setup(t){let{loading:T,content:E,document:D,dirty:O}=v();return(t,v)=>(n(),u(s(o),{class:`editor-card`,"content-style":`padding: 0;`},{default:l(()=>[i(`div`,S,[i(`div`,C,[i(`span`,{class:c([`status-dot`,{changed:s(O)}])},null,2),i(`span`,w,d(s(D)?.path||`/etc/dae/config.dae`),1),s(O)?(n(),u(s(g),{key:0,size:`small`,type:`warning`,bordered:!1},{default:l(()=>[...v[1]||=[r(`未保存`,-1)]]),_:1})):e(``,!0)]),a(s(m),{size:`small`,wrap:``},{default:l(()=>[a(s(_),{depth:`3`},{default:l(()=>[r(d(s(x)(s(D)?.size)),1)]),_:1}),a(s(_),{depth:`3`},{default:l(()=>[r(`权限 `+d(s(D)?.mode||`—`),1)]),_:1}),a(s(_),{depth:`3`},{default:l(()=>[r(`SHA `+d(s(y)(s(D)?.hash)),1)]),_:1}),a(s(_),{depth:`3`},{default:l(()=>[r(d(s(b)(s(D)?.modifiedAt)),1)]),_:1})]),_:1})]),a(s(h),{show:s(T)},{default:l(()=>[a(s(p),{value:s(E),"onUpdate:value":v[0]||=e=>f(E)?E.value=e:null,type:`textarea`,class:`config-editor`,placeholder:`global {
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