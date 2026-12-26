import {db,uid} from '../database/db';
import {repairExportText} from '../parsers/text';
import type {ParsedPost,ParseResult} from '../parsers/instagram';
export async function importParsed(accountId:string,result:ParseResult,fileNames:string[],merge=true,update=true){
 const now=Date.now();let inserted=0,duplicates=0,membershipsAdded=0;
 await db.transaction('rw',[db.accounts,db.posts,db.accountSaves,db.collections,db.collectionPosts,db.collectionSources,db.importHistory],async()=>{
  if(!await db.accounts.get(accountId))throw Error('Account no longer exists');
  const unique=new Map<string,ParsedPost>();
  for(const p of result.posts){const old=unique.get(p.canonicalUrl);if(!old)unique.set(p.canonicalUrl,{...p,collections:[...new Set(p.collections)]});else{old.collections=[...new Set([...old.collections,...p.collections])];old.caption ||= p.caption;old.savedAt ??= p.savedAt;old.creatorUsername ||= p.creatorUsername;}}
  const existingCollections=await db.collections.toArray();const collectionIds=new Map<string,string>();
  const names=new Set([...result.collections,...[...unique.values()].flatMap(p=>p.collections)]);
  for(const name of names){const existing=merge?existingCollections.find(c=>repairExportText(c.name).toLocaleLowerCase()===name.toLocaleLowerCase()):undefined;const id=existing?.id??uid();collectionIds.set(name,id);if(!existing){const c={id,name,accountId,createdAt:now};await db.collections.add(c);existingCollections.push(c);}if(!await db.collectionSources.where('[collectionId+accountId]').equals([id,accountId]).first())await db.collectionSources.add({id:uid(),collectionId:id,accountId});}
  const accountSaves=await db.accountSaves.where('accountId').equals(accountId).toArray();const savedByPost=new Map(accountSaves.map(s=>[s.postId,s]));
  const collectionIdList=[...new Set(collectionIds.values())];const existingMemberships=collectionIdList.length?await db.collectionPosts.where('collectionId').anyOf(collectionIdList).toArray():[];
  const membershipKeys=new Set(existingMemberships.map(m=>JSON.stringify([m.collectionId,m.postId,m.sourceAccountId])));
  for(const chunk of chunks([...unique.values()],500)){
   const existing=await db.posts.where('canonicalUrl').anyOf(chunk.map(p=>p.canonicalUrl)).toArray();const map=new Map(existing.map(p=>[p.canonicalUrl,p]));
   for(const p of chunk){let post=map.get(p.canonicalUrl);if(post){duplicates++;if(update&&!post.caption&&p.caption){post.caption=p.caption;post.updatedAt=now;await db.posts.put(post);}}else{post={id:uid(),canonicalUrl:p.canonicalUrl,shortcode:p.shortcode,creatorUsername:p.creatorUsername,caption:p.caption,mediaType:p.mediaType,favorite:false,notes:'',title:'',reviewed:false,createdAt:now,updatedAt:now,deletedAt:null};await db.posts.add(post);inserted++;}
    const saved=savedByPost.get(post.id);if(!saved){const association={id:uid(),accountId,postId:post.id,savedAt:p.savedAt,importedAt:now};await db.accountSaves.add(association);savedByPost.set(post.id,association);}else if(saved.savedAt===null&&p.savedAt!==null){await db.accountSaves.update(saved.id,{savedAt:p.savedAt});saved.savedAt=p.savedAt;}
    for(const name of p.collections){const collectionId=collectionIds.get(name);if(!collectionId)continue;const key=JSON.stringify([collectionId,post.id,accountId]);if(!membershipKeys.has(key)){await db.collectionPosts.add({id:uid(),collectionId,postId:post.id,sourceAccountId:accountId});membershipKeys.add(key);membershipsAdded++;}}
   }
  }
  await db.importHistory.add({id:uid(),accountId,fileNames,importedAt:now,totalRecords:result.totalRecords,insertedRecords:inserted,duplicateRecords:duplicates,errors:result.warnings});
 });return {inserted,duplicates,membershipsAdded};
}
function* chunks<T>(items:T[],n:number){for(let i=0;i<items.length;i+=n)yield items.slice(i,i+n);}
