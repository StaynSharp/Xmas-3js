import {createLink,openLink} from './portable.js';
import {measure,measureRegion} from './measurement.js';
import {lang,t,bindScreen,bindText,bindCityText,cityDisplay,localizedURL,cityQuery,setLanguage} from './i18n.js';
import { loadArrival } from './arrival.js';
import { cities, LAPLAND, cityName, findCities, exactCity, cleanPlace, distance, makeLink, makeShortLink, readShortLink, inkPath, landmarkId } from './greeting.js';
import { advance, bearing, decodeRoute, encodeRoute, makeTrack, hasCoordinates } from './route.js';
import { unlockAudio, playCue, playAmbience, toggleMuted, isMuted } from './music.js';

const app = document.querySelector('#app');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const shell = (title, back = 'Back') => `<header class="header"><button class="text" data-back type="button">‹ ${back}</button><span class="wordmark">${title}</span></header>`;
let draft = { to:'',note:'',ink:[],from:LAPLAND,destination:null };
let teardown = () => {};
let clearScenery = () => {};
let unit = 'km';
let soundWanted = false;

function show(markup) {
  teardown();
  clearScenery();
  clearScenery = teardown = () => {};
  app.innerHTML = markup;
  bindScreen(app);
  window.scrollTo(0,0);
}
const $ = selector => app.querySelector(selector);
const on = (selector, action) => $(selector).addEventListener('click', action);
const label = (selector, value) => {
  if (selector === '#note-body' || selector === '#accessible-note') $(selector).textContent = value;
  else bindText($(selector),value);
};

function mountScenery(host, variant, ink = []) {
  let stopped = false, scenery, frame;
  let started;
  const previousScenery = clearScenery;
  const dispose = () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    scenery?.dispose();
  };
  clearScenery = () => { previousScenery(); dispose(); };
  import('./flight.js').then(({createFlight,createRoom}) => {
    if (stopped) return;
    scenery = variant === 'cover' ? createFlight(host,[]) : createRoom(host,ink,variant);
    if (!scenery) { host.dataset.unavailable = 'true'; host.dispatchEvent(new Event('scenery-unavailable')); return; }
    function draw(now) {
      if (stopped) return;
      started ??= now;
      scenery.draw(now,{approach:host.classList.contains('approach'),elapsed:(now-started)/1000});
      if (!reduced.matches) frame = requestAnimationFrame(draw);
    }
    draw(performance.now());
    host.scenery = scenery;
    host.dispatchEvent(new Event('scenery-ready'));
  }).catch(() => { host.dataset.unavailable = 'true'; host.dispatchEvent(new Event('scenery-unavailable')); });
  return dispose;
}


function home(invalid = false) {
  show(`<section class="screen hero">
    <div class="art" aria-hidden="true"></div>
    <button id="sound" class="text scene-sound" type="button">Play music</button>
    <div class="bottom">
      <p class="eyebrow">A CHRISTMAS DELIVERY</p>
      <h1>Christmas, Delivered</h1>
      <p class="lead">Someone on your mind this Christmas?</p>
      ${invalid ? '<p class="lead" role="status">This greeting link couldn’t be opened.</p>' : ''}
      <button class="button" id="make">Write your card</button>
    </div>
  </section>`);
  mountScenery($('.art'),'cover');
  bindSound('night');
  on('#make', () => { measure('write'); if (!isMuted()) unlockAudio(); compose(true); });
}

function mountCity(input, choices, initial, signal) {
  let selected = initial, timer, search;
  const displayPlace=place=>[cityDisplay(place),...((place?.label || '').split(', ').slice(1).map(value=>t(value)))].join(lang()==='zh'?' · ':', ');
  input.value = displayPlace(initial);
  window.addEventListener('greeting-language',()=>{
    if(selected) input.value=displayPlace(selected);
    close();
  },{signal});
  function close() {
    clearTimeout(timer);
    search?.abort();
    choices.replaceChildren();
  }
  signal.addEventListener('abort',close,{once:true});
  function set(place) {
    selected = place;
    input.value = displayPlace(place);
    input.dispatchEvent(new CustomEvent('place-selected',{detail:place}));
    close();
  }
  function append(city, alias) {
    const button = document.createElement('button');
    button.type = 'button';
    const translated=t(city.label);
    const display=cityDisplay(city);
    const localized=display!==cityName(city) ? translated.replace(/^[^·]+/,display+' ') : translated;
    button.textContent = lang()==='zh' && typeof alias==='string' && display===cityName(city) ? alias+' · '+localized : localized;
    button.addEventListener('click', () => { set(city); input.focus(); });
    choices.append(button);
  }
  input.addEventListener('input', () => {
    selected = null;
    close();
    const query = input.value.trim();
    if (!query) return;
    const local = findCities(cityQuery(query));
    local.forEach(city=>append(city));
    if (Array.from(query).length < 2) return;
    timer = setTimeout(async () => {
      const current = new AbortController();
      search = current;
      try {
        const response = await fetch('/api/cities?q='+encodeURIComponent(cityQuery(query)),{signal:current.signal});
        if (!response.ok) return;
        const matches = await response.json();
        if (!Array.isArray(matches) || current.signal.aborted || selected || input.value.trim() !== query) return;
        const catalogCities = matches.map(cleanPlace).filter(city => city && hasCoordinates(city));
        choices.replaceChildren();
        local.filter(place => !catalogCities.some(city => distance(place,city)<3 && cityName(place)===cityName(city))).forEach(append);
        catalogCities.forEach(city=>append(city,matches.find(item=>item.id===city.id)?.alias));
      } catch { /* Built-in cities and a custom city label remain available. */ }
    },240);
  });
  return { set, read: () => selected || exactCity(cityQuery(input.value)) || cleanPlace({label:input.value}) };
}

