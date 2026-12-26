import {describe,it,expect} from 'vitest';
import {normalizeUrl,parseInstagram} from '../parsers/instagram';
describe('Instagram imports',()=>{it('normalizes links while preserving shortcode case',()=>{expect(normalizeUrl('https://www.instagram.com/reels/Ab_C/?utm_source=x')?.canonicalUrl).toBe('https://www.instagram.com/reel/Ab_C/');expect(normalizeUrl('https://instagram.com/example/')).toBeNull()});it('parses observed label values without inventing timestamps',()=>{const r=parseInstagram([{media:[],label_values:[{label:'URL',href:'https://instagram.com/p/AbC/'},{label:'Caption',value:'A test caption'}]}],'saved_posts.json');expect(r.posts[0]).toMatchObject({shortcode:'AbC',caption:'A test caption',savedAt:null,creatorUsername:null});});it('does not invent collection membership',()=>{const r=parseInstagram([{timestamp:1,media:[],label_values:[{label:'Name',value:'Ideas'}]}],'saved_collections.json');expect(r.collections).toEqual(['Ideas']);expect(r.posts).toEqual([]);expect(r.warnings.length).toBeGreaterThan(0)});it('counts unsupported records',()=>{expect(parseInstagram([{label_values:[{href:'https://instagram.com/profile/'}]}]).unsupported).toBe(1)})});

import {repairExportText} from '../parsers/text';
describe('Meta export text encoding',()=>{
 it('repairs escaped UTF-8 and leaves valid Unicode alone',()=>{
  expect(repairExportText('Ideas \u00f0\u009f\u0092\u00a1')).toBe('Ideas 💡');
  expect(repairExportText('Caf\u00c3\u00a9')).toBe('Café');
  expect(repairExportText('\u00e0\u00a4\u00a4')).toBe('त');
  expect(repairExportText('Hindi नमस्ते and emoji 💡')).toBe('Hindi नमस्ते and emoji 💡');
  expect(repairExportText('broken \u00f0\u009f')).toBe('broken \u00f0\u009f');
 });
 it('repairs collection and caption fields on import',()=>{
  const c=parseInstagram([{label_values:[{label:'Name',value:'\u00f0\u009f\u0092\u00a1'}]}],'saved_collections.json');
  expect(c.collections).toEqual(['💡']);
  const p=parseInstagram([{label_values:[{label:'URL',href:'https://instagram.com/p/Example/'},{label:'Caption',value:'Hi \u00f0\u009f\u0092\u00a1'}]}],'saved_posts.json');
  expect(p.posts[0].caption).toBe('Hi 💡');
 });
});
