// The local server is the default. Only the generated Pages entry sets this flag.
const config=globalThis.INOUT_SITE_CONFIG || {};
export const isPagesPreview=config.mode==='pages';
const origin=globalThis.location?.origin || 'http://localhost';
function normalizeBase(value){
  if(typeof value!=='string' || !value.trim())return '/';
  const path=new URL('/'+value.trim().replace(/^\/+/,''),origin).pathname;
  return path.endsWith('/')?path:path+'/';
}
export const basePath=isPagesPreview?normalizeBase(config.basePath):'/';
const locationUrl=()=>globalThis.location?.href || origin+'/';
function logicalPath(value){
  const url=new URL(value.startsWith('/')?value:'/'+value,origin);
  return url.pathname+url.search;
}
/** A route is always /path?query; deployment folders and hashes stay outside it. */
export function currentRoute(input=locationUrl()){
  const url=new URL(typeof input==='string'?input:input.href,locationUrl());
  if(isPagesPreview){
    if(url.hash.startsWith('#/'))return logicalPath(url.hash.slice(1));
    if(url.pathname===basePath || url.pathname===basePath+'index.html' || url.pathname===basePath.slice(0,-1))return '/';
    if(url.pathname.startsWith(basePath) && basePath!=='/')return logicalPath(url.pathname.slice(basePath.length)+url.search);
  }
  return url.pathname+url.search;
}
/** Real hrefs support copied links, new tabs, refresh and ordinary history. */
export function routeUrl(route){
  if(route==='#main')return route;
  const logical=currentRoute(new URL(route,locationUrl()));
  return isPagesPreview?basePath+'#'+logical:logical;
}
export function assetUrl(path){
  const value=String(path || '');
  if(!isPagesPreview || !value || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(value))return value;
  if(value.startsWith(basePath))return value;
  return basePath+value.replace(/^\/+/, '');
}
export const contentUrl=assetUrl('/content.json');
/** Adapt generated markup as well as the initial document's asset paths. */
export function adaptMarkup(html){
  if(!isPagesPreview)return html;
  const template=document.createElement('template');template.innerHTML=html;
  template.content.querySelectorAll('a[data-link]').forEach(link=>{
    const href=link.getAttribute('href');
    if(!href || href==='#main')return;
    const url=new URL(href,locationUrl());
    if(url.origin===origin)link.setAttribute('href',routeUrl(href));
  });
  template.content.querySelectorAll('[src]').forEach(element=>{
    const src=element.getAttribute('src');
    if(src && (/^\/(?:assets|uploads)\//.test(src) || /^(?:assets|uploads)\//.test(src)))element.setAttribute('src',assetUrl(src));
  });
  return template.innerHTML;
}
