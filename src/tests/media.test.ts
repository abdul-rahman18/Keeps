import 'fake-indexeddb/auto';
import {afterEach,describe,expect,it} from 'vitest';
import Dexie from 'dexie';
import {KeepsDB} from '../database/db';
const names:string[]=[];
afterEach(async()=>{await Promise.all(names.splice(0).map(name=>Dexie.delete(name)))});
describe('local media storage',()=>{
 it('upgrades an existing database without losing posts and stores media separately',async()=>{
  const name=`keeps-test-${Math.random()}`;names.push(name);
  const previous=new Dexie(name);previous.version(1).stores({accounts:'id,displayName',posts:'id,&canonicalUrl,shortcode,favorite,deletedAt,createdAt,updatedAt',accountSaves:'id,&[accountId+postId],accountId,postId,savedAt,importedAt',collections:'id,name,accountId',collectionPosts:'id,&[collectionId+postId+sourceAccountId],collectionId,postId',importHistory:'id,accountId,importedAt',settings:'key'});
  await previous.table('posts').add({id:'post-1',canonicalUrl:'https://www.instagram.com/p/Test/',notes:'Keep this note'});previous.close();
  const upgraded=new KeepsDB(name);await upgraded.open();
  await upgraded.media.add({id:'media-1',blob:new Blob(['sample'],{type:'image/png'}),mimeType:'image/png',size:6});
  await upgraded.posts.update('post-1',{localMediaId:'media-1'});
  expect((await upgraded.posts.get('post-1'))?.notes).toBe('Keep this note');
  expect((await upgraded.media.get('media-1'))?.size).toBe(6);
  upgraded.close();
 });
});
