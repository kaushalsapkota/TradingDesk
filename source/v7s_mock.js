(()=>{
window.__store=window.__store||(()=>{try{return JSON.parse(window.name||"{}");}catch{return {};}})();
const keep=()=>{try{window.name=JSON.stringify(window.__store);}catch{}};
window.__saves=[];window.__deleted=[];
const DELAY=window.__dbDelay||30;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const snap=p=>{const v=window.__store[p];return {id:p.split("/").pop(),exists:!!v,data:()=>v?JSON.parse(JSON.stringify(v)):undefined,metadata:{fromCache:false,hasPendingWrites:false}};};
const mkDoc=p=>({id:p.split("/").pop(),path:p,
 get:async()=>{await wait(window.__hang?1e9:DELAY);return snap(p);},
 set:async d=>{await wait(window.__hang?1e9:DELAY);if(window.__failSet)throw {code:"unavailable",message:"offline"};window.__store[p]=JSON.parse(JSON.stringify(d));keep();},
 update:async d=>{window.__store[p]={...(window.__store[p]||{}),...d};keep();},
 delete:async()=>{await wait(DELAY);delete window.__store[p];window.__deleted.push(p);keep();},
 onSnapshot:(cb)=>{setTimeout(()=>cb(snap(p)),10);return ()=>{};},
 collection:sub=>mkCol(p+"/"+sub)});
const mkCol=c=>({path:c,doc:id=>mkDoc(c+"/"+id),
 get:async()=>{await wait(DELAY);const docs=Object.keys(window.__store).filter(k=>k.startsWith(c+"/")&&k.slice(c.length+1).indexOf("/")<0).map(snap);return {docs,size:docs.length,empty:!docs.length,metadata:{fromCache:false}};}});
const db={doc:mkDoc,collection:mkCol};
const SIGNED=!window.__signedOut;
const user={id:async()=>SIGNED?"u_test":null,canEdit:async()=>false,isOwner:async()=>true,me:async()=>({id:SIGNED?"u_test":null,name:"",avatarUrl:"",color:"#c6a66a",email:null,isOwner:true,canEdit:true})};
const downloads={save:async r=>{window.__dl={filename:r.filename,data:String(r.data)};return {status:"saved"};}};
window.claude={use:async n=>{if(window.__noCaps)return null;if(n==="db")return db;if(n==="user")return user;if(n==="downloads")return window.__noDl?null:downloads;return null;}};
})();
