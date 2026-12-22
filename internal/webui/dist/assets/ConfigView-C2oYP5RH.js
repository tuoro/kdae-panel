import{Ar as e,Fr as t,G as n,Ir as r,Lr as i,Mr as a,Xr as o,ci as s,gi as c,jr as l,mi as u,oi as d,pi as f}from"./index-Dlxb3G16.js";import{t as p}from"./Input-3JeCkv7M.js";import{t as m}from"./Space-C0F-9s9P.js";import{t as h}from"./Spin-DurNl-iH.js";import{t as g}from"./Tag-g7gY1EWK.js";import{t as _}from"./text-BoJrgEiE.js";import{n as v}from"./useConfigDraft-3sX_F4Mj.js";import{i as y,n as b,t as x}from"./format-DTY8-1vO.js";var S={class:`editor-meta`},C={class:`editor-path`},w={class:`mono`},T=i({__name:`ConfigView`,setup(i){let{loading:T,content:E,document:D,dirty:O}=v();return(i,v)=>(o(),l(f(n),{class:`editor-card`,"content-style":`padding: 0;`},{default:d(()=>[e(`div`,S,[e(`div`,C,[e(`span`,{class:u([`status-dot`,{changed:f(O)}])},null,2),e(`span`,w,c(f(D)?.path||`/etc/dae/config.dae`),1),f(O)?(o(),l(f(g),{key:0,size:`small`,type:`warning`,bordered:!1},{default:d(()=>[...v[1]||=[t(`未保存`,-1)]]),_:1})):a(``,!0)]),r(f(m),{size:`small`,wrap:``},{default:d(()=>[r(f(_),{depth:`3`},{default:d(()=>[t(c(f(x)(f(D)?.size)),1)]),_:1}),r(f(_),{depth:`3`},{default:d(()=>[t(`权限 `+c(f(D)?.mode||`—`),1)]),_:1}),r(f(_),{depth:`3`},{default:d(()=>[t(`SHA `+c(f(y)(f(D)?.hash)),1)]),_:1}),r(f(_),{depth:`3`},{default:d(()=>[t(c(f(b)(f(D)?.modifiedAt)),1)]),_:1})]),_:1})]),r(f(h),{show:f(T)},{default:d(()=>[r(f(p),{value:f(E),"onUpdate:value":v[0]||=e=>s(E)?E.value=e:null,type:`textarea`,class:`config-editor`,placeholder:`global {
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