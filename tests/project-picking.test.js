import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// Exercise the shipped controller and scroll allocator with a deterministic RAF
// clock. The DOM double only supplies the browser surfaces these scripts use.
async function fixture({ reducedMotion = false } = {}) {
 const frames = new Map(), openedProjects = [], errors = [];
 let frameId = 0, document;
 class EventTarget {
  listeners = new Map();
  addEventListener(type, callback) {
   if (!this.listeners.has(type)) this.listeners.set(type, []);
   this.listeners.get(type).push(callback);
  }
  dispatch(type, event = {}) {
   event.type = type;
   event.target ??= this;
   event.preventDefault ??= () => { event.defaultPrevented = true; };
   for (const callback of this.listeners.get(type) || []) callback(event);
   return event;
  }
 }
 class Element extends EventTarget {
  constructor(tagName = 'div') {
   super(); this.tagName = tagName; this.children = []; this.dataset = {};
   this.style = {}; this.attributes = {}; this.offsetWidth = 360;
   this.offsetParent = {}; this.tabIndex = 0;
   const classes = new Set();
   this.classList = { add: name => classes.add(name), remove: name => classes.delete(name), contains: name => classes.has(name) };
  }
  append(...elements) { for (const element of elements) { element.parentElement = this; this.children.push(element); } }
  setAttribute(name, value) { this.attributes[name] = value; }
  focus(options) { document.activeElement = this; this.focusOptions = options; }
  scrollIntoView() {}
  closest(selector) {
   if (selector === 'button,a') return ['button', 'a'].includes(this.tagName) ? this : this.parentElement?.closest(selector);
   if (selector === 'a[href],#topBtn') return this.tagName === 'a' || this.id === 'topBtn' ? this : this.parentElement?.closest(selector);
   return null;
  }
  querySelectorAll(selector) {
   return this.children.flatMap(child => [
    ...((selector === '[data-project-field]' && child.dataset.projectField) || (selector === 'button' && child.tagName === 'button') ? [child] : []),
    ...child.querySelectorAll(selector),
   ]);
  }
 }
 document = new EventTarget(); document.documentElement = new Element('html');
 document.documentElement.lang = 'en'; document.createElement = tag => new Element(tag);
 const elements = Object.fromEntries(['projects', 'dollyStage', 'dollyNav', 'dollyCounter', 'projectDetailModal', 'projectDetailMain', 'projectDetailThumbs'].map(id => [id, new Element()]));
 document.getElementById = id => elements[id];
 const closeButton = new Element('button'), modal = elements.projectDetailModal;
 modal.append(closeButton);
 modal.querySelector = () => closeButton;
 const queryModal = modal.querySelectorAll.bind(modal);
 modal.querySelectorAll = selector => selector === '[data-project-close]' ? [closeButton] : queryModal(selector);
 const reduced = new EventTarget(); reduced.matches = reducedMotion;
 const window = new EventTarget();
 const projects = Array.from({ length: 5 }, (_, i) => ({ key: `project-${i}`, no: String(i + 1), title: `Project ${i + 1}`, meta: 'Architecture', cover: `project-${i}.webp` }));
 Object.assign(window, {
  document, window, scrollY: 1000, scrollX: 0, innerHeight: 1000, innerWidth: 1500,
  fetch: async () => ({ ok: true, json: async () => projects }),
  matchMedia: () => reduced,
  requestAnimationFrame: callback => { frames.set(++frameId, callback); return frameId; },
  MutationObserver: class { observe() {} },
  getComputedStyle: element => ({ visibility: element.style.visibility || 'visible' }),
  console: { error: error => errors.push(error) },
  PortfolioNavigation: { active: false, cancel() {} },
  ProjectGallery: { setProject: project => openedProjects.push(project.key), localize() {} },
 });
 window.addEventListener = window.addEventListener.bind(window);
 window.scrollTo = ({ top }) => { window.scrollY = top; };
 elements.projects.getBoundingClientRect = () => ({ top: 1000 - window.scrollY });
 const context = vm.createContext(window);
 vm.runInContext(fs.readFileSync(new URL('../projects-scroll.js', import.meta.url), 'utf8'), context);
 await vm.runInContext(fs.readFileSync(new URL('../projects-dolly.js', import.meta.url), 'utf8'), context);
 function frame() {
  const callbacks = [...frames.values()]; frames.clear();
  for (const callback of callbacks) callback(frameId * 1000 / 60);
  assert.deepEqual(errors, []);
 }
 function drain() { for (let i = 0; frames.size && i < 200; i++) frame(); assert.equal(frames.size, 0, 'animation must settle'); }
 function click(element) { const event = element.dispatch('click'); document.dispatch('click', event); }
 frame();
 return { window, document, elements, modal, closeButton, cards: elements.dollyStage.children, nav: elements.dollyNav.children, openedProjects, reduced, frame, drain, click, stats: () => window.DollyGallery.stats() };
}