function mountSignature(canvas, ink) {
  const ctx = canvas.getContext('2d');
  let active = null, pointer = null;
  function paint() {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.lineWidth = 4;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.strokeStyle = '#74372b';
    ctx.stroke(new Path2D(inkPath(ink,canvas.width,canvas.height)));
  }
  function mark(event) {
    if (!active || active.length >= 108) return;
    const rect = canvas.getBoundingClientRect();
    const clamp = fraction => Math.round(Math.max(0,Math.min(1,fraction))*255);
    const x = clamp((event.clientX-rect.left)/rect.width);
    const y = clamp((event.clientY-rect.top)/rect.height);
    if (Math.abs(x-active.at(-2)) + Math.abs(y-active.at(-1)) < 3) return;
    active.push(x,y);
    paint();
  }
  canvas.addEventListener('pointerdown', event => {
    if (pointer !== null || ink.length >= 8 || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    pointer = event.pointerId;
    active = [];
    ink.push(active);
    mark(event);
  });
  canvas.addEventListener('pointermove',event => { if (event.pointerId === pointer) mark(event); });
  function end(event) {
    if (event.pointerId !== pointer) return;
    mark(event);
    pointer = active = null;
  }
  canvas.addEventListener('pointerup',end);
  canvas.addEventListener('pointercancel',end);
  canvas.addEventListener('lostpointercapture',end);
  paint();
  return () => { ink.length = 0; active = pointer = null; paint(); };
}

function compose(enter = false) {
  show(`<section class="screen hearth-screen">
    ${shell('By the fire')}
    <button id="sound" class="text scene-sound" type="button">Play music</button>
    <div class="form-art" aria-hidden="true"></div>
    ${enter && !reduced.matches ? '<div class="approach"><button class="text scene-sound" type="button">Skip opening</button></div>' : ''}
    <button id="log" class="scene-object" type="button" aria-label="Put a log on the fire"><span>Firewood</span></button>
    <div class="hearth-actions"><button id="write" class="text" type="button">Pick up the card</button></div>
    <dialog class="stationery" aria-labelledby="card-heading">
    <form class="composer">
      <button id="close-card" class="text" type="button" aria-label="Put the card down">×</button>
      <h1 id="card-heading" tabindex="-1" autofocus>Dear…</h1>
      <div class="fields">
        <label>To <input id="to" required maxlength="48" placeholder="Your friend’s name"></label>
        <label>Your message <textarea id="note" required maxlength="500" rows="3" placeholder="I’m thinking of you this Christmas…"></textarea></label>
      </div>
      <details><summary>Sign the tag <small>· optional</small></summary>
        <div class="details-body">
          <canvas class="signature" aria-label="Optional signature drawing area" width="400" height="116"></canvas>
          <div class="field-actions"><button type="button" class="text" id="clear-ink">Clear drawing</button></div>
        </div>
      </details>
      <details><summary>Choose the flight cities <small>· optional</small></summary>
        <div class="details-body">
          <label>From <input id="from" autocomplete="off" maxlength="80" placeholder="Rovaniemi, Finnish Lapland"></label>
          <div id="from-matches" class="suggestions"></div>
          <div class="field-actions"><button type="button" id="locate" class="text">Suggest my city</button><button type="button" id="lapland" class="text">Use Lapland</button></div>
          <p id="lookup" class="status" aria-live="polite"></p>
          <label class="origin-confirm"><input type="checkbox" id="personal-origin"> Show distance from this city on the card</label>
          <label>To city <input id="destination" autocomplete="off" maxlength="80" placeholder="Search or enter a city"></label>
          <div id="to-matches" class="suggestions"></div>
          <p class="hint">Choose a city from the list to see its arrival.</p>
          <div id="arrival-proof" hidden>
            <canvas width="360" height="220" hidden></canvas>
            <span role="status"></span>
            <button type="button" class="text" hidden>Try again</button>
          </div>
        </div>
      </details>
      <details><summary>A little light after the letter</summary>
        <label>Choose a shape<select id="shape"><option value="star">Star</option><option value="heart">Heart</option><option value="infinity">Infinity</option><option value="initial">Initial</option><option value="tree">Christmas tree</option><option value="snowflake">Snowflake</option><option value="none">No surprise</option></select></label>
      </details>
      <p class="data-credit">Short links are encrypted at rest and auto-deleted after 90 days. We never store contacts or emails.</p>
      <p class="data-credit">City search data by <a href="https://www.geonames.org/" target="_blank" rel="noopener">GeoNames</a> · <a href="/recipe-data/NOTICE.txt" target="_blank" rel="noopener">Natural Earth / CC BY 4.0</a></p>
      <button class="button" type="submit">Wrap the card</button>
    </form>
    </dialog>
  </section>`);
  mountScenery($('.form-art'),'composer',draft.ink);
  const approach = $('.approach');
  if (approach) {
    const stopApproach = mountScenery(approach,'cover');
    const roomControls = [...$('.hearth-screen').children].filter(child => child !== approach);
    roomControls.forEach(child => { child.inert = true; });
    const finishApproach = () => {
      const focused = approach.contains(document.activeElement);
      stopApproach();
      approach.remove();
      roomControls.forEach(child => { child.inert = false; });
      if (focused) $('#write').focus({preventScroll:true});
    };
    approach.addEventListener('scenery-ready', () => { approach.classList.add('playing'); }, {once:true});
    approach.addEventListener('animationend', finishApproach, {once:true});
    approach.querySelector('button').addEventListener('click',finishApproach);
    approach.addEventListener('scenery-unavailable',finishApproach,{once:true});
  }
  let logs = 0;
  bindSound('hearth',enter);
  const dialog = $('.stationery');
  on('#write', () => dialog.showModal());
  on('#close-card', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  if (!enter) dialog.showModal();
  on('#log', () => {
    $('.form-art').scenery?.addLog(++logs);
    playCue('log');
  });
  $('.form-art').addEventListener('room-objects', ({detail}) => {
    for (const [id, point] of Object.entries(detail)) {
      const button = $('#'+id);
      button.style.left = `${point.x * 100}%`;
      button.style.top = `${point.y * 100}%`;
      button.dataset.placed = '';
    }
  });
  $('#to').value = draft.to;
  $('#note').value = draft.note;
  $('#shape').value=draft.shape||'star';
  const controller = new AbortController();
  const from = mountCity($('#from'),$('#from-matches'),draft.from,controller.signal);
  const personalOrigin=$('#personal-origin');
  personalOrigin.checked=Boolean(draft.personalOrigin);
  for(const event of ['input','place-selected']){
    $('#from').addEventListener(event,()=>{personalOrigin.checked=false;});
  }
  const destination = mountCity($('#destination'),$('#to-matches'),draft.destination,controller.signal);
  const proof = $('#arrival-proof');
  const destinationInput = $('#destination');
  const retry = proof.querySelector('button');
  const image = proof.querySelector('canvas');
  let revision = 0, verified = null;
  async function checkArrival(place) {
    const token = ++revision;
    verified = null;
    image.hidden = retry.hidden = true;
    proof.hidden = !place;
    if (!place) return;
    const current = () => token === revision && proof.isConnected;
    const status = text => bindText(proof.querySelector('span'),text);
    if (!hasCoordinates(place)) return status('Choose a city from the list to see its arrival.');
    status('Preparing the skyline…');
    let scene;
    try {
      const [model,{createFlight}] = await Promise.all([loadArrival(place),import('./flight.js')]);
      if (!current()) return;
      if (!model) throw new Error('Missing skyline');
      // Use the real arrival camera for a single frame, then release the extra context.
      const host=document.createElement('div');
      host.className='proof-stage';
      document.body.append(host);
      try {
        scene=createFlight(host,[],model);
        if (!scene) throw new Error('Missing WebGL');
        scene.draw(3200,{village:true,delivery:true,elapsed:3.2});
        image.getContext('2d').drawImage(host.querySelector('canvas'),0,0,image.width,image.height);
      } finally {
        scene?.dispose();
        host.remove();
      }
      verified=place;
      image.hidden=false;
      status(model.label);
    } catch {
      if (current()) {
        status('We couldn’t load this skyline.');
        retry.hidden=false;
      }
    }
  }
  retry.onclick=()=>checkArrival(destination.read());
  destinationInput.addEventListener('place-selected',event=>checkArrival(event.detail));
  destinationInput.addEventListener('input',()=>checkArrival(null));
  if (draft.destination) {
    destinationInput.closest('details').addEventListener('toggle',event=>{
      if (event.target.open && !verified) checkArrival(destination.read());
    });
  }
  const clear = mountSignature($('.signature'),draft.ink);
  const stopSound = teardown;
  teardown = () => { stopSound(); controller.abort(); };
  on('#clear-ink',clear);
  on('#lapland',() => { from.set(LAPLAND); label('#lookup',''); });
  on('#locate', async () => {
    const button = $('#locate');
    const input = $('#from');
    const original = input.value;
    button.disabled = true;
    label('#lookup','Looking for your approximate city…');
    const lookup = new AbortController();
    const abortLookup = () => lookup.abort();
    controller.signal.addEventListener('abort',abortLookup,{once:true});
    const timer = setTimeout(abortLookup,4000);
    try {
      const response = await fetch('/api/location', {signal:lookup.signal});
      if (!response.ok) throw new Error('No city');
      const place = cleanPlace(await response.json());
      if (!place || !button.isConnected) return;
      if (input.value === original) {
        from.set(place);
        label('#lookup','Check this suggestion before you send.');
      } else label('#lookup','Your city entry was kept.');
    } catch {
      if (button.isConnected) label('#lookup','City suggestion is unavailable. Enter your city or use Lapland.');
    } finally {
      clearTimeout(timer);
      controller.signal.removeEventListener('abort',abortLookup);
      button.disabled = false;
    }
  });
  on('[data-back]', () => { remember(); home(); });
  function remember() {
    draft.to = $('#to').value.trim();
    draft.note = $('#note').value.trim();
    draft.shape=$('#shape').value;
    const origin=from.read();
    draft.from = hasCoordinates(origin) ? origin : LAPLAND;
    draft.personalOrigin = hasCoordinates(origin) && personalOrigin.checked;
    draft.destination = destination.read();
  }
  $('form').addEventListener('submit', async event => {
    event.preventDefault();
    remember();
    for (const [key, description] of [['to','Enter a name.'],['note','Write a message.']]) {
      const input = $('#'+key);
      input.setCustomValidity(draft[key] ? '' : t(description));
      if (!input.reportValidity()) return;
    }
    if (draft.destination && (!verified || verified.label!==draft.destination.label ||
        verified.lat!==draft.destination.lat || verified.lon!==draft.destination.lon)) {
      destinationInput.closest('details').open=true;
      const chosen=draft.destination;
      proof.scrollIntoView({block:'nearest'});
      await checkArrival(chosen);
      if (controller.signal.aborted || verified!==chosen || !dialog.open) return;
      remember();
      if (!draft.to || !draft.note) return;
    }
    flight({v:1,...draft}, false);
  });
  for (const key of ['to','note']) $('#'+key).addEventListener('input',event => event.target.setCustomValidity(''));
}

function formatKm(km) {
  if (km === null) return null;
  const value = Math.round(unit === 'km' ? km : km * .621371);
  return '≈ ' + new Intl.NumberFormat().format(value) + ' ' + unit;
}

function metric(card) {
  const points = decodeRoute(card.route);
  return formatKm(points.length > 1 ? makeTrack(points).length : distance(card.from,card.destination));
}

function bindSound(kind,start = false) {
  let stop = () => {}, playing = false;
  function sync() {
    label('#sound',playing ? 'Mute sound' : 'Tap for sound');
    $('#sound').setAttribute('aria-pressed',String(playing));
  }
  function begin() {
    if (isMuted()) toggleMuted();
    playing = true;
    soundWanted = true;
    stop = playAmbience(kind);
    sync();
  }
  on('#sound', () => {
    if (!playing) { unlockAudio(); begin(); }
    else { stop(); toggleMuted(); soundWanted = false; playing = false; sync(); }
  });
  if (start && !isMuted()) begin();
  else sync();
  const previous = teardown;
  teardown = () => { previous(); stop(); };
}

const isWeChat = () => /MicroMessenger/i.test(navigator.userAgent || '');
async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* Fall back to execCommand for older WebViews such as WeChat. */ }
  const area = document.createElement('textarea');
  area.value = text;
  area.readOnly = true;
  area.style.cssText = 'position:fixed;opacity:0;top:0;left:0;pointer-events:none';
  document.body.append(area);
  try {
    area.focus();
    area.setSelectionRange(0, text.length);
    return document.execCommand?.('copy') === true;
  } catch {
    return false;
  } finally {
    area.remove();
  }
}

