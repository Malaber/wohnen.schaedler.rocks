import {createHash} from 'node:crypto';
import {copyFile,readFile,mkdir,writeFile} from 'node:fs/promises';
import {dirname,join,basename} from 'node:path';
import {pathToFileURL} from 'node:url';

const [studio,previewPaths,portableOutput]=process.argv.slice(2);
const {normalizeProject,escape,attachViewer}=await import(pathToFileURL(join(studio,'expose/core.js')));
const {buildWebsiteFiles,shareDetails,socialMetadata}=await import(pathToFileURL(join(studio,'expose/website.js')));
const {normalizeModel}=await import(pathToFileURL(join(studio,'floor-planner/model.js')));
const {standaloneSceneScript}=await import(pathToFileURL(join(studio,'floor-planner/scene.js')));
const {createTour}=await import(pathToFileURL(join(studio,'floor-planner/tour.js')));
const {walkthroughScripts,walkthroughMarkup,walkableArea,walkthroughModel}=await import(pathToFileURL(join(studio,'floor-planner/walkthrough.js')));
const css=await readFile(join(studio,'expose/expose.css'),'utf8');
const previews=JSON.parse(previewPaths);
const listings=[];

for(const [slug,preview] of Object.entries(previews)){
 const project=JSON.parse(await readFile(join(slug,'expose.json'),'utf8'));
 const photos={},assetNames={};
 const destination=join('dist',slug);
 for(const [key,path] of Object.entries(project.photos)){
  const bytes=await readFile(join(destination,path));
  photos[key]='data:image/jpeg;base64,'+bytes.toString('base64');
  assetNames[key]=basename(path,'.jpg');
 }
 const ready=normalizeProject({...project,photos});
 const walkthrough=await readFile(join(slug,'rundgang.html'),'utf8').catch(error=>{
  if(error.code==='ENOENT')return '';
  throw error;
 });
 const onlineSections=[];
 let extraStyles='';
 if(walkthrough){
  const model=normalizeModel(JSON.parse(await readFile(join(slug,'rundgang.json'),'utf8')));
  // Check each tour against both layouts before publishing.
  if(model.tour) for(const furnished of [false,true]) {
   const layout=walkthroughModel(model,furnished);
   createTour(layout,walkableArea(layout));
  }
  const viewer=standaloneSceneScript(model,attachViewer,walkthroughScripts);
  const data=JSON.stringify({model}).replace(/</g,'\\u003c');
  const script=`(() => {
${viewer}
const section = document.getElementById('rundgang');
const start = () => attachViewer(section, ${data});
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    start();
  }, {rootMargin:'180px'});
  observer.observe(section);
} else start();
})();\n`;
  const digest=createHash('sha256').update(script).digest('hex').slice(0,12);
  const scriptName=`rundgang-${digest}.js`;
  const html=walkthrough.replace('{{walkControls}}',()=>walkthroughMarkup()).replace('{{walkScript}}',scriptName);
  onlineSections.push({id:'rundgang',label:'Rundgang',html});
  const stations=await readFile(join(studio,'floor-planner/stations.css'),'utf8');
  extraStyles=stations+'\n'+await readFile(join(slug,'rundgang.css'),'utf8');
  await writeFile(join(destination,scriptName),script);
  const fallback='images/rundgang-eingang.webp';
  await copyFile(join(slug,fallback),join(destination,fallback));
 }
 const files=await buildWebsiteFiles(ready,css+'\n'+extraStyles,{
  assetNames,onlineSections,
  previewName:basename(preview,'.jpg'),
  shareImage:()=>readFile(join(destination,preview))
 });
 await Promise.all(Object.entries(files).map(async ([path,bytes])=>{
  const output=join(destination,path);
  await mkdir(dirname(output),{recursive:true});
  await writeFile(output,bytes);
 }));
 listings.push({slug,project:ready,cover:project.photos.cover,preview});
}

const featured=listings[0];
if(!featured)throw new Error('No listing project found.');
if(portableOutput)await writeFile(portableOutput,JSON.stringify(featured.project,null,2)+'\n');
const {fields}=featured.project;
const overview={...featured.project,fields:{...fields,title:fields.siteName,url:fields.homeUrl}};
const metadata=socialMetadata(overview,featured.slug+'/'+featured.preview,{width:1200,height:630},{type:'image/jpeg'});
const cards=listings.map(({slug,project,cover})=>{
 const {title,points}=shareDetails(project);
 return '<a class="listing" href="'+escape(slug)+'/"><img src="'+escape(slug+'/'+cover)+'" alt="'+escape(project.photoLabels.cover||title)+'"><div class="copy"><h2>'+escape(title)+'</h2><p>'+escape(points.slice(0,2).join(' · '))+'</p><strong>Exposé ansehen →</strong></div></a>';
}).join('\n');

const template=await readFile('index.html','utf8');
const values={siteName:escape(fields.siteName),metadata,icon:escape(featured.slug+'/favicon.svg'),cards};
await writeFile('dist/index.html',template.replace(/\{\{(\w+)\}\}/g,(_,key)=>values[key]));
