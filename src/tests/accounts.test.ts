import 'fake-indexeddb/auto';
import {afterAll,beforeEach,describe,expect,it} from 'vitest';
import {db} from '../database/db';
import {importParsed} from '../services/import';
import {findLeftoverCollections,removeAccount,removeLeftoverCollections} from '../services/accounts';
import {parseInstagram} from '../parsers/instagram';
import fixture from './fixtures/saved_collections.json';

describe('account removal',()=>{
 beforeEach(async()=>{await db.delete();await db.open();await db.accounts.bulkAdd([{id:'a',displayName:'One',color:'#000',archived:false,createdAt:1},{id:'b',displayName:'Two',color:'#000',archived:false,createdAt:1}]);});
 afterAll(async()=>{await db.delete()});
 it('removes exclusive collections and keeps shared posts, memberships, notes and even shared empty collections',async()=>{
  const a=parseInstagram(fixture,'saved_collections.json');a.collections.push('Only A','Shared empty');
  const b=parseInstagram(fixture,'saved_collections.json');b.collections.push('Shared empty');
  await importParsed('a',a,[]);await importParsed('b',b,[]);
  const post=await db.posts.where('shortcode').equals('Example_A').first();await db.posts.update(post!.id,{notes:'keep this'});
  await db.collections.add({id:'manual',name:'My manual collection',accountId:null,createdAt:1});
  await removeAccount('a');
  const collections=await db.collections.toArray();expect(collections.map(c=>c.name)).toEqual(expect.arrayContaining(['Ideas','Design','Shared empty','My manual collection']));expect(collections.map(c=>c.name)).not.toContain('Only A');
  expect(collections.find(c=>c.name==='Shared empty')?.accountId).toBe('b');expect((await db.posts.get(post!.id))?.notes).toBe('keep this');
  expect(await db.collectionPosts.count()).toBe(3);expect(await db.accountSaves.count()).toBe(2);expect(await db.accounts.get('a')).toBeUndefined();
 });
 it('cleans up only empty collections owned by accounts already removed',async()=>{
  await db.collections.bulkAdd([{id:'orphan',name:'left behind',accountId:'gone',createdAt:1},{id:'manual',name:'manual',accountId:null,createdAt:1},{id:'with-post',name:'has contents',accountId:'gone',createdAt:1},{id:'shared',name:'shared',accountId:'gone',createdAt:1}]);
  await db.collectionPosts.add({id:'m',collectionId:'with-post',postId:'p',sourceAccountId:null});
  await db.collectionSources.add({id:'s',collectionId:'shared',accountId:'b'});
  expect((await findLeftoverCollections()).map(c=>c.id)).toEqual(['orphan']);
  expect(await removeLeftoverCollections()).toBe(1);
  expect((await db.collections.toArray()).map(c=>c.id).sort()).toEqual(['manual','shared','with-post']);
 });
});
