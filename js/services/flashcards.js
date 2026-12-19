import { newCollection, validateCollection } from '../core/flashcards.js';
// Large binary attachments never enter IKRA's legacy localStorage state.
const DB='ikra-flashcards-v1';
const request = req => new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
function complete(tx){return new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('Storage transaction cancelled'));tx.onerror=()=>{};});}
export function makeFlashcardRepository(indexedDB=globalThis.indexedDB){
  let dbPromise;
  function open(){
    if(!indexedDB)return Promise.reject(Error('IndexedDB is not available'));
    if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
      const req=indexedDB.open(DB,1);
      req.onupgradeneeded=()=>{const db=req.result;db.createObjectStore('collection');db.createObjectStore('media');};
      req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{db.close();dbPromise=null;};resolve(db);};
      req.onerror=()=>{dbPromise=null;reject(req.error);};req.onblocked=()=>{dbPromise=null;reject(Error('Close other IKRA tabs and try again'));};
    });
    return dbPromise;
  }
  return {
    async read(){const db=await open(),tx=db.transaction('collection','readonly');return (await request(tx.objectStore('collection').get('current')))||newCollection();},
    async media(id){const db=await open();return request(db.transaction('media').objectStore('media').get(id));},
    async mutate(mutator,{media=[]}={}){
      const db=await open(),tx=db.transaction(['collection','media'],'readwrite'),done=complete(tx);let result,state;
      try{
        const store=tx.objectStore('collection');state=(await request(store.get('current')))||newCollection();
        result=mutator(state);if(result&&typeof result.then==='function')throw Error('Mutator must be synchronous');
        for(const m of media)tx.objectStore('media').put(m.blob,m.id);
        store.put(state,'current');
      }catch(e){try{tx.abort();}catch{}await done.catch(()=>{});throw e;}
      await done;return {state,result};
    },
    async replace(raw,media=[]){
      const state=validateCollection(raw);
      const db=await open(),tx=db.transaction(['collection','media'],'readwrite'),done=complete(tx);
      const store=tx.objectStore('media');
      // Keep old unattached blobs: restore never destroys unrelated media before success.
      for(const item of media)store.put(item.blob,item.id);
      tx.objectStore('collection').put(state,'current');await done;return state;
    },
    async close(){if(dbPromise){const db=await dbPromise.catch(()=>null);db?.close();dbPromise=null;}},
  };
}
export const MAX_MEDIA = 50*1024*1024;
export function mediaKind(file){
  if(/^image\/(png|jpeg|gif|webp|avif)$/i.test(file.type))return 'image';
  if(file.type==='application/pdf')return 'pdf';
  if(/^audio\//i.test(file.type))return 'audio';
  if(/^video\//i.test(file.type))return 'video';
  return null;
}
const blobData = blob => new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(blob);});
export async function makeBackup(repository,state){
  const refs=new Set(state.cards.flatMap(c=>c.media.filter(m=>m.id).map(m=>m.id))),media=[];
  for(const id of refs){const blob=await repository.media(id);if(!blob)throw Error('Media is missing: '+id);media.push({id,data:await blobData(blob)});}
  return {format:'ikra-flashcards',version:1,collection:state,media};
}
export async function parseBackup(raw){
  if(raw?.format!=='ikra-flashcards'||raw.version!==1||!Array.isArray(raw.media))throw Error('Not an IKRA flashcard backup');
  const state=validateCollection(raw.collection),media=[],seen=new Set();
  for(const entry of raw.media){
    if(typeof entry.id!=='string'||entry.id.length>120||seen.has(entry.id)||typeof entry.data!=='string'||!/^data:(image\/(png|jpeg|gif|webp|avif)|application\/pdf|audio\/[\w.+-]+|video\/[\w.+-]+);base64,/i.test(entry.data)||entry.data.length>MAX_MEDIA*1.4)throw Error('Invalid media');
    const blob=await (await fetch(entry.data)).blob();if(!mediaKind(blob)||blob.size>MAX_MEDIA)throw Error('Unsupported media');
    seen.add(entry.id);media.push({id:entry.id,blob});
  }
  for(const c of state.cards)for(const m of c.media)if(m.id&&!seen.has(m.id))throw Error('Backup is missing an attachment');
  return {state,media};
}
