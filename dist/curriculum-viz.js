// Small deterministic learning models, with every assumption visible in the UI.
LESSONS.find(l=>l.id==='matrices').body += h('Follow a row-major address')+p('This small model uses a contiguous 2×3 matrix of 8-byte values with base address 1000. It shows the address calculation, not a measurement of a real allocator.')+'<div data-viz="memory-layout"></div>';
LESSONS.find(l=>l.id==='shortest-paths').body += h('Watch the frontier change')+p('The graph below has nonnegative weights. Compare minimum total weight with minimum number of edges; those are different questions.')+'<div data-viz="graph-search"></div>';
LESSONS.find(l=>l.id==='prefix').body += h('Use the previous round, not partly updated values')+p('This model shows the simple inclusive scan with doubled offsets. It deliberately uses a fresh output array each round, making the required synchronization visible. The work-efficient tree method in the lesson is a different implementation.')+'<div data-viz="prefix-scan"></div>';

function mountSyllabusVisualization(el){
 const type=el.dataset.viz;
 if(type==='assignment-mpi-grid'){
  mountAssignmentMpiGrid(el);
 }else if(type==='memory-layout'){
  const q=vizShell(el,'A row, a column, one byte address','Zero-based indices. Address = 1000 + 8 × (row × 3 + column).',`<div class="viz-controls"><label>Row <select class="row"><option>0</option><option>1</option></select></label><label>Column <select class="column"><option>0</option><option>1</option><option>2</option></select></label></div><div class="memory-grid"></div><div class="viz-formula"></div>`);
  const update=()=>{const r=+q('.row').value,c=+q('.column').value,offset=r*3+c;q('.memory-grid').innerHTML=Array.from({length:6},(_,i)=>`<div class="slot ${i===offset?'highlight':''}"><small>A[${Math.floor(i/3)}][${i%3}]</small><b>${1000+8*i}</b></div>`).join('');q('.viz-formula').textContent=`1000 + 8 × (${r} × 3 + ${c}) = ${1000+8*offset}`;q('.viz-result').textContent=`Skip ${r} full rows of 3 values, then ${c} more values. That is ${offset} elements or ${8*offset} bytes from the base. The stored values themselves are unspecified.`;};q('.row').onchange=update;q('.column').onchange=update;update();
 }else if(type==='prefix-scan'){
  const original=[3,1,4,0,2,5,1,2];let values=[...original],distance=1;
  const q=vizShell(el,'Build an inclusive prefix sum','Each round reads only the previous round’s values. Original input: [3,1,4,0,2,5,1,2].',`<div class="scan-cells"></div><div class="viz-controls"><button class="viz-primary step">Run next round</button><button class="reset">Reset</button></div>`);
  const draw=()=>{q('.scan-cells').innerHTML=values.map((v,i)=>`<div class="slot"><small>rank ${i}</small><b>${v}</b></div>`).join('');q('.step').disabled=distance>=8;q('.step').textContent=distance>=8?'Scan complete':`Combine at offset ${distance}`;};
  q('.step').onclick=()=>{const d=distance,previous=[...values];values=previous.map((v,i)=>v+(i>=d?previous[i-d]:0));distance*=2;draw();q('.viz-result').textContent=distance>=8?'Three synchronized rounds complete. Each rank now holds the sum from rank 0 through itself. The last rank has the total 18.':`Used offset ${d}. Every addition read a saved value from the same previous round; offset ${distance} comes next.`;};
  q('.reset').onclick=()=>{values=[...original];distance=1;draw();q('.viz-result').textContent='No additions yet. After offsets 1, 2, and 4, each entry will include its full prefix.';};q('.reset').click();
 }else if(type==='graph-search'){
  const names=['A','B','C','D','E'],positions=[[35,95],[140,35],[140,150],[255,95],[365,95]],edges=[[0,1,4],[0,2,1],[2,1,2],[1,3,1],[2,3,5],[3,4,3],[2,4,9]];
  let dist,settled,parents,round;
  const q=vizShell(el,'Same graph. Two different objectives.','Start at A. Directed edges have the displayed nonnegative weights. Alphabetical order breaks ties.',`<div class="viz-controls"><label>Objective <select><option value="weighted">Minimum total weight</option><option value="edges">Minimum number of edges</option></select></label></div><div class="graph-diagram"></div><div class="graph-distance-table"></div><div class="viz-controls"><button class="viz-primary step">Settle next vertex</button><button class="reset">Reset</button></div>`);
  const draw=()=>{q('.graph-diagram').innerHTML=`<svg viewBox="0 0 400 195" role="img" aria-label="Directed graph A to B weight4, A to C weight1, C to B weight2, B to D weight1, C to D weight5, D to E weight3, C to E weight9"><defs><marker id="graph-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="var(--muted)" stroke="none"/></marker></defs>${edges.map(([a,b,w])=>{const [x1,y1]=positions[a],[x2,y2]=positions[b],dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy),sx=x1+dx/len*19,sy=y1+dy/len*19,ex=x2-dx/len*21,ey=y2-dy/len*21;return `<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="var(--muted)" stroke-width="1.2" marker-end="url(#graph-arrow)"/><text x="${(x1+x2)/2+6}" y="${(y1+y2)/2-7}" fill="var(--muted)">${w}</text>`;}).join('')}${positions.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="18" fill="${settled.has(i)?'var(--purple-light)':'var(--surface)'}" stroke="${settled.has(i)?'var(--purple)':'var(--line)'}" stroke-width="1.5"/><text x="${x}" y="${y+5}" text-anchor="middle" fill="var(--text)">${names[i]}</text>`).join('')}</svg>`;
   q('.graph-distance-table').innerHTML=examTable(['Vertex',...names],[['Best distance',...dist.map(v=>Number.isFinite(v)?v:'∞')],['Predecessor',...parents.map(v=>v===null?'—':names[v])]]);q('.step').disabled=settled.size===5;};
  const reset=()=>{dist=[0,Infinity,Infinity,Infinity,Infinity];settled=new Set();parents=Array(5).fill(null);round=0;draw();q('.viz-result').textContent=q('select').value==='weighted'?'Dijkstra’s rule: choose the unsettled vertex with smallest tentative total weight.':'BFS objective: treat every edge as cost 1. The displayed original weights are ignored for this calculation.';};
  q('.step').onclick=()=>{let u=-1;for(let i=0;i<5;i++)if(!settled.has(i)&&(u===-1||dist[i]<dist[u]))u=i;if(u<0||!Number.isFinite(dist[u]))return;settled.add(u);round++;const weighted=q('select').value==='weighted';const updates=[];for(const [a,b,w] of edges)if(a===u&&!settled.has(b)){const candidate=dist[u]+(weighted?w:1);if(candidate<dist[b]){dist[b]=candidate;parents[b]=u;updates.push(`${names[b]} = ${candidate}`);}}draw();q('.viz-result').textContent=`Step ${round}: settle ${names[u]} at distance ${dist[u]}. ${updates.length?'Improve '+updates.join(', ')+'.':'No tentative distance improves.'} ${settled.size===5?(weighted?'Minimum-weight route to E is A–C–B–D–E, total 7.':'A–C–E uses 2 edges, but its original weight is 10. Fewest edges is not least weight.'):''}`;};q('select').onchange=reset;q('.reset').onclick=reset;reset();
 }
}

function mountAssignmentMpiGrid(el){
 const configs=[
  {label:'8 × 8 matrix · 2 × 2 illustration',n:8,rows:2,cols:2,k:1,r:1,c:1},
  {label:'7 vertices · 2 × 3 smoke grid',n:7,rows:2,cols:3,k:4,r:0,c:1},
  {label:'1,000 vertices · TA sample · 8 × 4',n:1000,rows:8,cols:4,k:375,r:5,c:3},
  {label:'20,000 vertices · 32 ranks · 8 × 4',n:20000,rows:8,cols:4,k:8750,r:5,c:3},
  {label:'20,000 vertices · 64 ranks · 8 × 8',n:20000,rows:8,cols:8,k:8750,r:5,c:6},
  {label:'20,000 vertices · 128 ranks · 8 × 16',n:20000,rows:8,cols:16,k:8750,r:5,c:13}
 ];
 const q=vizShell(el,'Follow both pivot broadcasts','Choose a run, change the intermediate vertex k, and select a process block to see what it receives. Swipe sideways to see all columns on wider grids.',
  `<div class="viz-controls">
    <label>Run <select class="mpi-grid-config">${configs.map((config,index)=>`<option value="${index}">${config.label}</option>`).join('')}</select></label>
    <label>Vertex k <input class="mpi-grid-k" type="number" min="0" step="1" inputmode="numeric"></label>
  </div>
  <div class="mpi-pivot-calculation" hidden>
    <div class="mpi-pivot-summary" aria-live="polite">
      <strong class="mpi-pivot-heading"></strong>
      <div class="mpi-pivot-row-math"></div>
      <div class="mpi-pivot-col-math"></div>
    </div>
    <button type="button" class="text-button mpi-locate-pivot">Locate pivot on grid</button>
  </div>
  <div class="mpi-grid-viewport"><div class="mpi-block-grid" role="group" aria-label="Select a process by its row and column"></div></div>
  <div class="mpi-grid-legend">
    <span>◆ owns D[k,k]</span>
    <span class="mpi-column-key">↓ pivot row source</span>
    <span class="mpi-row-key">→ pivot column source</span>
    <span>● selected rank</span>
  </div>`);
 el.classList.add('mpi-grid-viz');
 const configSelect=q('.mpi-grid-config'),kInput=q('.mpi-grid-k');
 const grid=q('.mpi-block-grid'),viewport=q('.mpi-grid-viewport'),result=q('.viz-result');
 const pivot=q('.mpi-pivot-calculation'),pivotHeading=q('.mpi-pivot-heading');
 const rowMath=q('.mpi-pivot-row-math'),colMath=q('.mpi-pivot-col-math');
 const name=(row,col)=>`P(${row},${col})`;
 const begin=(coord,n,parts)=>Math.floor(coord*n/parts);
 const ownerNumerator=(index,parts)=>(index+1)*parts-1;
 const owner=(index,n,parts)=>Math.floor(ownerNumerator(index,parts)/n);
 const ownerMath=(index,n,parts,coord)=>`⌊((${index} + 1) × ${parts} − 1) / ${n}⌋ = ⌊${ownerNumerator(index,parts)} / ${n}⌋ = ${coord}`;
 const centerBlock=button=>{viewport.scrollLeft=button.offsetLeft-(viewport.clientWidth-button.offsetWidth)/2;};
 let config,row,col,buttons;

 function update(){
  const {n,rows,cols}=config;
  const k=kInput.valueAsNumber;
  const validK=Number.isInteger(k)&&k>=0&&k<n;
  const pr=validK?owner(k,n,rows):-1,pc=validK?owner(k,n,cols):-1;
  const r0=begin(row,n,rows),r1=begin(row+1,n,rows);
  const c0=begin(col,n,cols),c1=begin(col+1,n,cols);
  const nr=r1-r0,nc=c1-c0;
  buttons.forEach((button,index)=>{
   const r=Math.floor(index/cols),c=index%cols;
   const isSelected=r===row&&c===col;
   const ownsPivot=r===pr&&c===pc;
   const sendsRow=r===pr&&c===col;
   const sendsCol=r===row&&c===pc;
   button.classList.toggle('mpi-in-column',c===col);
   button.classList.toggle('mpi-in-row',r===row);
   button.classList.toggle('mpi-row-source',sendsRow);
   button.classList.toggle('mpi-col-source',sendsCol);
   button.classList.toggle('mpi-pivot-owner-block',ownsPivot);
   button.setAttribute('aria-pressed',String(isSelected));
   button.setAttribute('aria-label',name(r,c)+(ownsPivot?', owns the pivot diagonal entry':'')+(sendsRow?', pivot row source':'')+(sendsCol?', pivot column source':''));
   button.lastElementChild.textContent=(ownsPivot?'◆':'')+(sendsRow?'↓':'')+(sendsCol?'→':'')+(isSelected?'●':'');
  });
  pivot.hidden=!validK;
  if(!validK){
   result.textContent=`Enter a whole vertex index from 0 through ${n-1}.`;
   return;
  }
  pivotHeading.textContent=`◆ D[${k},${k}] belongs to ${name(pr,pc)} · grid rank ${pr*cols+pc}`;
  rowMath.textContent=`Process row pr = ${ownerMath(k,n,rows,pr)}`;
  colMath.textContent=`Process column pc = ${ownerMath(k,n,cols,pc)}`;
  result.textContent=[
   `${name(row,col)} stores rows ${r0}–${r1-1} and columns ${c0}–${c1-1} (${nr} × ${nc}).`,
   `↓ col_comm has ${rows} ranks. ${name(pr,col)} is local root ${pr} and supplies ${nc} entries of D[k,j].`,
   `→ row_comm has ${cols} ranks. ${name(row,pc)} is local root ${pc} and supplies ${nr} entries of D[i,k].`
  ].join('\n');
 }

 function loadConfig(){
  config=configs[Number(configSelect.value)];
  const {n,rows,cols,k,r,c}=config;
  row=r;
  col=c;
  kInput.max=n-1;
  kInput.value=k;
  grid.style.setProperty('--mpi-columns',cols);
  buttons=Array.from({length:rows*cols},(_,index)=>{
   const r=Math.floor(index/cols),c=index%cols;
   const button=document.createElement('button');
   button.type='button';
   button.innerHTML=`<span>${r},${c}</span><span class="mpi-block-symbols" aria-hidden="true"></span>`;
   button.onclick=()=>{
    row=r;
    col=c;
    update();
   };
   return button;
  });
  grid.replaceChildren(...buttons);
  centerBlock(buttons[row*cols+col]);
  update();
 }

 configSelect.onchange=loadConfig;
 kInput.oninput=update;
 q('.mpi-locate-pivot').onclick=()=>{
  const block=grid.querySelector('.mpi-pivot-owner-block');
  if(block){
   centerBlock(block);
   block.focus({preventScroll:true});
  }
 };
 loadConfig();
}
