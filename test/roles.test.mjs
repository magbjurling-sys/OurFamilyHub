import { test } from "vitest";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

// Run the shipped inline script offline. Only expose controls on the current screen.
function demo(file) {
  const page = readFileSync(file, 'utf8');
  const script = [...page.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/gi)].find(m => m[1].includes('function readTerms('));
  assert(script, 'Missing demo script in ' + file);
  assert.match(page, /id="turn" role="status" aria-live="polite"/);
  const events = {}, controls = {}, nodes = { nav: {}, turn: {}, title: { focus() {} },
    reset: { showModal() { this.open = true; }, close() { this.open = false; } } };
  const listen = (name, handler) => { events[name] = handler; };
  const html = () => nodes.main.innerHTML;
  nodes.main = {
    get innerHTML() { return this.source; },
    set innerHTML(markup) {
      this.source = markup;
      for (const key of Object.keys(controls)) delete controls[key];
      for (const key of ['cost', 'value', 'own', 'next', 'summary']) delete nodes[key];
      for (const [, key] of (nodes.nav.innerHTML + markup).matchAll(/data-do="([^"]+)"/g))
        controls[key] = { dataset: { do: key }, setAttribute(k,v) {this[k]=v;} };
      for (const [, tag] of markup.matchAll(/<(input [^>]+)>/g)) {
        const attrs = Object.fromEntries([...tag.matchAll(/(\w+)="([^"]*)"/g)].map(m => m.slice(1)));
        nodes[attrs.id] = { ...attrs,
          get valueAsNumber(){return this.value === '' ? NaN : Number(this.value);},
          get validity(){ const n=this.valueAsNumber; return {valid:Number.isInteger(n) && n>=+this.min && n<=+this.max}; },
          stepDown(){this.value=String(this.valueAsNumber-1);}, stepUp(){this.value=String(this.valueAsNumber+1);}
        };
      }
      if (markup.includes('id="next"')) nodes.next = {};
      if (markup.includes('id="summary"')) nodes.summary = {};
    }
  };
  const document = { addEventListener: listen, getElementById: id => nodes[id],
    querySelector: selector => controls[selector.match(/data-do="([^"]+)"/)[1]] || null };
  vm.runInNewContext(script[1], {document, window: {addEventListener: listen, scrollTo(){}}}, {timeout:1000});
  function click(...actions) {
    for (const action of actions) {
      const control = controls[action] || (nodes.reset.open && page.includes('data-do="'+action+'"') && {dataset:{do:action}});
      assert(control && !control.disabled, 'Unavailable button ' + action);
      events.click({target:{closest:()=>control}});
    }
  }
  function send(id) {
    assert(html().includes('id="'+id+'"'));
    events.submit({target:{id}, preventDefault(){}});
  }
  function input(id,value) {
    nodes[id].value=String(value);
    events.input({target:nodes[id]});
  }
  function progress(earned,cost) {
    const tag = html().match(/<progress\b[^>]*>/)?.[0] || '';
    assert(tag.includes('value="'+earned+'"') && tag.includes('max="'+cost+'"'), tag);
  }
  return {stale:action=>events.click({target:{closest:()=>({dataset:{do:action}})}}),nodes,controls,click,input,send,html,progress,restore:()=>events.pageshow({persisted:true})};
}

for (const file of ['min-plan.html','my-plan.html']) {
  const nb = file === 'min-plan.html';
  const goals = nb ? ['Hodetelefoner','Filmkveld sammen','En ny fotball','Telttur med familien'] :
    ['Headphones','Family movie night','A new soccer ball','A family camping trip'];
  const jobs = nb ? ['Dekke bordet','Brette klær','Vanne plantene','Støvsuge stua'] :
    ['Set the table','Fold the laundry','Water the plants','Vacuum the living room'];
  const labels = nb ? {adult:'Den voksnes tur',child:'Barnets tur',pass:'Gi skjermen videre'} :
    {adult:'Grown-up’s turn',child:'Child’s turn',pass:'Switch turns'};
  function setup(){
    const page = demo(file);
    const {nodes,controls,html,stale,click} = page;
    function role(who){
      assert.equal(nodes.turn.className,who);
      assert.equal(nodes.turn.textContent,labels[who]);
      assert.match(html(),/aria-describedby="turn"/);
      if (who !== 'adult') {
        assert.ok(!nodes.cost && !nodes.value && !controls.approve && !controls.retry);
        assert.ok(!html().includes('apps.apple.com'));
      } else {
        assert.ok(!controls.submit && !controls.back && !controls.wish && !controls['pick-0']);
      }
    }
    function pass(who){
      role('pass');
      assert.deepEqual(Object.keys(controls), ['take']);
      assert.ok(html().includes(who==='adult' ? (nb?'Jeg er den voksne':'I’m the grown-up') : (nb?'Jeg er barnet':'I’m the child')));
      const before = html();
      for (const action of ['approve','edit','clear','back','cost-more','submit','retry','pick-0']) stale(action);
      assert.equal(html(),before);
      click('take');
      role(who);
    }
    return {...page, role, pass};
  }
  test(file+' • both turns and every plan combination',()=>{
    const {controls,role,click,send,html,progress,pass,stale} = setup();
    for (const [i,goal] of goals.entries()) for (const [j,job] of jobs.entries()) {
      role('child');
      assert(goals.every(label=>html().includes(label)));
      click('pick-'+i); role('child');
      assert(jobs.every(label=>html().includes(label)));
      click('pick-'+j); role('child');
      const check=()=>assert(html().includes(goal) && html().includes(job));
      check(); click('adult'); pass('adult'); check();
      send('terms'); pass('child'); progress(0,3);
      assert(!controls.back && !controls.wish);
      for (const action of ['approve','back','cost-more','take']) stale(action);
      role('child'); progress(0,3);
      click('submit'); pass('adult'); progress(0,3);
      assert(html().includes(nb?'Barnets ønske':'Your child’s wish'));
      click('approve'); pass('child'); progress(3,3); check();
      stale('approve'); progress(3,3);
      click('new','clear');
    }
  });
  test(file+' • changes, retry, limits, cancel, reset and history',()=>{
    const {nodes,controls,role,click,input,send,html,progress,pass,restore} = setup();
    for (const value of ['  ', 'X'.repeat(61)]) { input('own',value); send('custom'); assert(!controls.back); }
    input('own',' <b>&" '); send('custom'); click('pick-1');
    assert(html().includes('&lt;b&gt;&amp;&quot;'));
    click('reset','cancel','back','pick-0','adult');pass('adult');
    click('edit');pass('child');click('wish','pick-1','pick-2','adult');pass('adult');
    assert(html().includes(goals[1]) && html().includes(jobs[2]));
    for (const n of [2,1001,4.5,'']) {input('cost',n);send('terms');assert(controls['cost-more']);}
    input('cost',3);assert(controls['cost-less'].disabled);click('cost-more');
    input('value',50);assert(controls['value-more'].disabled);
    input('value',1);assert(controls['value-less'].disabled);
    send('terms');pass('child');click('submit');pass('adult');click('retry');pass('child');progress(0,4);
    click('submit');pass('adult');click('approve');pass('child');progress(1,4);
    click('new','clear','pick-0','pick-3','adult');pass('adult');click('reset','clear');pass('child');
    click('pick-0','pick-0','adult');restore();role('child');
    assert(controls['pick-0'] && !controls.back && !nodes.reset.open);
  });
}