const savedLinks = new WeakMap();
function share(card) {
  show(`<section class="screen delivery">
    <div class="delivery-scene art" aria-hidden="true"></div>
    <div class="bottom">
      <p class="eyebrow">CHRISTMAS DELIVERY</p>
      <h1>Wrapped with love</h1>
      <p class="lead">Anyone with this link can open the greeting.</p>
      <div class="stack">
        <button class="button" id="share">Share greeting</button>
        <button class="button secondary" id="postcard">Share a public postcard</button>
        <div class="share-actions"><button class="text" id="copy">Copy link</button><button class="text" id="preview">Preview greeting</button><button class="text" id="edit">Edit</button></div>
      </div>
      <label class="link-label">Your greeting link<input class="share-field" id="link" readonly aria-label="Greeting link"></label>
      <p class="status" id="share-status" role="status"></p>
    </div>
  </section>`);
  const art = $('.art');
  let publicFile;
  // The export receives only Santa's distance, never the card or its route endpoints.
  const routePoints = decodeRoute(card.route);
  const flightKm = routePoints.length > 1 ? makeTrack(routePoints).length : distance(card.from,card.destination);
  const postage = Number.isFinite(flightKm) && flightKm >= 1 ? Math.round(flightKm) : null;
  async function bakePostcard() {
    const language = lang();
    publicFile = null;
    if (!art.scenery) return;
    try {
      const blob = await art.scenery.postcard(postage);
      if (blob && language === lang()) publicFile = new File([blob],'christmas-delivered.png',{type:'image/png'});
    } catch { /* The share button can retry the export. */ }
  }
  art.addEventListener('scenery-ready',bakePostcard,{once:true});
  mountScenery(art,'wrapped');
  let url;
  const linkField = $('#link');
  const isShortPath = link => {
    try { return /^\/g\/[A-Za-z0-9]{10}$/.test(new URL(link).pathname); } catch { return false; }
  };
  function refreshLanguage() {
    if (url && isShortPath(url)) prepare();
    else if (url) url = linkField.value = localizedURL(url);
    bakePostcard();
  }
  window.addEventListener('greeting-language',refreshLanguage);
  const stopShare = teardown;
  teardown = () => { window.removeEventListener('greeting-language',refreshLanguage); stopShare(); };
  const shareButton = $('#share');
  const copyButton = $('#copy');
  function ready(link, message) {
    if (!linkField.isConnected) return;
    url = linkField.value = isShortPath(link) ? link : localizedURL(link);
    shareButton.disabled = copyButton.disabled = false;
    bindText(shareButton,isWeChat()?'Copy link for WeChat':'Share greeting');
    bindText(copyButton,'Copy link');
    label('#share-status',message);
  }
  async function prepare() {
    shareButton.disabled = copyButton.disabled = true;
    label('#share-status','Preparing your short link…');
    const currentLang = lang();
    const snapshot=JSON.stringify({...card,lang:currentLang});
    let entry=savedLinks.get(card);
    if(entry?.snapshot!==snapshot){
      const payload={...card,shape:card.shape||'star',lang:currentLang};
      entry={snapshot,link:makeShortLink(payload,location.href)
        .then(shortUrl=>({url:shortUrl,short:true}))
        .catch(()=>createLink({...payload,lang:currentLang},location.href).then(fullUrl=>({url:fullUrl,short:false})))
        .catch(()=>({url:makeLink(payload,location.href),short:false}))};
      savedLinks.set(card,entry);
    }
    try {
      const result=await entry.link;
      ready(result.url,result.short?'Your link is ready.':'This full link contains the message. Share it privately.');
      if(!entry.counted){measure('link_ready');entry.counted=true}
    }catch{
      savedLinks.delete(card);
      bindText(shareButton,'Try again');
      shareButton.disabled=false;
      label('#share-status','Could not prepare this card. Try again.');
    }
  }
  prepare();
  $('#link').addEventListener('focus',event => event.target.select());
  async function copy() {
    if (await copyText(url)) {
      label('#share-status',isWeChat()?'Link copied — paste it in a WeChat chat to send.':'Link copied.');
      return;
    }
    const field = $('#link');
    field.hidden = false;
    field.focus();
    field.setSelectionRange?.(0, url.length);
    field.select();
    label('#share-status','Select and copy this link.');
  }
  on('#copy',()=>url && copy());
  on('#share',async () => {
    if (!url) return prepare();
    measure('share_intent');
    // WeChat's in-app navigator.share omits the card URL and cannot open contacts without JS-SDK.
    if (isWeChat()) { await copy(); return; }
    const data = {title: t('Christmas for ' + card.to), url};
    if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
      try { await navigator.share(data); return; } catch (error) { if (error.name === 'AbortError') return; }
    }
    await copy();
  });
  on('#postcard',async () => {
    measure('postcard_intent');
    try {
      const data = publicFile && {files:[publicFile],title:t('Send a little Christmas')};
      if (data && navigator.share && navigator.canShare?.(data)) {
        try { await navigator.share(data); return; } catch (error) { if (error.name === 'AbortError') return; }
      }
      const postcard = publicFile || await art.scenery?.postcard?.(postage);
      if (!postcard) throw new Error('Postcard unavailable');
      const url = URL.createObjectURL(postcard);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'christmas-delivered-postcard.png';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url),10000);
      label('#share-status','Public postcard saved. The card and signature stay on your greeting link.');
    } catch { label('#share-status','The postcard is unavailable on this device.'); }
  });
  on('#preview',() => beginDelivery(card,true));
  on('#edit',compose);
}

