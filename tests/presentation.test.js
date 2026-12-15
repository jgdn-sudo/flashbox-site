import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import * as model from '../assets/js/calculator.js';

async function deckFixture(t, deck) {
  const base = new URL('../praesentation/'+deck+'/', import.meta.url);
  const html = await readFile(new URL('index.html',base),'utf8');
  const js = await readFile(new URL('deck.js',base),'utf8');
  const dom = new JSDOM(html, {url:'https://flashbox.test/', runScripts:'outside-only'});
  t.after(()=>dom.window.close());
  const w = dom.window;
  w.__model = model;
  w.eval(js.replace(/^import \* as model from '[^']+';/m,'const model = window.__model;'));
  const $ = id=>w.document.getElementById(id);
  const key = (el,key)=>el.dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
  const enter = value=>{
    $('gaester').value = value;
    $('gaester').dispatchEvent(new w.Event('input',{bubbles:true}));
  };
  return {w,$,key,enter};
}

for (const deck of ['pt-k7q3','std-r8n2']) {
  test(deck+' discloses the operating conditions and the minimum activity before and after the trial',async t=>{
    const {w,$,enter}=await deckFixture(t,deck);
    const doc=w.document;
    assert.deepEqual([...doc.querySelectorAll('.chips button')].map(b=>Number(b.dataset.g)),[500,600,800,1000]);
    assert.match(doc.querySelector('.benefits').textContent,/Uden internet aftaler vi med jer, hvordan personalet starter og lukker boksen/);
    assert.doesNotMatch(doc.querySelector('.benefits').textContent,/Passer sig selv|på stikket|træk stikket|slukker automatisk/i);
    const guarantee=doc.querySelector('[aria-label="Indtjeningsgaranti"]').textContent;
    assert.match(guarantee,/Stopper I tidligere.*forholdsmæssigt.*frem til og med den dag, I giver besked/);
    assert.match(guarantee,/højeste af jeres optjente andel og garantien/);
    enter('499');
    assert.match($('continuation').textContent,/mindst 500 gæster/);
    doc.querySelector('[data-g="500"]').click();
    doc.querySelector('[data-d="-1"]').click();
    assert.equal($('naetterOut').textContent,'1');
    assert.match($('continuation').textContent,/høje skøn.*52 ugers drift.*under 120 køb om måneden.*14 dages varsel.*faktiske køb/);
    assert.doesNotMatch($('continuation').textContent,/mindst 500/);
    doc.querySelector('[data-d="1"]').click();
    assert.doesNotMatch($('continuation').textContent,/høje skøn/);
    assert.match($('continuation').textContent,/faktiske køb/);
    enter('');
    assert.equal($('continuation').textContent,'');
  });
  test(deck+' accepts whole guest counts consistently and clears invalid estimates', async t=>{
    const {$,enter}=await deckFixture(t,deck);
    enter('555');
    assert($('gaester').checkValidity());
    assert.match($('annual').textContent,/kr\./);
    for(const input of ['555.1','-0.1','100001','']){
      enter(input);
      assert.equal($('annual').textContent,'—');
      assert.equal($('firstYear').textContent,'');
      assert.equal($('prints').textContent,'—');
    }
  });

  test(deck+' keeps offscreen slides inert and leaves play, video and inputs in control of their keys',async t=>{
    const {w,$,key}=await deckFixture(t,deck);
    const slides=[...w.document.querySelectorAll('.slide')];
    const active=()=>slides.filter(s=>!s.hasAttribute('inert'));
    assert.deepEqual(active(),[slides[0]]);
    if(deck==='std-r8n2') key(w.document.body,'ArrowRight');
    assert.deepEqual(active(),[$('film').closest('.slide')]);
    for(const el of [$('play'),$('film')]){
      assert(key(el,' '));
      assert(key(el,'ArrowRight'));
    }
    assert(key($('next'),' '));
    assert.deepEqual(active(),[$('film').closest('.slide')]);
    key(w.document.body,' ');
    key(w.document.body,'ArrowRight');
    assert.deepEqual(active(),[$('gaester').closest('.slide')]);
    assert(key($('gaester'),'ArrowLeft'));
    assert.deepEqual(active(),[$('gaester').closest('.slide')]);
    assert($('film').closest('[inert]'));
  });
}

for(const deck of ['pt-k7q3','std-r8n2']){
  test(deck+' parses the visible shortcut label identically to the button and rejects partial grouping',async t=>{
    const {w,$,enter}=await deckFixture(t,deck);
    const chip=w.document.querySelector('[data-g="1000"]');
    chip.click();
    const amounts=()=>['annual','monthly','firstYear','prints','perNight'].map(k=>$(k).textContent);
    const expected=amounts();
    enter(chip.textContent);
    assert.deepEqual(amounts(),expected);
    assert.equal(chip.getAttribute('aria-pressed'),'true');
    enter('1.00');
    assert.equal($('annual').textContent,'—');
    assert.equal(chip.getAttribute('aria-pressed'),'false');
    assert.match($('perNight').textContent,/1000 eller 1\.000/);
    enter('1 000');
    assert.deepEqual(amounts(),expected);
    assert($('gaester').checkValidity());
  });
  test(deck+' follows a slide link while the same presentation is open',async t=>{
    const {w,$}=await deckFixture(t,deck);
    $('next').click();
    assert.match($('count').textContent,/^2 /);
    const changed=new Promise(resolve=>w.addEventListener('hashchange',resolve,{once:true}));
    w.location.hash='1';
    await changed;
    assert.match($('count').textContent,/^1 /);
    assert(!$('deck').firstElementChild.hasAttribute('inert'));
    assert($('prev').disabled);
  });
}

for(const deck of ['pt-k7q3','std-r8n2']){
  test(deck+' retries a failed video preload and recovers from later playback errors',async t=>{
    const {w,$}=await deckFixture(t,deck);
    const film=$('film'),play=$('play');
    let loads=0,attempts=0;
    Object.defineProperty(film,'error',{value:{code:4}});
    film.load=()=>loads++;
    film.play=async()=>{if(++attempts===1)throw Error('offline')};
    play.click();
    await new Promise(resolve=>setTimeout(resolve,0));
    assert.equal(loads,1);
    assert(!play.disabled);
    play.click();
    assert.equal(loads,2);
    assert(film.controls);
    film.dispatchEvent(new w.Event('error'));
    assert(!play.disabled);
    assert(!play.classList.contains('hidden'));
    assert(!film.controls);
  });

  test(deck+' ignores cancelled and multi-touch swipes and hides unavailable fullscreen',async t=>{
    const {w,$}=await deckFixture(t,deck);
    assert($('fs').hidden);
    const swipe=(type,x,n=1)=>{
      const points=Array(n).fill({clientX:x,clientY:100});
      const event=Object.assign(new w.Event(type,{bubbles:true}),{touches:points,changedTouches:points});
      $('deck').dispatchEvent(event);
    };
    swipe('touchstart',300);swipe('touchcancel',150);swipe('touchend',100);
    assert.match($('count').textContent,/^1 /);
    swipe('touchstart',300,2);swipe('touchend',100);
    assert.match($('count').textContent,/^1 /);
    swipe('touchstart',300);swipe('touchend',100);
    assert.match($('count').textContent,/^2 /);
  });
}

for(const deck of ['pt-k7q3','std-r8n2']){
  test(deck+' supports keyboard navigation after a click without stealing browser shortcuts',async t=>{
    const {w,$,key}=await deckFixture(t,deck);
    $('next').click();
    $('next').focus();
    assert.match($('count').textContent,/^2 /);
    for(const modifier of ['altKey','ctrlKey','metaKey','shiftKey','repeat']){
      const event=new w.KeyboardEvent('keydown',{key:'ArrowRight',[modifier]:true,bubbles:true,cancelable:true});
      assert($('next').dispatchEvent(event));
      assert.match($('count').textContent,/^2 /);
    }
    assert.equal(key($('next'),'ArrowRight'),false);
    assert.match($('count').textContent,/^3 /);
    assert.equal(key($('prev'),'ArrowLeft'),false);
    assert.match($('count').textContent,/^2 /);
  });
}
