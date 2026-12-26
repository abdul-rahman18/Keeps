import 'fake-indexeddb/auto';
import {afterAll,beforeEach,describe,expect,it} from 'vitest';
import {db} from '../database/db';
import {parseInstagram} from '../parsers/instagram';
import {importParsed} from '../services/import';
import collectionFixture from './fixtures/saved_collections.json';
import postFixture from './fixtures/saved_posts.json';

describe('collection repair imports',()=>{
 beforeEach(async()=>{await db.delete();await db.open();await db.accounts.bulkAdd([{id:'a',displayName:'One',color:'#000',archived:false,createdAt:1},{id:'b',displayName:'Two',color:'#000',archived:false,createdAt:1}]);});
 afterAll(async()=>{await db.delete()});
 it('reads explicit item links under their correct collection',()=>{const parsed=parseInstagram(collectionFixture,'saved_collections.json');expect(parsed.collections).toEqual(['Ideas','Design']);expect(parsed.posts).toHaveLength(3);expect(parsed.posts.filter(p=>p.shortcode==='Example_A').map(p=>p.collections[0])).toEqual(['Ideas','Design']);expect(parsed.posts[0].savedAt).toBeNull();});
 it('repairs repeated imports without losing notes, timestamps, or memberships across accounts',async()=>{
  const posts=parseInstagram(postFixture,'saved_posts.json');const collections=parseInstagram(collectionFixture,'saved_collections.json');
  await importParsed('a',posts,['posts.json']);const p=await db.posts.where('shortcode').equals('Example_A').first();expect(p).toBeDefined();await db.posts.update(p!.id,{notes:'Personal note',favorite:true});
  expect((await importParsed('a',collections,['collections.json'])).membershipsAdded).toBe(3);
  expect((await importParsed('a',collections,['collections.json'])).membershipsAdded).toBe(0);
  expect(await db.posts.count()).toBe(2);expect((await db.posts.get(p!.id))?.notes).toBe('Personal note');expect((await db.posts.get(p!.id))?.favorite).toBe(true);
  expect((await db.accountSaves.where('[accountId+postId]').equals(['a',p!.id]).first())?.savedAt).toBe(1700000000000);
  await importParsed('b',collections,['collections.json']);expect(await db.posts.count()).toBe(2);expect(await db.collectionPosts.count()).toBe(6);expect(await db.accountSaves.count()).toBe(4);
 });
 it('fills a missing saved date on later import',async()=>{await importParsed('a',parseInstagram(collectionFixture,'saved_collections.json'),[]);await importParsed('a',parseInstagram(postFixture,'saved_posts.json'),[]);const p=await db.posts.where('shortcode').equals('Example_A').first();expect((await db.accountSaves.where('[accountId+postId]').equals(['a',p!.id]).first())?.savedAt).toBe(1700000000000)});
});
