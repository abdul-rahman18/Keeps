import {db} from '../database/db';

/** Remove only the account's data; retain collections with another source or manual contents. */
export async function removeAccount(accountId:string){
 await db.transaction('rw',[db.accounts,db.posts,db.accountSaves,db.collections,db.collectionPosts,db.collectionSources,db.importHistory,db.media],async()=>{
  if(!await db.accounts.get(accountId))throw new Error('Account no longer exists.');
  const saves=await db.accountSaves.where('accountId').equals(accountId).toArray();
  await db.accountSaves.where('accountId').equals(accountId).delete();
  const memberships=await db.collectionPosts.filter(m=>m.sourceAccountId===accountId).primaryKeys();
  await db.collectionPosts.bulkDelete(memberships);
  for(const save of saves){
   if(await db.accountSaves.where('postId').equals(save.postId).count())continue;
   const post=await db.posts.get(save.postId);
   if(post?.localMediaId)await db.media.delete(post.localMediaId);
   await db.collectionPosts.where('postId').equals(save.postId).delete();
   await db.posts.delete(save.postId);
  }
  await db.collectionSources.where('accountId').equals(accountId).delete();
  const owned=await db.collections.where('accountId').equals(accountId).toArray();
  for(const collection of owned){
   const otherSource=await db.collectionSources.where('collectionId').equals(collection.id).first();
   const remainingMembers=await db.collectionPosts.where('collectionId').equals(collection.id).count();
   if(otherSource||remainingMembers)await db.collections.update(collection.id,{accountId:otherSource?.accountId??null});
   else await db.collections.delete(collection.id);
  }
  await db.importHistory.where('accountId').equals(accountId).delete();
  await db.accounts.delete(accountId);
 });
}

/** Legacy account removal left empty imported collections with missing owners. */
export async function findLeftoverCollections(){
 const [accounts,collections,memberships,sources]=await Promise.all([db.accounts.toArray(),db.collections.toArray(),db.collectionPosts.toArray(),db.collectionSources.toArray()]);
 const ids=new Set(accounts.map(a=>a.id));const nonempty=new Set(memberships.map(m=>m.collectionId));const connected=new Set(sources.filter(s=>ids.has(s.accountId)).map(s=>s.collectionId));
 return collections.filter(c=>c.accountId!==null&&!ids.has(c.accountId)&&!nonempty.has(c.id)&&!connected.has(c.id));
}
export async function removeLeftoverCollections(){
 return db.transaction('rw',[db.accounts,db.collections,db.collectionPosts,db.collectionSources],async()=>{
  const leftovers=await findLeftoverCollections();
  await db.collectionSources.where('collectionId').anyOf(leftovers.map(c=>c.id)).delete();
  await db.collections.bulkDelete(leftovers.map(c=>c.id));return leftovers.length;
 });
}