test('every visible depth is clickable and focusable, while hidden cards cannot be activated by the UI', async () => {
 const f = await fixture();
 for (const index of [0, 1, 2]) { assert.equal(f.cards[index].style.pointerEvents, 'auto'); assert.equal(f.cards[index].tabIndex, 0); }
 for (const index of [3, 4]) { assert.equal(f.cards[index].style.visibility, 'hidden'); assert.equal(f.cards[index].style.pointerEvents, 'none'); assert.equal(f.cards[index].tabIndex, -1); }
 assert.ok(Number(f.cards[0].style.zIndex) > Number(f.cards[2].style.zIndex), 'foreground keeps ownership of overlapping pixels');
});

test('a distant pick uses the scroll playhead, paints the chosen card in front, then opens exactly its gallery once', async () => {
 const f = await fixture(), before = f.stats().position;
 f.click(f.cards[2]);
 assert.equal(f.stats().target, 2); assert.equal(f.stats().position, before); assert.deepEqual(f.openedProjects, []);
 f.frame();
 assert.ok(f.stats().position > before && f.stats().position < 2);
 assert.notEqual(f.cards[1].style.transform, f.cards[2].style.transform);
 for (let i = 0; f.stats().position !== 2 && i < 200; i++) f.frame();
 assert.equal(f.stats().position, 2); assert.deepEqual(f.openedProjects, [], 'the front pose is painted before the modal');
 f.frame(); f.drain();
 assert.deepEqual(f.openedProjects, ['project-2']); assert.equal(f.modal.attributes['aria-hidden'], 'false');
 f.click(f.closeButton);
 assert.equal(f.document.activeElement, f.cards[2]); assert.equal(f.cards[2].focusOptions.preventScroll, true); assert.equal(f.window.scrollY, 1000);
});

test('a later card pick replaces an in-flight pick without opening the stale project', async () => {
 const f = await fixture();
 f.click(f.cards[2]); f.frame(); f.click(f.cards[1]); f.drain();
 assert.equal(f.stats().position, 1); assert.deepEqual(f.openedProjects, ['project-1']);
});

test('wheel input cancels a pending open and continues normal project scrolling', async () => {
 const f = await fixture(); f.click(f.cards[2]); f.frame();
 const event = f.window.dispatch('wheel', { deltaY: 100, deltaMode: 0 });
 assert.equal(event.defaultPrevented, true); f.drain();
 assert.deepEqual(f.openedProjects, []); assert.ok(f.stats().position > 2);
});

test('Escape cancels the pending open and stops the approach at its current position', async () => {
 const f = await fixture(); f.click(f.cards[2]); f.frame();
 const position = f.stats().position;
 f.document.dispatch('keydown', { key: 'Escape' }); f.drain();
 assert.equal(f.stats().position, position); assert.deepEqual(f.openedProjects, []);
});

test('numbered navigation and page links cancel pending gallery opens', async () => {
 for (const kind of ['number', 'link']) {
  const f = await fixture(); f.click(f.cards[2]); f.frame();
  if (kind === 'number') f.click(f.nav[0]);
  else f.document.dispatch('click', { target: f.document.createElement('a') });
  f.drain(); assert.deepEqual(f.openedProjects, [], kind);
 }
});

test('reduced motion opens the chosen gallery immediately without a depth animation', async () => {
 const f = await fixture({ reducedMotion: true });
 f.click(f.cards[4]);
 assert.deepEqual(f.openedProjects, ['project-4']); f.drain();
 assert.deepEqual(f.openedProjects, ['project-4']);
});
