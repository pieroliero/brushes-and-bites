// Derive the publishing directory from the script URL. Pages serves this
// project from a subdirectory, while a custom domain can serve it at /.
const siteRoot = document.currentScript?.src
  ? new URL('.', document.currentScript.src).pathname.slice(0, -1)
  : '';
const localPath = location.pathname.slice(siteRoot.length).replace(/\/index\.html$/, '/');
// Decorative icons use the text color, independently of the device's emoji font.
const outIcon = '<svg class="out-icon" aria-hidden="true" focusable="false" width="1em" height="1em" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13 13 3M3 3h10v10"/></svg>';
const playIcon = '<svg class="play-icon" aria-hidden="true" focusable="false" width="1.25em" height="1.25em" viewBox="0 0 16 16" fill="currentColor"><path d="M3 2.3Q3 .95 4.2 1.65L14 7.3Q15.2 8 14 8.7L4.2 14.35Q3 15.05 3 13.7Z"/></svg>';
function siteMarkup(html) {
  // A few imported WordPress pages include the older arrow inside a link.
  html = html.replaceAll(' \u2197</a>', '&nbsp;' + outIcon + '</a>');
  if (!siteRoot) return html;
  return html.replace(/(\s(?:href|src)=["'])\/(?!\/)/gi, (_, attr) => attr + siteRoot + '/');
}
function setPage(html) {
  main.innerHTML = siteMarkup(html);
}
const main=document.querySelector('main'),path=localPath.replace(/\/*$/,'/'),posts=data.filter(i=>i.kind==='post').sort((a,b)=>b.d.localeCompare(a.d)||Number(b.id)-Number(a.id)),pages=data.filter(i=>i.kind==='page'),get=id=>data.find(i=>i.id==id),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),date=i=>new Date(i.d+'T12:00:00').toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'}),row=i=>`<div class="row"><a href="${i.path}">${esc(i.t)}</a><small>${date(i)}</small></div>`,post= data.find(i=>i.path===path);

// The original WordPress featured attachment comes first. HTML inline photos
// stay where the author put them, even if they are also media attachments.
function photoSrc(x){
 if(typeof x!=='string')return '';
 if(/^(data:image\/(?:jpeg|png|webp|gif|avif);base64,|blob:)/i.test(x))return x;
 const s=x.trim().replace(/&amp;/g,'&').replace(/^http:\/\//i,'https://');
 if(!s || /[\u0000-\u001f\\]/.test(s) || /^\/\//.test(s))return '';
 return /^https:\/\//i.test(s) || !/^[a-z][a-z\d+.\-]*:/i.test(s)?s:'';
}
function photoKey(s){
 if(/^(?:data:|blob:)/i.test(s))return s;
 let p=s.split(/[?#]/)[0].replace(/^https?:\/\/(?:www\.)?thekitchenbuzzz\.com\//i,'/').replace(/^(?:\.\/|\/)/,'');
 try{p=decodeURIComponent(p)}catch(e){}
 return p.replace(/(?:-\d{2,5}x\d{2,5}|-scaled|-rotated)+(?=\.(?:jpe?g|webp|gif|png|avif)$)/i,'');
}
const photoCache=new Map();
function photosOf(i){
 if(photoCache.has(i))return photoCache.get(i);
 const inline=Array.from(i.b.matchAll(/<img\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/gi),m=>photoSrc(m[1])).filter(Boolean);
 const selected=Array.isArray(i.photos)&&(i.kind==='post'||i.photos.length)?i.photos:[...(i.images||[]),...inline];
 const unique=new Map();
 for(const raw of selected){const src=photoSrc(raw),key=photoKey(src);if(src&&!unique.has(key))unique.set(key,src)}
 const photos=[...unique.values()],seen=new Set(inline.map(photoKey));
 const result={photos,cover:photos[0]&&!seen.has(photoKey(photos[0]))?photos[0]:'',extras:photos.slice(1).filter(s=>!seen.has(photoKey(s)))};
 photoCache.set(i,result);return result
}
function leaf(i){
 const paragraphs=i.b.replace(/<[^>]*>/g,' ').split(/\n+/).map(s=>s.trim().replace(/\s+/g,' '));
 const text=paragraphs.find(s=>s.length>50&&!/(facebook|instagram|youtube|https?:|see recipe|@)/i.test(s)&&!/^((in)?active |total )?(prep|cook|bake|boil|rest|yield|serves|ingredients|makes)/i.test(s));
 const first=text?.match(/^.{28,110}?[.!?](?:\s|$)/)?.[0].trim();
 const excerpt=first || (text && text.length>110 ? text.slice(0,106).replace(/\s+\S*$/,'')+'…':text);
 return esc(excerpt?.replace(/&amp;/g,'&').replace(/&#0?39;/g,"'").replace(/&quot;/g,'"').replace(/&nbsp;/g,' ')||i.t)
}
function photoCard(i,index){
 const source=photosOf(i).photos[0];
 return `<span class="photo-card" aria-hidden="true"><span class="recipe-excerpt">${leaf(i)}</span>${source?`<img src="${esc(source.replace('/photos/','/cards/'))}" data-recipe-id="${esc(i.id)}" alt="" loading="${index<3?'eager':'lazy'}" decoding="async" referrerpolicy="no-referrer">`:''}</span>`
}
const photoFailures=new Set();
function bindPhotos(){
 for(const img of main.querySelectorAll('img[data-recipe-id]')){
  if(!img.dataset?.recipeId)continue;
  const item=get(img.dataset.recipeId),sources=photosOf(item).photos.map(url=>url.startsWith('/')?siteRoot+url:url);
  img.onload=()=>img.classList.add('ready');
  img.onerror=()=>{
   photoFailures.add(img.getAttribute('src'));
   const alt=sources.find(s=>!photoFailures.has(s));
   if(alt)img.src=alt;
   else img.remove()
  };
  if(img.complete){if(img.naturalWidth)img.onload();else img.onerror()}
 }
}
function recipeTile(i,index){
 const prefix=typeof route==='undefined'?'':'#';
 if(!photosOf(i).photos.length){
 return `<a class="tile text-recipe" href="${prefix}${i.path}"><time datetime="${i.d}">${date(i)}</time><h3>${esc(i.t)}</h3><span class="summary">${leaf(i)}</span></a>`
 }
 return `<a class="tile" href="${prefix}${i.path}">${photoCard(i,index)}<small>${esc(i.c[0]||'From the archive')}</small><h3>${esc(i.t)}</h3><time datetime="${i.d}">${date(i)}</time></a>`
}
function photoLink(i,src,lead=false){
 const title=esc(i.t);
 return `<button type="button" class="open-photo${lead?' recipe-cover':''}" aria-label="Enlarge photograph for ${title}"><img loading="${lead?'eager':'lazy'}" decoding="async" referrerpolicy="no-referrer" alt="${title}" src="${esc(src)}"></button>`
}
function bindDetailPhotos(){
 const viewer=main.querySelector?.('.photo-viewer');
 if(viewer) for(const img of main.querySelectorAll('.story img')){
 const anchor=img.closest('a');if(anchor&&!anchor.getAttribute('href')?.includes('/photos/')&&!anchor.href.startsWith('blob:'))continue;
 const expand=event=>{event.preventDefault();const big=viewer.querySelector('img');big.alt=img.alt;big.src=img.src;if(!viewer.open)viewer.showModal()};
 if(anchor){anchor.onclick=expand}else{img.tabIndex=0;img.setAttribute('role','button');img.onclick=expand;img.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')expand(e)}}}
 for(const img of main.querySelectorAll('article img')){
  if(!img.closest||img.closest('.photo-viewer'))continue;
  const opener=img.closest('.open-photo');
  if(opener&&viewer)opener.onclick=()=>{
   const full=viewer.querySelector('img');full.alt=img.alt;full.src=img.currentSrc||img.src;
   if(!viewer.open)viewer.showModal()
  };
  img.onerror=()=>{
   if(opener){opener.remove();return}
   const link=img.closest('a');
   if(link&&link.closest('.gallery')&&!link.textContent.trim())link.remove();
   else img.replaceWith(document.createTextNode('Original photograph unavailable'))
  };
  if(img.complete&&!img.naturalWidth&&img.hasAttribute('src'))img.onerror()
 }
 if(viewer){
  viewer.querySelector('button').onclick=()=>viewer.close();
  viewer.onclick=e=>{if(e.target===viewer)viewer.close()};
  viewer.onclose=()=>viewer.querySelector('img').removeAttribute('src')
 }
}

const categoryCounts=new Map([["Classes",0],["Events",0]]);
for(const post of posts)for(const name of new Set(post.c))categoryCounts.set(name,(categoryCounts.get(name)||0)+1);
const indexNames=[...categoryCounts.keys()].sort((a,b)=>a.localeCompare(b,'en'));
const categoryLinks=names=>names.map(name=>{
 const n=categoryCounts.get(name),src=n?'/recipes/?category='+encodeURIComponent(name):name==='Classes'?'/classes/':'/courses-tours/';
 return `<a class="entry" href="${src}"><span>${esc(name)}</span><span>${n|| (name==='Classes'?'Photos':'Past programs')}</span></a>`;
}).join('');

const artMuse=[["2026-10-27","Sit Down And Look Closer: The Chair As Art","sit-down-and-look-closer-the-chair"],["2026-03-20","Beginnings: The Story of Creation in the Middle Ages","beginnings-the-story-of-creation"],["2025-10-24","Heads of Horror in Art, Myths and Legends","heads-of-horror-in-art-myths-and"],["2025-07-11","Free Art Friday: The Freedom Sculpture — A Shared Dream","free-art-friday-the-freedom-sculpture"],["2024-10-31","Celebrating Day of the Dead","celebrating-day-of-the-dead"],["2024-09-27","Children in Antiquity: Part 2","children-in-antiquity-part-2"],["2024-09-17","Children in Antiquity: Part 1","children-in-antiquity-part-1"],["2024-03-15","Exploring “Blood: Medieval/Modern” at The Getty Center","exploring-blood-medievalnow-at-the"],["2023-10-19","The Fantasy of Witches, Gorgons and Ghouls","the-fantasy-of-witches-gorgons-and"],["2023-07-17","The Allure of a Drinking Glass","the-allure-of-a-drinking-glass"]],getty={"essays":[{"title":"How to Eat Like a Renaissance Courtier","date":"2015","text":"What would an Italian courtier have found on the dinner table during the Renaissance?","url":"https://www.getty.edu/visit/cal/events/ev_361.html","label":"Explore the related Getty workshop"},{"title":"The Fine Art of Feasting in Roman Gaul","date":"2014","text":"Nancy follows the silver vessels of Berthouville to a Roman banquet and shares a recipe for honeyed wine.","url":"https://brewminate.com/the-fine-art-of-feasting-in-roman-gaul/","label":"Read the reprint"},{"title":"Masterpiece of the Week: A Silver Treasure Spared the King’s Meltdown","date":"","text":"A silver fountain offers a glimpse of what survived Louis XIV’s orders to melt down French silver.","url":"https://www.getty.edu/publications/french-silver/catalogue/1/","label":"Explore the silver fountain"},{"title":"Question of the Week: Can Love Last Forever?","date":"2011","text":"As Venus cradles the lifeless Adonis in Massimiliano Soldani’s bronze, Nancy asks what becomes of love after loss.","url":"https://www.getty.edu/art/collection/object/103RB7","label":"View Venus and Adonis"},{"title":"Question of the Week: Is It Better for a Leader to Be Loved, or Feared?","date":"2010","text":"Does the emperor’s expression suggest strength or cruelty in Bartolomeo Cavaceppi’s marble bust of Caracalla?","url":"https://www.getty.edu/art/collection/object/103RSX","label":"View the bust of Caracalla"}],"credits":[{"title":"Did Parchment Smell? Your Manuscript Questions, Answered","date":"2011","text":"Nancy, Elizabeth Morrison and Lilit Sadoyan contributed research to Audrey Chan’s answers to visitors’ questions about medieval manuscripts.","url":"https://www.getty.edu/news/did-parchment-smell-your-manuscript-questions-answered/","label":"Read the Getty Q&A"},{"title":"Imagining the Culinary Past in France: Recipes for a Medieval Feast","date":"2011","text":"Annelisa Stephan’s account of Nancy and Robin Trento’s medieval feast includes Nancy’s recipe for grilled fish with saffron sauce.","url":"https://www.getty.edu/news/imagining-the-culinary-past-in-france-recipes-for-a-medieval-feast/","label":"Read the Getty feature"}]},courses=[{"title":"A Taste of Etruria, Greece, and Rome","date":"Jun 22–23, 2017","venue":"Getty Villa","text":"Nancy led a walk through the Villa’s galleries and gardens before guests cooked a meal tracing the flavors shared by three ancient cultures.","url":"https://www.getty.edu/visit/cal/events/ev_1756.html"},{"title":"Edible Alchemy","date":"Dec 8–9, 2016","venue":"Getty Center","text":"Nancy drew on the brilliant colors of illuminated manuscripts to explore how medieval cooks transformed ingredients into a feast.","url":"https://www.getty.edu/visit/cal/events/ev_1361.html"},{"title":"Across the Roman Empire","date":"May 12–13, 2016","venue":"Getty Villa","text":"A tour of Roman mosaics with Nancy led to a shared meal inspired by the kitchens of Syria, Carthage, Gaul and Rome.","url":"https://www.getty.edu/visit/cal/events/ev_1018.html"},{"title":"Feasts and Opulence in Roman Gaul","date":"Dec 4–5, 2014 & Jul 23–24, 2015","venue":"Getty Villa","text":"Nancy paired the silver treasure of Berthouville with a visit to the herb garden and a lesson in baking oat and spelt bread.","url":"https://www.getty.edu/art/exhibitions/ancient_luxury/"},{"title":"A Renaissance in Dining: Culture and Cuisine of the Northern Italian Courts","date":"May 14–15, 2015","venue":"Getty Center","text":"Nancy used illuminated manuscripts from northern Italy to introduce courtly dining customs before guests cooked from Renaissance recipes.","url":"https://www.getty.edu/visit/cal/events/ev_361.html"},{"title":"A Victorious Banquet","date":"Sep 26–27, 2013","venue":"Getty Villa","text":"Nancy traced the exploits of Greek and Roman athletes and warriors through ancient objects, then led guests in preparing a victory feast.","url":"https://www.getty.edu/visit/calendar/days/09272013.html"},{"title":"Gothic Desserts","date":"Mar 1–2, 2012","venue":"Getty Center","text":"Nancy and Robin Trento took guests from the pages of Gothic manuscripts to a tasting of sweets once served at medieval courts.","url":"https://www.getty.edu/art/exhibitions/gothic_grandeur/events.html"},{"title":"The King’s Table: A Culinary Workshop","date":"Dec 9 & 11, 2010","venue":"Getty Center","text":"Nancy and Robin Trento explored French banquets in illuminated manuscripts and recreated a feast with a menu developed alongside Maite Gomez-Rejón.","url":"https://www.getty.edu/art/exhibitions/imagining_past_france/events.html"},{"title":"Food in Art: Feasting and Banquets","date":"Feb 27, 2010","venue":"Getty Center","text":"Nancy and Lilit Sadoyan opened the Food in Art series by exploring how artists portrayed the rituals of banqueting.","url":"https://www.getty.edu/art/exhibitions/focus_tasteful_pictures/events.html"},{"title":"The Spectacle of French Cuisine from Renaissance to Revolution","date":"Jul 30 & Aug 13, 2009","venue":"Getty Center","text":"Nancy and Maite Gomez-Rejón paired French bronzes and landscapes with a lunch that guests prepared from historic recipes.","url":"https://www.getty.edu/art/exhibitions/cast_in_bronze/events.html"},{"title":"Art and Gastronomy of Baroque Italy","date":"Feb 12 & Mar 5, 2009","venue":"Getty Center","text":"Nancy and Maite Gomez-Rejón introduced the art of Bologna before guests gathered to cook and share a Baroque Italian lunch.","url":"https://www.getty.edu/art/exhibitions/captured_emotions/events.html"}];

const pic=s=>s;
const bookingURL='https://www.artmusela.com/talks-and-tours-request-form',instagram='https://www.instagram.com/thekitchenbuzzz/';
const openIn='target="_blank" rel="noopener noreferrer"';
const out=(url,label,cls='under')=>`<a class="${cls}" href="${esc(url)}" ${openIn}>${esc(label)}&nbsp;${outIcon}</a>`;
const book=(label='Book through Art Muse LA')=>out(bookingURL,label,'cta');
const image=(src,alt,fast=false)=>`<img loading="${fast?'eager':'lazy'}" src="${esc(pic(typeof src==='number'?'/photos/'+src+'.jpg':src.startsWith('/')||src.startsWith('blob:')?src:'/art/'+src+'.jpg'))}" alt="${esc(alt)}" decoding="async">`;
const heading=(label,name,url,link)=>`<div class="bar"><div><small>${label}</small><h2>${name}</h2></div>${url?`<a href="${url}">${link} →</a>`:''}</div>`;
const pageHead=(eyebrow,title,intro)=>`<div class="intro"><small>${eyebrow}</small><h1>${title}</h1><p>${intro}</p></div>`;
const tourHint=`<p class="fine">In the Comments field, write “I’d like Nancy Real as our guide.” Art Muse LA will confirm availability.</p>`;
const tours=(full=false)=>`<section class="duo visit"><div class="duophoto">${image(full?'tour':2821,full?'Nancy and a tour group at the Getty Villa':'Nancy leading a discussion in front of a carved marble sarcophagus',full)}</div>
<div><small>Private museum tours · Los Angeles</small><${full?'h1':'h2'}>Walk the galleries <em>with Nancy</em></${full?'h1':'h2'}>
<p>What can the figures on a Greek vase tell us about a dinner party? Join art historian Nancy Real for a closer look at the objects and people behind the art.</p>
${full?'<p>Choose the Getty Center, the Getty Villa or LACMA, including the David Geffen Galleries. For the Lucas Museum of Narrative Art, choose “Other” and add the museum name to your request.</p><p>Tours are available in English, Italian, French and Spanish.</p>':''}
<div class="actions">${book()}${full?'':'<a href="/tours/">Tour details</a>'}</div>${tourHint}</div></section>`;

const paintings=[
 [6132,'Spring','Lawrence Alma-Tadema','1894','Girls wearing wreaths and carrying baskets of spring flowers'],
 [6006,'Still Life with Apples','Paul Cézanne','1893–94','Apples, pottery and a folded cloth on a table']
];
const legend=j=>`<i>${paintings[j][1]}</i> (detail), ${paintings[j][3]}<br>${paintings[j][2]} · The J. Paul Getty Museum`;
const opening=`<section class="opener"><div class="letter"><small>Nancy Real’s</small><h1>Brushes<br><em>&amp; Bites</em></h1>
<p>Explore art with Los Angeles museum guide Nancy Real, then pull up a chair for a recipe from her kitchen.</p>
<div class="actions">${book('Book a tour via Art Muse LA')}<a href="/recipes/">Explore recipes</a></div>
<a class="watch" href="/reels/"><span aria-hidden="true">${playIcon}</span> Watch Nancy in the galleries</a></div>
<figure class="painting"><div class="canvas">${paintings.map(([id,t,n,d,a],j)=>image(id,a,j===0)).join('')}</div>
<figcaption><span class="legend">${legend(0)}</span><button type="button" class="swap" aria-label="Change painting" title="Change painting"><span>01 / 02</span> →</button></figcaption></figure></section>`;
const clips=[
['camille','C9yGFfYyGSD','1,597','Getty Center','Camille Claudel’s portraits'],
['pottery','C_Ly2b_SUwq','1,175','Getty Villa','Reading a Greek drinking cup'],
['giza','DgLAU-lNjPj','1,178','Giza','At the pyramids'],
['ramses','DgAGvHaBdO_','1,099','Abu Simbel','Inside the temple of Ramesses II'],
['jonathan','DW6vORODoDj','31K','Québec City','Is Jonathan real?'],
['kom','DgERo3EI8a5','19.9K','Kom Ombo','At the Crocodile Museum'],
['garden','Cnm3XPjAVyW','8,934','Getty Center','The garden and waterfall'],
['bellini','CjJQzi5Ap3S','8,814','Milan','The Bellinis’ Saint Mark in Alexandria'],
['lacma','DLnOfTDpGaz','4,451','LACMA','A first look at the David Geffen Galleries'],
['nefertari','Dgprs3oAjed','3,906','Abu Simbel','The temple of Nefertari'],
['villa','DLvfLHGhPsb','3,462','Getty Villa','The Villa reopens'],
['edfu','DgP8yT1tHqW','3,213','Edfu','Reading the temple walls'],
['horus','DgIpm9VtS74','2,933','Edfu','The temple of Horus'],
['tapa','DdhCKeLgI4b','2,142','Getty Center','How bark becomes tapa cloth'],
['museum','DgfxgSAAwsB','1,404','Giza','The black square at the Grand Egyptian Museum'],
['amphora','DFTv8IQSbfX','519','Getty Villa','A prize amphora from Athens'],
['nile','DgC2vObNbnS','230','The Nile','Seeing the temples from the river'],
['cairo','DgRuWT8tfbC','42.8K','Cairo','Fresh pomegranate juice'],
['artisan','DgYVnTDygbq','7,410','Cairo','An artisan at Khan el-Khalili']
];
const clipsGrid=ids=>`<div class="filmstrip">${ids.map(k=>{let [file,code,count,place,t]=clips[k];return `<a class="clip" href="${instagram}reel/${code}/" ${openIn} aria-label="Watch ${esc(t)} in ${place} on Instagram, ${count} views"><div class="poster">${image(file,'')}<span class="play" aria-hidden="true">${playIcon}</span><span class="views">${count} views</span></div><small>${place}</small><h3>${t}</h3></a>`}).join('')}</div>`;
const viewsNote='<p class="fine">Opens on Instagram · View counts from December 2026</p>';
const filmHome=`<section class="chapter films">${heading('On location · Instagram reels','A few minutes <em>with Nancy</em>','/reels/','All art reels')}${clipsGrid([0,2,4,5])}${viewsNote}</section>`;
const filmPage=()=>`${pageHead('Art reels · @thekitchenbuzzz','Through Nancy’s eyes','Stand beside Nancy as she guides a group through the Getty, or follow her from the pyramids at Giza to the rock-cut temples of Abu Simbel. Each reel opens on Instagram.')}
<section class="chapter">${heading('In the galleries and on the road','Nancy on camera')}${clipsGrid([0,2,1,3])}${viewsNote}</section>
<section class="chapter">${heading('Details worth a second look','Popular art &amp; architecture')}${clipsGrid([4,5,6,7,8,9,10,11])}</section>
<section class="chapter">${heading('From Athens to the Nile','Objects, craft &amp; ritual','/egypt/','All Egypt reels')}${clipsGrid([12,13,14,15])}</section>${tours()}`;
const egyptPage=()=>`${pageHead('Travel films · Egypt','Along the Nile','Follow Nancy inside the temples, out onto the Giza Plateau and into the markets of Cairo.')}
${heading('With Nancy','Pyramids &amp; temples','/reels/','All art reels')}${clipsGrid([2,3,5,9,11,12,14,16])}${viewsNote}
<section class="chapter">${heading('Food and craft','In the markets of Cairo')}${clipsGrid([17,18])}</section>`;
const artURL=a=>'https://artmusela.substack.com/p/'+a[2];
const shortDate=a=>date({d:a[0]});
const highlights=[[0,'chair','The curved plywood of an Eames chair','How did an everyday seat find its way into an art museum?'],[1,'book','Pages of the illuminated Stamheim Missal','A medieval manuscript and a painting by Harmonia Rosales tell two stories of creation.'],[6,'vase','A Greek painted vessel at the Getty Villa','What was it like to grow up in ancient Greece or Rome?']];
const articles=()=>`<div class="columns">${highlights.map(([k,img,alt,blurb])=>`<a class="feature" href="${artURL(artMuse[k])}" ${openIn}><div>${image(img,alt)}</div><small>${shortDate(artMuse[k])} · Art Muse LA</small><h3>${esc(artMuse[k][1])}&nbsp;${outIcon}</h3><p>${blurb}</p></a>`).join('')}</div>`;
const artPage=()=>`${pageHead('Nancy Real · Nancy DeLucia Real','Writing for <em>Art Muse LA</em>',`Nancy writes for ${out('https://www.artmusela.com/','Art Muse LA')}. The links below open her essays in the organization’s publication, <i>Art Muse LA Premium</i>, on Substack.`)}${articles()}
<section class="chapter">${heading('The archive','All '+artMuse.length+' essays')}<div class="essays">${artMuse.map(a=>`<a href="${artURL(a)}" ${openIn}><time datetime="${a[0]}">${shortDate(a)}</time><h3>${esc(a[1])}${a[2]==='the-allure-of-a-drinking-glass'?'<small>Subscriber article</small>':''}</h3>${outIcon}</a>`).join('')}</div></section>${tours()}`;
function readings(list){return `<div class="readings">${list.map(x=>`<div><small>${x.venue?esc(x.venue)+' · ':''}${esc(x.date||'The Iris')}</small><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p>${out(x.url,x.label||'Getty program record')}</div>`).join('')}</div>`}
const bread=()=>`<section class="duo bakery"><div class="duophoto">${image(get(4631).photos[0],'Nancy’s loaf of oat and spelt bread')}</div><div><small>From the Getty Villa to your kitchen</small><h2>Bread for a <em>Roman feast</em></h2><p>A collection of Roman silver led Nancy to a simple question. What did the guests eat? In her Getty Villa workshop, they baked a loaf with oats and spelt. Here’s how to make it at home.</p><div class="actions"><a class="cta" href="${get(4631).path}">Bake the bread</a><a href="/getty/">Explore the Getty archive</a></div></div></section>`;
const gettyPage=()=>`${pageHead('The Getty Center &amp; Getty Villa','Art at the table','As a museum educator, Nancy took visitors from the galleries to the kitchen. A Roman mosaic could inspire a banquet. An illuminated manuscript could suggest dessert.')}
<div class="panorama">${image(4311,'Nancy discussing a painting at the Getty',true)}${image(4481,'Detail of a painted banquet by Veronese')}${image(2814,'The courtyard garden at the Getty Villa')}</div>
<section class="chapter">${heading('The Iris · Getty’s former blog','Essays by Nancy')}<p class="context">The original pages are no longer online. One essay is available as a reprint. The other links lead to the artworks or program Nancy wrote about.</p>${readings(getty.essays)}</section>
<section class="chapter">${heading('Research &amp; recipes','Contributions to Getty stories')}${readings(getty.credits)}</section>
${bread().replace('<a href="/getty/">Explore the Getty archive</a>','')}
<section class="chapter">${heading('Past programs · 2009–2017','Eleven Getty courses &amp; workshops','/classes/','Class photos')}${readings(courses)}</section>
<p><a class="under" href="/courses-tours/">Browse Nancy’s original program archive →</a></p>${tours()}`;
const feed=`<section class="chapter feed">${heading('Selected posts · Instagram','From Nancy’s camera')}<div class="moments">${[
 ['geffen','DeHqy7Rg9Gw','David Geffen Galleries at LACMA'],
 [get(7158).photos[0],'DPU1_aLgV-C','Gnocchi with peas and sun-dried tomatoes'],
 ['lucas','DfSaeAXg-pd','Little Red Riding Hood at the Lucas Museum'],
 ['tour','DeNV47nyFFD','A group on an Art Muse LA tour at the Getty Villa'],
 [get(7271).photos[0],'DYia1pPhZyz','Cherry cobbler'],
 ['north','DcPly27g0C5','North Cape by Peder Balke at the Getty Center']
].map(([img,slug,alt])=>`<a href="${instagram}p/${slug}/" ${openIn} aria-label="${alt} on Instagram">${image(img,alt)}</a>`).join('')}</div>${out(instagram,'Follow @thekitchenbuzzz')}</section>`;
const about=()=>`<section class="duo profile"><div class="duophoto">${image(4311,'Nancy in the Getty galleries',true)}</div><div><small>Art historian · Museum educator · Cook</small><h1>Nancy <em>Real</em></h1><p>Nancy DeLucia Real learned to cook alongside her grandmother in Italy. In Los Angeles, she spent 15 years as a museum educator at the J. Paul Getty Museum, developing courses that brought the history of food into the galleries.</p><p>A founding member of Art Muse LA, Nancy leads tours in English, Italian, French and Spanish. Her Los Angeles stops include the Getty Center, the Getty Villa, LACMA’s David Geffen Galleries and the Lucas Museum of Narrative Art.</p>${out('https://www.artmusela.com/our-team','Meet the Art Muse LA team')}</div></section>
<section class="duo profile kitchen"><div class="duophoto">${image(2198,'Nancy in her kitchen')}</div><div><small>In the kitchen</small><h2>The Kitchen Buzzz</h2><p>In 2011, Nancy launched The Kitchen Buzzz to share recipes and cooking videos. She has taught at the Italian Cultural Institute, Williams Sonoma and Sur La Table. Her archive lives here, from homemade pasta to lemon and almond cake.</p><div class="actions"><a class="cta" href="/recipes/">Explore recipes</a><a href="/videos/">Cooking videos</a></div></div></section>${tours()}`;
if(path==='/'){
 setPage(opening+filmHome+tours()+`<section class="chapter">${heading('Art Muse LA · Selected essays','The art of looking','/art/','All 10 essays')}${articles()}</section>`+bread()+`<section class="chapter">${heading('The Kitchen Buzzz','From Nancy’s kitchen','/recipes/','All '+posts.length+' posts')}<div class="catalog favorites">${[19,26,1661].map(get).map(recipeTile).join('')}</div></section><section class="chapter">${heading('Recipe index','Browse by category','/categories/','All '+indexNames.length+' categories')}<div class="directory">${categoryLinks(['Appetizers / Starters','Salads','Vegetables','Pastas, Rice & Legumes (Beans & Grains)','Cakes & Cupcakes','Holidays'])}</div></section><section class="chapter recent">${heading('The latest recipes','New at the table','/recipes/','Search the archive')}${posts.slice(0,4).map(row).join('')}</section>`+feed);bindPhotos()
}else if(path==='/reels/'){setPage(filmPage())
}else if(path==='/egypt/'){setPage(egyptPage())
}else if(path==='/getty/'){setPage(gettyPage())
}else if(path==='/art/'){setPage(artPage())
}else if(path==='/about/'){setPage(about())
}else if(['/services/','/tours/','/contact/'].includes(path)){
 setPage(tours(true)+`<section class="chapter">${heading('See a tour in action','Inside the galleries','/reels/','All art reels')}${clipsGrid([0,1,15,8])}${viewsNote}</section><section class="chapter"><small>For recipe questions</small><h2>Get in touch</h2><a class="under" href="mailto:thekitchenbuzzz@gmail.com">thekitchenbuzzz@gmail.com</a></section>`)

}else if(path==='/categories/'){
setPage(`<section class="section"><small>The Kitchen Buzzz</small><div class="bar"><h1>Category index</h1><a href="/recipes/">Search all ${posts.length} posts</a></div><div class="directory full">${categoryLinks(indexNames)}</div></section>`);
}else if(path==='/recipes/'){
const options=a=>[...new Set(a)].map(x=>`<option>${esc(x)}</option>`).join('');
setPage(`<section class="section"><small>${posts[posts.length-1].d.slice(0,4)} – ${posts[0].d.slice(0,4)} &nbsp; · &nbsp; Latest post ${date(posts[0])}</small><div class="bar"><h1>Recipe archive</h1><a href="/categories/">Category index</a></div><div class="pills">${["All","Salads","Vegetables","Meats","Fish & Shellfish","Cakes & Cupcakes","Holidays"].map(x=>`<button type="button" data-cat="${esc(x==="All"?"":x)}">${esc(x)}</button>`).join("")}</div><div class="filters"><input id="search" type="search" aria-label="Search recipes" placeholder="Search recipes or ingredients"><select aria-label="Category"><option value="">All categories</option>${options(posts.flatMap(i=>i.c).sort())}</select><select aria-label="Year"><option value="">All years</option>${options(posts.map(i=>i.d.slice(0,4)))}</select><button>Clear</button></div><div class="photo-controls"><p aria-live="polite"></p><label>View<select id="photo-order"><option value="newest">Newest first</option><option value="first">Photos first</option><option value="only">Only posts with photos</option></select></label></div><div id="list" class="catalog"></div><button id="more">Show more</button></section>`);
const [q,c,y,reset]=main.querySelectorAll('.filters input,.filters select,.filters button'),more=document.getElementById('more'),params=new URLSearchParams(location.search);let limit=30;
const order=main.querySelector('#photo-order');
order.value=['first','only','newest'].includes(params.get('view'))?params.get('view'):'newest';
order.onchange=change;
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
q.value=params.get('q')||'';c.value=params.get('category')||'';y.value=params.get('year')||'';
const pills=main.querySelectorAll('.pills button');for(const pill of pills)if(pill.dataset)pill.onclick=()=>{c.value=pill.dataset.cat;change()};
function show(){for(const pill of pills)if(pill.dataset)pill.setAttribute("aria-pressed",String(c.value===pill.dataset.cat));const terms=norm(q.value.trim()).split(/\s+/),match=posts.filter(i=>(!c.value||i.c.includes(c.value))&&i.d.startsWith(y.value)&&terms.every(t=>norm(i.t+' '+i.b.replace(/<[^>]*>/g,' ')).includes(t)));if(order.value==='only'){
 for(let k=match.length-1;k>=0;k--)if(!photosOf(match[k]).photos.length)match.splice(k,1)
}else if(order.value==='first'){
 match.sort((a,b)=>Number(photosOf(b).photos.length>0)-Number(photosOf(a).photos.length>0))
}
main.querySelector('p').textContent=match.length?match.length+' '+(match.length===1?'post':'posts'):'No results. Try another ingredient or clear the filters.';main.querySelector('#list').innerHTML=siteMarkup(match.slice(0,limit).map(recipeTile).join(''));bindPhotos();more.hidden=match.length<=limit;
 more.textContent=more.hidden?'Show more':'Show '+Math.min(30,match.length-limit)+' more · '+(match.length-limit)+' remaining'
}
function change(){limit=30;show();try{history.replaceState(null,'','?'+new URLSearchParams({q:q.value,category:c.value,year:y.value,view:order.value}))}catch(e){}}
q.oninput=c.onchange=y.onchange=change;reset.onclick=()=>{q.value=c.value=y.value='';order.value='newest';change()};more.onclick=()=>{limit+=30;show()};show();if(location.hash)q.focus();
}else if(post){
const i=post,{cover,extras}=photosOf(i);setPage(`<article><small>${i.kind==='post'?date(i):'The Kitchen Buzzz · Archive'}</small><h1>${esc(i.t)}</h1>${i.c.map(x=>`<a href="/recipes/?category=${encodeURIComponent(x)}">${esc(x)}</a>`).join(' · ')}<p><button onclick="print()">Print</button> &nbsp; ${i.kind==='post'&&i.id!=='4980'?`<a href="${i.u}" target="_blank" rel="noopener noreferrer">View original&nbsp;${outIcon}</a>`:''}</p>${cover?photoLink(i,cover,true):''}<div class="story">${i.id==='4980'?'<p><em>Past event · Registration closed in 2016.</em></p>'+i.b.replace(/<strong>FOR DETAILS, TOUR PRICE[\s\S]*?<\/strong>/i,''):i.b}</div>${extras.length?`<div class="gallery recipe-photos">${extras.map(s=>photoLink(i,s)).join('')}</div>`:''}${cover||extras.length||i.b.includes('<img')?`<dialog class="photo-viewer" aria-label="Photograph of ${esc(i.t)}"><button type="button">Close</button><img alt="${esc(i.t)}" referrerpolicy="no-referrer"></dialog>`:''}${i.comments.length?`<details><summary>Comments (${i.comments.length})</summary>${i.comments.map(x=>`<p><b>${esc(x.a)}</b> · ${x.d}<br>${esc(x.t)}</p>`).join('')}</details>`:''}<hr><a href="/recipes/">Browse the recipe archive</a></article>`);
bindDetailPhotos();
}else{const classes=path==='/classes/';setPage(`<section class="section"><h1>${classes?'Class photos':'All pages'}</h1>${pages.filter(i=>!classes||/^Class \d/.test(i.t)).sort((a,b)=>a.t.localeCompare(b.t)).map(row).join('')}</section>`)}


if(typeof document.body!=='undefined'){
 const header=document.querySelector('header'),toggle=header.querySelector('.hamb'),hero=main.querySelector('.painting');
 document.title=(path==='/'?'':(main.querySelector('h1')?.innerText||'Archive')+' · ')+'Nancy Real’s Brushes & Bites';
 for (const a of header.querySelectorAll('nav a')){
  if(new URL(a.href).pathname.slice(siteRoot.length)===(path==='/egypt/'?'/reels/':path))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 }
 function menu(open){header.classList.toggle('opened',open);toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Close navigation':'Open navigation')}
 menu(false);toggle.onclick=()=>menu(!header.classList.contains('opened'));
 header.onclick=e=>{if(e.target.closest('a'))menu(false)};
 document.onkeydown=e=>{if(e.key==='Escape'&&header.classList.contains('opened')){menu(false);toggle.focus()}};
 window.onscroll=null;window.onresize=null;
 if(hero){
  const prefers=window.matchMedia('(prefers-reduced-motion: reduce)'),button=hero.querySelector('.swap'),cap=hero.querySelector('.legend');
  let pending=false,chosen=null,frame=0;
  function refresh(){
   pending=false;
   const rect=hero.getBoundingClientRect(),t=prefers.matches?0:Math.min(1,Math.max(0,(Math.min(innerHeight*.38,hero.offsetTop)-rect.top)/(rect.height*.86)));
   hero.style.setProperty('--zoom',1+.17*t);
   const current=chosen??(t>.69?1:0);
   if(current!==frame){
    frame=current;hero.classList.toggle('second',frame===1);cap.innerHTML=legend(frame);
    button.querySelector('span').textContent=frame?'02 / 02':'01 / 02';
   }
   hero.querySelectorAll('img').forEach((img,n)=>img.setAttribute('aria-hidden',String(n!==frame)))
  }
  button.onclick=()=>{chosen=1-frame;cap.setAttribute('aria-live','polite');refresh()};
  window.onresize=refresh;window.onscroll=()=>{if(!pending){pending=true;requestAnimationFrame(refresh)}};refresh();
 }
}

