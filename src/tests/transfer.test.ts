import 'fake-indexeddb/auto';
import {afterAll,beforeEach,describe,expect,it} from 'vitest';
import {db} from '../database/db';
import {importParsed} from '../services/import';
import {parseInstagram} from '../parsers/instagram';
import {createSnapshot,parseSnapshot,restoreSnapshot} from '../features/transfer/snapshot';
import fixture from './fixtures/saved_collections.json';

describe('device transfer',()=>{
 beforeEach(async()=>{await db.delete();await db.open();});
 afterAll(async()=>{await db.delete()});
 it('copies posts, notes, collection memberships and local media to an empty device',async()=>{
  await db.accounts.add({id:'a',displayName:'Source',color:'#000',archived:false,createdAt:1});
  await importParsed('a',parseInstagram(fixture,'saved_collections.json'),[]);
  const post=(await db.posts.toArray())[0];await db.posts.update(post.id,{notes:'remember this',favorite:true});
  const snapshot=await createSnapshot();snapshot.posts.find(p=>p.id===post.id)!.localMediaId='m';snapshot.media.push({id:'m',mimeType:'image/png',size:5,data:'data:image/png;base64,aGVsbG8='});const payload=new TextEncoder().encode(JSON.stringify(snapshot));const decoded=parseSnapshot(payload);
  await db.delete();await db.open();await restoreSnapshot(decoded);
  expect((await db.posts.get(post.id))?.notes).toBe('remember this');expect((await db.posts.get(post.id))?.favorite).toBe(true);expect(await db.collectionPosts.count()).toBe(3);expect((await db.media.get('m'))?.size).toBe(5);expect(await db.collectionSources.count()).toBe(2);
 });
 it('preserves collections left by an older deleted account without copying dangling owners',async()=>{
  await db.collections.add({id:'legacy',name:'Saved ideas',accountId:'deleted',createdAt:1});
  await db.importHistory.add({id:'old',accountId:'deleted',fileNames:['export.json'],importedAt:1,totalRecords:1,insertedRecords:1,duplicateRecords:0,errors:[]});
  const snapshot=await createSnapshot();expect(snapshot.collections[0].accountId).toBeNull();expect(snapshot.importHistory).toHaveLength(1);expect((await db.collections.get('legacy'))?.accountId).toBe('deleted');
  const parsed=parseSnapshot(new TextEncoder().encode(JSON.stringify(snapshot)));await db.delete();await db.open();await restoreSnapshot(parsed);expect((await db.collections.get('legacy'))?.name).toBe('Saved ideas');
 });
 it('refuses to overwrite a receiving library',async()=>{
  const snapshot=await createSnapshot();await db.accounts.add({id:'existing',displayName:'Existing',color:'#000',archived:false,createdAt:1});
  await expect(restoreSnapshot(snapshot)).rejects.toThrow('already has a library');expect(await db.accounts.count()).toBe(1);
 });
 it('rejects broken relationships before any database changes',async()=>{
  await db.accounts.add({id:'a',displayName:'Source',color:'#000',archived:false,createdAt:1});const snapshot=await createSnapshot();
  snapshot.accountSaves.push({id:'bad',accountId:'a',postId:'missing',savedAt:null,importedAt:1});
  expect(()=>parseSnapshot(new TextEncoder().encode(JSON.stringify(snapshot)))).toThrow('missing references');expect(await db.posts.count()).toBe(0);
 });
});
