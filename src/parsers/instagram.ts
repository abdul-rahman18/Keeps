import { repairExportText } from './text';
export interface ParsedPost {canonicalUrl:string;shortcode:string;creatorUsername:string|null;caption:string|null;mediaType:string|null;savedAt:number|null;collections:string[]}
export interface ParseResult {posts:ParsedPost[];collections:string[];totalRecords:number;unsupported:number;warnings:string[]}
export function normalizeUrl(input:string):{canonicalUrl:string;shortcode:string;mediaType:string}|null {
 try {const u=new URL(input.trim());if(!['instagram.com','www.instagram.com','m.instagram.com'].includes(u.hostname.toLowerCase()) || !['https:','http:'].includes(u.protocol))return null;const m=u.pathname.match(/^\/(p|reel|reels|tv)\/([A-Za-z0-9_-]+)\/?$/);if(!m)return null;const kind=m[1]==='reels'?'reel':m[1];return {canonicalUrl:`https://www.instagram.com/${kind}/${m[2]}/`,shortcode:m[2],mediaType:kind==='p'?'post':kind==='tv'?'video':'reel'};}catch{return null;}
}
const obj=(v:unknown):v is Record<string,unknown>=>typeof v==='object'&&v!==null&&!Array.isArray(v);
const timestamp=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>0?(v<1e12?v*1000:v):null;
function fromLabels(labels:Record<string,unknown>[],savedAt:number|null,collections:string[]):ParsedPost|null {
 const url=labels.flatMap(x=>typeof x.href==='string'?[x.href]:typeof x.url==='string'?[x.url]:[]).map(normalizeUrl).find(Boolean);
 if(!url)return null;
 const caption=labels.find(x=>typeof x.label==='string'&&x.label.toLowerCase()==='caption'&&typeof x.value==='string')?.value;
 return {...url,creatorUsername:null,caption:typeof caption==='string'&&caption?repairExportText(caption):null,savedAt,collections};
}
/** Parses explicit post records and the observed nested collection-item format. */
export function parseInstagram(data:unknown,filename=''):ParseResult {
 const result:ParseResult={posts:[],collections:[],totalRecords:0,unsupported:0,warnings:[]};
 let rows:unknown[]=[];
 if(Array.isArray(data))rows=data;
 else if(obj(data)){for(const [k,v] of Object.entries(data))if(Array.isArray(v)&&/saved|collection/i.test(k))rows.push(...v);}
 if(!rows.length){result.warnings.push(`${filename}: no recognized records`);return result;}
 const collectionFile=/collection/i.test(filename);
 let namedCollections=0,listsFound=0;
 for(const row of rows){result.totalRecords++;if(!obj(row)){result.unsupported++;continue;}
  const labels=Array.isArray(row.label_values)?row.label_values.filter(obj):[];
  if(collectionFile){
   const rawName=labels.find(x=>typeof x.label==='string'&&x.label.toLowerCase()==='name')?.value ?? row.name ?? row.title;
   if(typeof rawName!=='string'||!rawName.trim()){result.unsupported++;continue;}
   const name=repairExportText(rawName.trim());result.collections.push(name);namedCollections++;
   // The export nests individual saved items inside a top-level label's `dict`.
   // Each item has its own `dict` with a URL label. Never associate an
   // unrelated nested URL with the entire collection record.
   for(const group of labels){if(!Array.isArray(group.dict))continue;listsFound++;
    for(const item of group.dict){result.totalRecords++;if(!obj(item)||!Array.isArray(item.dict)){result.unsupported++;continue;}
     const post=fromLabels(item.dict.filter(obj),null,[name]);if(post)result.posts.push(post);else result.unsupported++;
    }
   }
   continue;
  }
  const urls:string[]=[];const visit=(x:unknown,depth:number)=>{if(depth>8)return;if(Array.isArray(x)){x.forEach(y=>visit(y,depth+1));return;}if(obj(x)){for(const [k,v] of Object.entries(x)){if((k==='href'||k==='url')&&typeof v==='string')urls.push(v);else if(typeof v==='object'&&v)visit(v,depth+1);}}};visit(row,0);
  const url=urls.map(normalizeUrl).find(Boolean);if(!url){result.unsupported++;continue;}
  const caption=labels.find(x=>typeof x.label==='string'&&x.label.toLowerCase()==='caption'&&typeof x.value==='string')?.value;
  result.posts.push({...url,creatorUsername:null,caption:typeof caption==='string'&&caption?repairExportText(caption):null,savedAt:timestamp(row.timestamp),collections:[]});
 }
 if(collectionFile&&namedCollections&&!listsFound)result.warnings.push('Collection names were found without supported membership lists.');
 return result;
}
