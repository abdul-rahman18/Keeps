import {z} from 'zod';
import {db} from '../../database/db';
import {normalizeUrl} from '../../parsers/instagram';

// Bound memory usage and reject malformed transfers before writing anything.
export const MAX_TRANSFER_BYTES=256*1024*1024;
const id=z.string().min(1).max(200);
const optionalTime=z.number().finite().nullable();
const account=z.object({id,displayName:z.string(),color:z.string(),archived:z.boolean(),createdAt:z.number().finite()}).passthrough();
const post=z.object({id,canonicalUrl:z.string().url(),shortcode:z.string(),creatorUsername:z.string().nullable(),caption:z.string().nullable(),mediaType:z.string().nullable(),favorite:z.boolean(),notes:z.string(),title:z.string(),reviewed:z.boolean(),createdAt:z.number().finite(),updatedAt:z.number().finite(),deletedAt:optionalTime,localMediaId:id.nullable().optional()}).passthrough();
const save=z.object({id,accountId:id,postId:id,savedAt:optionalTime,importedAt:z.number().finite()}).passthrough();
const collection=z.object({id,name:z.string(),accountId:id.nullable(),createdAt:z.number().finite()}).passthrough();
const membership=z.object({id,collectionId:id,postId:id,sourceAccountId:id.nullable()}).passthrough();
const source=z.object({id,collectionId:id,accountId:id}).passthrough();
const media=z.object({id,mimeType:z.string().regex(/^(image|video)\//),size:z.number().int().nonnegative().max(100*1024*1024),data:z.string()});
const history=z.object({id,accountId:id,fileNames:z.array(z.string()),importedAt:z.number().finite(),totalRecords:z.number().finite(),insertedRecords:z.number().finite(),duplicateRecords:z.number().finite(),errors:z.array(z.string())}).passthrough();
const snapshotSchema=z.object({format:z.literal('keeps-device-transfer'),version:z.literal(1),accounts:z.array(account),posts:z.array(post),accountSaves:z.array(save),collections:z.array(collection),collectionPosts:z.array(membership),collectionSources:z.array(source),media:z.array(media),importHistory:z.array(history),settings:z.array(z.object({key:z.string(),value:z.unknown()}))});
export type Snapshot=z.infer<typeof snapshotSchema>;
function blobToDataUrl(blob:Blob):Promise<string>{return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>typeof r.result==='string'?resolve(r.result):reject(new Error('Could not read media'));r.onerror=()=>reject(new Error('Could not read media'));r.readAsDataURL(blob)})}
export async function createSnapshot():Promise<Snapshot>{
 return db.transaction('r',[db.accounts,db.posts,db.accountSaves,db.collections,db.collectionPosts,db.collectionSources,db.media,db.importHistory,db.settings],async()=>{
  const [accounts,posts,accountSaves,collections,collectionPosts,collectionSources,storedMedia,importHistory,settings]=await Promise.all([db.accounts.toArray(),db.posts.toArray(),db.accountSaves.toArray(),db.collections.toArray(),db.collectionPosts.toArray(),db.collectionSources.toArray(),db.media.toArray(),db.importHistory.toArray(),db.settings.toArray()]);
  // Blob reading is not an IndexedDB request and can close a transaction;
  // only capture the blobs here, then encode outside the transaction.
  // Older versions could leave collection owners or historical membership
  // sources pointing at deleted accounts. Preserve the contents and detach
  // only those references in the copy; do not rewrite the source library.
  const accountIds=new Set(accounts.map(a=>a.id));const collectionIds=new Set(collections.map(c=>c.id));
  return {accounts,posts,accountSaves,collections:collections.map(c=>c.accountId&&!accountIds.has(c.accountId)?{...c,accountId:null}:c),collectionPosts:collectionPosts.map(m=>m.sourceAccountId&&!accountIds.has(m.sourceAccountId)?{...m,sourceAccountId:null}:m),collectionSources:collectionSources.filter(s=>accountIds.has(s.accountId)&&collectionIds.has(s.collectionId)),storedMedia,importHistory,settings};
 }).then(async data=>snapshotSchema.parse({...data,format:'keeps-device-transfer',version:1,media:await Promise.all(data.storedMedia.map(async m=>({id:m.id,mimeType:m.mimeType,size:m.size,data:await blobToDataUrl(m.blob)})))}));
}
function checkReferences(data:Snapshot){
 const unique=(items:{id:string}[],label:string)=>{const set=new Set(items.map(x=>x.id));if(set.size!==items.length)throw new Error(`Duplicate ${label} IDs`);return set};
 const accounts=unique(data.accounts,'account'),posts=unique(data.posts,'post'),collections=unique(data.collections,'collection'),mediaIds=unique(data.media,'media');unique(data.accountSaves,'save');unique(data.collectionPosts,'membership');unique(data.collectionSources,'collection source');unique(data.importHistory,'history');
 const urls=new Set(data.posts.map(p=>p.canonicalUrl));if(urls.size!==data.posts.length)throw new Error('Duplicate post URLs');if(data.posts.some(p=>normalizeUrl(p.canonicalUrl)?.canonicalUrl!==p.canonicalUrl))throw new Error('Invalid post URL');
 const pairs=(values:string[],label:string)=>{if(new Set(values).size!==values.length)throw new Error(`Duplicate ${label}`)};
 pairs(data.accountSaves.map(s=>JSON.stringify([s.accountId,s.postId])),'account saves');pairs(data.collectionPosts.filter(m=>m.sourceAccountId!==null).map(m=>JSON.stringify([m.collectionId,m.postId,m.sourceAccountId])),'collection memberships');pairs(data.collectionSources.map(s=>JSON.stringify([s.collectionId,s.accountId])),'collection sources');
 if(data.posts.some(p=>p.localMediaId&&!mediaIds.has(p.localMediaId))||data.collections.some(c=>c.accountId&&!accounts.has(c.accountId))||data.accountSaves.some(s=>!accounts.has(s.accountId)||!posts.has(s.postId))||data.collectionPosts.some(m=>!collections.has(m.collectionId)||!posts.has(m.postId)||(m.sourceAccountId!==null&&!accounts.has(m.sourceAccountId)))||data.collectionSources.some(s=>!collections.has(s.collectionId)||!accounts.has(s.accountId)))throw new Error('Transfer contains missing references');
}
export function parseSnapshot(bytes:Uint8Array):Snapshot{if(bytes.length>MAX_TRANSFER_BYTES)throw new Error('Library exceeds the transfer size limit');const data=snapshotSchema.parse(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));checkReferences(data);return data}
function decodeMedia(m:Snapshot['media'][number]){const prefix=`data:${m.mimeType};base64,`;if(!m.data.startsWith(prefix))throw new Error('Invalid media data');const raw=atob(m.data.slice(prefix.length));if(raw.length!==m.size)throw new Error('Invalid media size');return{id:m.id,mimeType:m.mimeType,size:m.size,blob:new Blob([Uint8Array.from(raw,c=>c.charCodeAt(0))],{type:m.mimeType})}}
export async function restoreSnapshot(data:Snapshot){
 // Device transfer is deliberately restore-to-empty; no automatic overwrites.
 checkReferences(data);const decoded=data.media.map(decodeMedia);
 await db.transaction('rw',[db.accounts,db.posts,db.accountSaves,db.collections,db.collectionPosts,db.collectionSources,db.media,db.importHistory,db.settings],async()=>{
  const counts=await Promise.all([db.accounts.count(),db.posts.count(),db.collections.count(),db.accountSaves.count(),db.collectionPosts.count(),db.collectionSources.count(),db.media.count(),db.importHistory.count()]);if(counts.some(Boolean))throw new Error('This device already has a library. Transfer is available only on an empty library.');
  await db.accounts.bulkAdd(data.accounts);await db.posts.bulkAdd(data.posts);await db.accountSaves.bulkAdd(data.accountSaves);await db.collections.bulkAdd(data.collections);await db.collectionPosts.bulkAdd(data.collectionPosts);await db.collectionSources.bulkAdd(data.collectionSources);await db.media.bulkAdd(decoded);await db.importHistory.bulkAdd(data.importHistory);await db.settings.bulkPut(data.settings.map(s=>({key:s.key,value:s.value})));
 });
}
