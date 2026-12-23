const p=(n,s)=>n?n.split(`
`).map(l=>{const c=/[가-힣]/.test(l),g=c?8:12,a=c?l:l.replace(/(^|\s)([Aa]) (?=\S)/g,"$1$2 "),t=a.split(" ");let e=t.length-1,i=t[e]||"";for(;e>0&&t.length-e<3&&i.length<g;){const o=`${t[e-1]} ${i}`;if(o.length>(/[가-힣]/.test(o)?16:22))break;e-=1,i=o}return e===t.length-1?r(a):r([...t.slice(0,e),t.slice(e).join(" ")].join(" "))}).join(`
`):"",r=n=>(n||"").replace(/[^\s<>]*\S·[^\s<>]*/g,s=>s.replace(/·/g,s.length<=12?"⁠·⁠":"⁠·")),h=n=>n.replace(/>([^<]+)</g,(s,l)=>`>${r(l)}<`);export{h as a,r as k,p as t};