function receive(card, opened = false, preview = false, alreadyRead = false) {
  show(`<section class="screen delivery mailbox${opened ? '' : ' at-window'}">
    <button id="sound" class="text scene-sound" type="button">Play music</button>
    <div class="delivery-scene art" aria-hidden="true"></div>
    ${opened ? '' : '<button class="parcel-hit" id="open" aria-label="Unwrap the gift"></button>'}
    <div class="bottom">
      ${opened ? `<article class="letter"><p class="eyebrow" id="tag-name"></p><h2 tabindex="-1">Merry Christmas</h2><p id="note-body" aria-hidden="true"></p><p class="visually-hidden" id="accessible-note"></p>${card.ink.length ? '<svg class="signed-tag" viewBox="0 0 120 50" aria-label="Hand-drawn signature" role="img"><path pathLength="1" fill="none" stroke="#74372b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}</article>` : '<p class="eyebrow">A CHRISTMAS DELIVERY</p><h1 id="tag-name"></h1><p class="lead">Someone remembered you.</p>'}
      ${metric(card) ? '<div class="metric"><span id="distance"></span><button type="button" class="text" id="unit"></button></div>' : ''}
      <div class="stack">
        ${opened && !preview ? '<button class="button" id="reply">Make one for someone</button>' : ''}
        <button class="${opened ? 'text' : 'button secondary'}" id="watch">${opened ? 'Replay the flight' : 'Watch the flight'}</button>
        ${preview ? '<button class="text" id="back-share">Back to sharing</button>' : ''}
      </div>
    </div>
  </section>`);
  const host = $('.art');
  if (opened) mountScenery(host,'opened',card.ink);
  else {
    import('./window.js').then(({createWindow}) => {
      if (!host.isConnected) return;
      const view = createWindow(host,card,reduced.matches);
      if (!view) throw new Error('Window unavailable');
      clearScenery = () => view.dispose();
    }).catch(() => {
      if (!host.isConnected) return;
      host.closest('.mailbox').classList.remove('at-window');
      mountScenery(host,'wrapped',card.ink);
    });
  }
  bindSound('hearth',soundWanted);
  label('#tag-name','For ' + card.to);
  if (metric(card)) {
    function render() {
      const apart=card.personalOrigin ? distance(card.from,card.destination) : null;
      label('#distance',apart>=1 ? formatKm(apart)+' apart' : 'Santa flew '+metric(card));
      label('#unit',unit === 'km' ? 'Show mi' : 'Show km');
    }
    render();
    on('#unit',() => { unit = unit === 'km' ? 'mi' : 'km'; render(); });
  }
  if (opened) {
    label('#accessible-note',card.note);
    const placeholder = $('.signed-tag path');
    const strokes = card.ink.map(stroke => {
      const line = placeholder.cloneNode();
      line.setAttribute('d',inkPath([stroke],114,44));
      placeholder.before(line);
      return line;
    });
    placeholder?.remove();
    const letter = $('.letter');
    const chars = Array.from(card.note);
    let frame, revealed = false, removeLight;
    function reveal() {
      cancelAnimationFrame(frame);
      label('#note-body',card.note);
      strokes.forEach((line,i) => {
        line.style.strokeDashoffset = '0';
        if (!revealed && !reduced.matches && !alreadyRead) line.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:220,delay:i*230,fill:'backwards'});
      });
      if(!revealed && card.shape && card.shape!=='none') import('./surprise.js').then(({attachSurprise})=>{
        if(letter.isConnected){
          removeLight=attachSurprise(letter,card);
          const light=letter.nextElementSibling?.querySelector('.recipient-surprise-link');
          if(light && !preview)light.addEventListener('click',()=>{history.replaceState({returnToLetter:true},'');try{sessionStorage.setItem('oms_return','1')}catch{}});
          if(light && preview){light.target='_blank';light.rel='noopener noreferrer'}
        }
      }).catch(()=>{});
      revealed = true;
    }
    if (reduced.matches || alreadyRead) reveal();
    else {
      strokes.forEach(line => { line.style.strokeDasharray='1'; line.style.strokeDashoffset='1'; });
      const start = performance.now();
      const speed = Math.max(16,chars.length/4.2);
      function write(now) {
        const count = Math.floor(Math.max(0,now-start-430)/1000*speed);
        if (count >= chars.length) reveal();
        else { label('#note-body',chars.slice(0,count).join('')); frame = requestAnimationFrame(write); }
      }
      frame = requestAnimationFrame(write);
      letter.addEventListener('click',reveal,{once:true});
    }
    const stopSound = teardown;
    teardown = () => { cancelAnimationFrame(frame); removeLight?.(); stopSound(); };
    if (!preview) on('#reply', () => {
      measure('reply');
      history.pushState({writing:true},'','/?window=1&lang='+lang());
      draft = { to:'',note:'',ink:[],from:LAPLAND,destination:null };
      compose(true);
    });
  } else {
    const hotspot = $('#open');
    hotspot.innerHTML = '<span></span>';
    bindText(hotspot.firstChild,'Unwrap');
    on('#open',() => {
      if (!preview) {
        measure('unwrap');
        if (hasCoordinates(card.destination)) measureRegion(card.destination.lat,card.destination.lon);
      }
      if (!isMuted()) { unlockAudio(); soundWanted = true; }
      const stop = playCue('open');
      receive(card,true,preview);
      const previous = teardown;
      teardown = () => { previous(); stop(); };
      $('.letter h2').focus({preventScroll:true});
    });
    $('.art').addEventListener('parcel-position', event => {
      hotspot.style.left = `${event.detail.x * 100}%`;
      hotspot.style.top = `${event.detail.y * 100}%`;
    });
  }
  on('#watch',() => flight(card,true,preview,opened));
  if (preview) on('#back-share',() => share(card));
}

function closestCity(point, endpoints) {
  let nearest = null, range = 220;
  for (const city of [...cities,...endpoints.filter(Boolean)]) {
    const km = distance(point,city);
    if (km !== null && km < range) { nearest = city; range = km; }
  }
  return nearest;
}

function requestLandmark(card) {
  const destination = card.destination;
  if (!hasCoordinates(destination)) return null;
  if (!card.landmark) {
    const pending={value:null};
    pending.response=loadArrival(destination).then(model=>{pending.value=model;});
    return pending;
  }
  // Preserve pinned legacy OSM requests for greetings already in circulation.
  const query = new URLSearchParams({
    lat:destination.lat.toFixed(4),lon:destination.lon.toFixed(4),rev:'4'
  });
  if (card.landmark) query.set('id',card.landmark);
  if (destination.id) query.set('destinationId',destination.id);
  const pending = {value:null};
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(),18000);
  pending.response = fetch('/api/landmark?'+query,{signal:controller.signal})
    .then(response => response.ok ? response.json() : null)
    .then(result => {
      if (typeof result?.label === 'string' && Array.isArray(result.parts) && result.parts.length) pending.value=result;
    })
    .catch(() => {})
    .finally(() => clearTimeout(timer));
  return pending;
}

function beginDelivery(card, preview = false) {
  flight(card,true,preview);
}

function flight(card, viewer, preview = false, opened = false) {
  const from = hasCoordinates(card.from) ? card.from : LAPLAND;
  const destination = hasCoordinates(card.destination) ? card.destination : null;
  const landmark = requestLandmark(card);
  if (reduced.matches) {
    if (landmark) rooftop(card,viewer,preview,landmark,opened);
    else if (viewer) receive(card,opened,preview,opened);
    else share(card);
    return;
  }
  const saved = decodeRoute(card.route);
  const end = destination || advance(from,110,1800);
  const planned = [from,end];
  const replay = makeTrack(viewer ? (saved.length > 1 ? saved : [from,end]) : planned);
  const scenic = !destination && saved.length < 2;
  show(`<section class="screen globe-screen">
    <header class="header">${viewer ? '<span></span>' : '<button class="text" id="leave">‹ Back</button>'}<button class="text" id="sound">Play music</button></header>
    <div class="route-copy"><p class="eyebrow" id="route-sub"></p><h1 id="route-title"></h1><p id="flyover"></p></div>
    <div class="globe-art" aria-hidden="true"></div>
    <div class="flight-console">
      ${scenic ? '' : '<div class="distance-console"><div><strong id="odometer">0 km</strong><small>traveled</small></div><div><strong id="remaining"></strong><small>to destination</small></div><button id="unit" class="text">Show mi</button></div>'}
      <p class="hint" id="guidance" aria-live="polite"></p>
      <div class="stack">
      <button class="text" id="skip">${viewer && !destination ? (opened ? 'Back to the card' : 'Skip to the gift') : 'Skip to arrival'}</button></div>
    </div>
  </section>`);
  if (viewer) label('#route-title',`For ${card.to}`);
  else if(destination) bindCityText($('#route-title'),language=>cityDisplay(destination,language),[destination]);
  else label('#route-title','Christmas flight');
  bindCityText($('#route-sub'),language=>{
    const origin=cityDisplay(from,language);
    if(viewer && destination) return origin+' → '+cityDisplay(destination,language);
    if(language==='zh') return viewer ? '来自'+origin+'的圣诞礼物' : '从'+origin+'出发';
    return viewer ? 'A Christmas delivery from '+origin : 'Departing from '+origin;
  },[from,destination]);
  bindSound('flight',!viewer || soundWanted);

  const stopSound = teardown;
  let point = from, heading = bearing(from,end), total = 0, last = null, frame, engine;
  let cancelled = false, sampleTime = 0, trace = [from], replayPause = reduced.matches ? 0 : 1.65;
  const phase = viewer ? 'replay' : 'auto';
  let steering = 0;
  let replayKm = 0;
  let flyover = '';
  function update() {
    const nearby = closestCity(point, [from, destination]);
    const next = nearby;
    if (flyover !== next) {
      flyover=next;
      if(nearby) bindCityText($('#flyover'),language=>(language==='zh'?'飞越':'Over ')+cityDisplay(nearby,language),[nearby]);
      else label('#flyover','');
    }
    if (scenic) return;
    label('#odometer',formatKm(total));
    label('#remaining',formatKm(viewer ? Math.max(0,replay.length-total) : distance(point,end)));
    label('#unit',unit === 'km' ? 'Show mi' : 'Show km');
  }
  function land() {
    if (viewer && destination) return rooftop(card,true,preview,landmark,opened);
    if (viewer) {
      receive(card,opened,preview,opened);
      $(opened ? '.letter h2' : '#open').focus({preventScroll:true});
      return;
    }
    rooftop({...card,route:encodeRoute(planned)},false,false,landmark);
  }
  if (!scenic) on('#unit',() => { unit = unit === 'km' ? 'mi' : 'km'; update(); });
  if (!viewer) on('#leave',() => compose());
  on('#skip',land);
  update();
  let ready = false;
  import('./globe.js').then(({createGlobe}) => {
    if (cancelled) return;
    engine = createGlobe($('.globe-art'),from,destination,card.ink);
    if (!engine) $('.globe-art').dataset.unavailable = 'true';
  }).catch(() => { if (!cancelled) $('.globe-art').dataset.unavailable = 'true'; }).finally(() => { ready = true; });
  function tick(now) {
    const dt = Math.min(viewer ? 1 : .24,(now-(last ?? now))/1000);
    last = now;
    if (!ready) { frame = requestAnimationFrame(tick); return; }
    sampleTime += dt;
    if (replayPause > 0) {
      replayPause -= dt;
    } else if (phase === 'auto' || phase === 'replay') {
      const speed = replay.length/(reduced.matches ? 3.6 : 7.5);
      replayKm = Math.min(replay.length,replayKm+speed*dt);
      const next = replay.at(replayKm);
      const progress = replay.length ? replayKm/replay.length : 1;
      steering = reduced.matches ? 0 : Math.sin(progress*Math.PI*2)*.44;
      if (next.point) {
        if (viewer) total = replayKm;
        else total += distance(point,next.point);
        ({ point,heading } = next);
      }
      if (replayKm >= replay.length) {
        if (viewer && !opened && !destination) { rooftop(card,true,preview,landmark); return; }
        land(); return;
      }
    }
    if (sampleTime >= .24 && replayPause <= 0) {
      sampleTime = 0;
      trace = [...trace,point];
      update();
    }
    engine?.draw(point,heading,now,phase,steering,trace);
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
  teardown = () => { cancelled = true; cancelAnimationFrame(frame); engine?.dispose(); stopSound(); };
}

function rooftop(card, viewer = false, preview = false, landmark = null, opened = false) {
  let village = true;
  show(`<section class="screen roof-screen${village ? ' village-pass' : ''}">
    <div class="art" aria-hidden="true"></div>
    <div class="bottom"><p class="eyebrow" id="roof-stage"></p><h1 id="roof-title"></h1><p class="lead" id="roof-line"></p>
    <button id="skip" class="text">${opened ? 'Back to the card' : viewer ? 'Continue to gift' : 'Go to sharing'}</button>
    <button id="retry-scene" class="text" hidden>Try again</button>
    <p id="map-credit"  class="data-credit" hidden>Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> · <a href="https://openfreemap.org/" target="_blank" rel="noopener">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a></p></div>
  </section>`);
  if(card.destination) bindCityText($('#roof-title'),language=>cityDisplay(card.destination,language),[card.destination]);
  else label('#roof-title','Christmas in Lapland');
  const host = $('.art');
  let done = false, active = false, start, renderer, frame, timer, stop = () => {};
  function finish() {
    if (viewer) {
      receive(card,opened,preview,opened);
      if (opened) { $('.letter h2').focus({preventScroll:true}); return; }
    } else share({...card,landmark:landmarkId(landmark?.value?.id)});
  }
  function setStage() {
    label('#roof-stage',village ? 'Christmas for ' + card.to : 'AT THE ROOFTOP');
    label('#roof-line',village ? '' :
      viewer ? 'Your card has arrived.' : 'Santa has your card.');
  }
  function drop() {
    if (active) return;
    active = true;
    start = performance.now();
    if (soundWanted) stop = playCue('open');
    if (reduced.matches) renderer?.draw(start,{ roof:true,dropped:true,elapsed:1.25 });
    timer = setTimeout(finish,reduced.matches ? 0 : 1700);
  }
  function reachRoof() {
    if (viewer) { finish(); return; }
    village = false;
    start = performance.now();
    $('.roof-screen').classList.remove('village-pass');
    $('#map-credit').hidden=true;
    setStage();
    timer = setTimeout(drop,950);
  }
  setStage();
  let failed=false;
  on('#skip',()=>failed && !viewer && landmark ? compose() : finish());
  on('#retry-scene',()=>rooftop(card,viewer,preview,requestLandmark(card),opened));
  if (landmark) {
    label('#roof-line','Preparing the skyline…');
    $('#skip').disabled=true;
  }
  Promise.all([import('./flight.js'),landmark?.response]).then(([{createFlight}]) => {
    if (done) return;
    const model=landmark?.value;
    if (landmark && !model) throw new Error('Missing arrival');
    renderer=createFlight(host,card.ink,model);
    if (!renderer) throw new Error('Missing renderer');
    if (model) {
      label('#roof-line',model.label);
      host.dataset.skyline=model.skyline || model.wikidata || 'legacy';
      $('#map-credit').hidden=model.source!=='OpenStreetMap';
    }
    function draw(now) {
      let elapsed = reduced.matches ? 3.2 : start === undefined ? 0 : Math.max(0,(now-start)/1000);
      if (village && elapsed >= 6) { reachRoof(); if (done) return; elapsed = 0; }
      renderer.draw(now,{village,delivery:true,roof:!village,dropped:active,elapsed});
      start ??= performance.now();
      if (!reduced.matches) frame=requestAnimationFrame(draw);
    }
    draw(performance.now());
    $('#skip').disabled=false;
  }).catch(()=>{
    if (done) return;
    failed=true;
    measure('arrival_failed');
    label('#roof-line','We couldn’t load this skyline.');
    $('#retry-scene').hidden=false;
    $('#skip').disabled=false;
    if (!viewer && landmark) {
      bindText($('#skip'),'‹ Back');
    }
  });
  teardown = () => { done = true; clearTimeout(timer); cancelAnimationFrame(frame); stop(); renderer?.dispose(); };
}

let routeVersion = 0;
async function route() {
  const version = ++routeVersion;
  try {
    const currentUrl = new URL(location.href);
    const hasShortPath = /^\/g\/[A-Za-z0-9]{10}$/.test(currentUrl.pathname);
    const stored = hasShortPath || currentUrl.searchParams.has('g');
    if (stored) show('<section class="screen"><div class="bottom"><p role="status">Opening your card…</p></div></section>');
    const card = stored
      ? await readShortLink(location.href)
      : await openLink(location.hash);
    if (version !== routeVersion) return;
    if (hasShortPath && (card?.lang === 'zh' || card?.lang === 'en') && !currentUrl.searchParams.has('lang')) {
      setLanguage(card.lang);
    }
    if(card && history.state?.returnToLetter)receive(card,true,false,true);
    else if (card) beginDelivery(card);
    else if(new URL(location.href).searchParams.has('window')) home();
    else {
      show('');
      const {welcome}=await import('./welcome/main.js');
      if(version===routeVersion){await welcome();teardown=()=>{app.__welcomeCleanup?.();delete app.__welcomeCleanup}}
    }
  } catch (error) {
    if (version !== routeVersion) return;
    home(true);
    const status=$('[role=status]');
    if (error.code==='missing-key') bindText(status,'Check the full link, including the part after #.');
    else if (error.code==='not-found') bindText(status,'This card could not be found.');
    else if (['network','unavailable','timeout','rate-limit'].includes(error.code)) {
      bindText(status,'This greeting is unavailable. Please try again.');
      const retry=document.createElement('button');
      retry.className='button secondary';
      bindText(retry,'Try again');
      retry.onclick=route;
      status.after(retry);
    }
  }
}
window.addEventListener('popstate',()=>{
  if (history.state?.writing) { ++routeVersion; compose(true); }
  else route();
});
route();
