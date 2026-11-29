const COURSE_SECTIONS = [
 {name:'Algorithms and Data Structures',short:'Algorithms & Data Structures',modules:[
  {name:'Lists and Matrices',icon:'notes',ids:['lists','matrices']},
  {name:'Analysis and Complexity',icon:'bulb',ids:['complexity','recurrences']},
  {name:'Arrays, Stacks, Queues and Trees',icon:'tree',ids:['arrays','stacks-queues','trees']},
  {name:'Search Trees',icon:'tree',ids:['search-trees']},
  {name:'Hash Tables',icon:'hash',ids:['hashing','chaining','load','linear','probing','deletion','routing','consistent']},
  {name:'Graphs',icon:'tree',ids:['graphs','traversals']},
  {name:'Single-source Shortest Paths',icon:'tree',ids:['shortest-paths','negative-paths']},
  {name:'Algorithmic Strategies',icon:'bulb',ids:['strategies','dynamic-programming']},
  {name:'Prompt Engineering with Copilot',icon:'notes',ids:['copilot']},
  {name:'Apache Spark',icon:'server',ids:['spark']}
 ]},
 {name:'Parallel Computing',short:'Parallel Computing',modules:[
  {name:'Parallel Architectures',icon:'server',ids:['parallel-architecture']},
  {name:'Many-core Architectures',icon:'cpu',ids:['manycore']},
  {name:'Parallelization Principles',icon:'bulb',ids:['scale','decomposition','performance']},
  {name:'OpenMP',icon:'cpu',ids:['openmp','openmp-memory']},
  {name:'MPI',icon:'server',ids:['mpi','messages','collectives','mpi-tools','mpi-patterns','mpi-sum']},
  {name:'CUDA',icon:'cpu',ids:['cuda','cuda-memory']},
  {name:'Parallel Sorting and Searching',icon:'tree',ids:['parallel-sort','parallel-search']},
  {name:'Parallel Gaussian Elimination',icon:'hash',ids:['gaussian']},
  {name:'PRAM',icon:'cpu',ids:['pram']},
  {name:'Prefix Computations',icon:'notes',ids:['prefix']}
 ]}
];
const GROUPS=COURSE_SECTIONS.flatMap(section=>section.modules.map(module=>({...module,section:section.name})));
const courseOrder=GROUPS.flatMap(g=>g.ids);
LESSONS.sort((a,b)=>courseOrder.indexOf(a.id)-courseOrder.indexOf(b.id));
const COURSE_REFERENCE={title:'IISc · DS221 course page and syllabus',url:'https://cds.iisc.ac.in/courses/ds221/'};

const COURSE_DOCUMENTS=[
 {
  "title": "Lists and matrices",
  "ids": [
   "lists",
   "matrices"
  ],
  "url": "https://indianinstituteofscience-my.sharepoint.com/:b:/g/personal/chirag_iisc_ac_in/IQBHpWxsoDoyRL5OJg2Za9yJAYcCzlAwQTkonmyhYeabMec?e=GlK6V9",
  "requiresSignIn": true
 },
 {
  "title": "Algorithmic analysis and complexity",
  "ids": [
   "complexity",
   "recurrences"
  ],
  "url": "https://indianinstituteofscience-my.sharepoint.com/:b:/g/personal/chirag_iisc_ac_in/IQDVzsudB-JHR5_2myje4M-2AXBKIGw9RMAHURDszAawT00?e=LdIOv1",
  "requiresSignIn": true
 },
 {
  "title": "Arrays, stacks, queues and trees",
  "ids": [
   "arrays",
   "stacks-queues",
   "trees"
  ],
  "url": "https://indianinstituteofscience-my.sharepoint.com/:b:/g/personal/chirag_iisc_ac_in/IQCHiV0f8qTsT5CBH3N5z7Q8AVqwHleT15xlkxyJVj07ds4?e=RBh0vl",
  "requiresSignIn": true
 },
 {
  "title": "Search trees and hash tables",
  "ids": [
   "search-trees",
   "hashing",
   "chaining",
   "load",
   "linear",
   "probing",
   "deletion",
   "routing",
   "consistent"
  ],
  "url": "https://indianinstituteofscience-my.sharepoint.com/:b:/g/personal/chirag_iisc_ac_in/IQAnZYl7WoJxTLV9Cz2XOvoNASjALeisnHwwY17NCGiCjDo?e=hPPa4t",
  "requiresSignIn": true
 },
 {
  "title": "Performance analysis of hash tables",
  "ids": [
   "chaining",
   "load",
   "linear",
   "probing"
  ],
  "url": "https://indianinstituteofscience-my.sharepoint.com/:b:/g/personal/chirag_iisc_ac_in/IQBNn6r_VJ4kSabH55XL-Mz0AanuImM21cdce7gSU9xPfwc?e=0dhsi4",
  "requiresSignIn": true
 },
 {
  "title": "Graphs",
  "ids": [
   "graphs",
   "traversals"
  ],
  "url": "https://indianinstituteofscience-my.sharepoint.com/:b:/g/personal/chirag_iisc_ac_in/IQDCW8d17yJiR41wEOfe8L3eATqG8Vu-qKuVqMOFzgwsEQA?e=cdjJSH",
  "requiresSignIn": true
 },
 {
  "title": "Single-source shortest paths",
  "ids": [
   "shortest-paths",
   "negative-paths"
  ],
  "url": "https://indianinstituteofscience-my.sharepoint.com/:b:/g/personal/chirag_iisc_ac_in/IQA1XV8a-5y4T67VaU1mOpjoActu1ofX4hhKg7pmymrdsic?e=KW3dOz",
  "requiresSignIn": true
 },
 {
  "title": "Algorithmic strategies",
  "ids": [
   "strategies",
   "dynamic-programming"
  ],
  "url": "https://indianinstituteofscience-my.sharepoint.com/:b:/g/personal/chirag_iisc_ac_in/IQB6uHDaZoskRIApr5eM1QghAQj3YrCfW8CegGco45Dee-w?e=1wSB6H",
  "requiresSignIn": true
 },
 {
  "title": "Parallel architectures",
  "ids": [
   "parallel-architecture"
  ],
  "url": "https://cds.iisc.ac.in/wp-content/uploads/ParallelArchitecture.pdf",
  "requiresSignIn": false
 },
 {
  "title": "Many-core architectures",
  "ids": [
   "manycore"
  ],
  "url": "https://cds.iisc.ac.in/wp-content/uploads/Many-core-Architecture.pdf",
  "requiresSignIn": false
 },
 {
  "title": "Parallelization principles",
  "ids": [
   "scale",
   "decomposition",
   "performance"
  ],
  "url": "https://cds.iisc.ac.in/wp-content/uploads/ParallelizationPrinciples.pdf",
  "requiresSignIn": false
 },
 {
  "title": "OpenMP",
  "ids": [
   "openmp",
   "openmp-memory"
  ],
  "url": "https://cds.iisc.ac.in/wp-content/uploads/OpenMP.pdf",
  "requiresSignIn": false
 },
 {
  "title": "MPI",
  "ids": [
   "mpi",
   "messages",
   "collectives",
   "mpi-tools",
   "mpi-patterns",
   "mpi-sum"
  ],
  "url": "https://cds.iisc.ac.in/wp-content/uploads/MPI-1.pdf",
  "requiresSignIn": false
 },
 {
  "title": "CUDA",
  "ids": [
   "cuda",
   "cuda-memory"
  ],
  "url": "https://cds.iisc.ac.in/wp-content/uploads/Cuda.pdf",
  "requiresSignIn": false
 },
 {
  "title": "Parallel sorting and searching",
  "ids": [
   "parallel-sort",
   "parallel-search"
  ],
  "url": "https://cds.iisc.ac.in/wp-content/uploads/ParallelAlgorithms-2019-1.pdf",
  "requiresSignIn": false
 },
 {
  "title": "Parallel Gaussian elimination",
  "ids": [
   "gaussian"
  ],
  "url": "https://cds.iisc.ac.in/wp-content/uploads/parallelLA.pdf",
  "requiresSignIn": false
 },
 {
  "title": "PRAM",
  "ids": [
   "pram"
  ],
  "url": "https://cds.iisc.ac.in/wp-content/uploads/PRAM.pdf",
  "requiresSignIn": false
 },
 {
  "title": "Prefix computations",
  "ids": [
   "prefix"
  ],
  "url": "https://cds.iisc.ac.in/wp-content/uploads/PrefixAlgorithms.pdf",
  "requiresSignIn": false
 }
];
for(const lesson of LESSONS){
 if(!lesson.sources.some(s=>s.url===COURSE_REFERENCE.url))lesson.sources.push(COURSE_REFERENCE);
 for(const doc of COURSE_DOCUMENTS.filter(d=>d.ids.includes(lesson.id))){
  const label='IISc lecture slides · '+doc.title+(doc.requiresSignIn?' (IISc sign-in)':'');
  if(!lesson.sources.some(s=>s.url===doc.url))lesson.sources.push({title:label,url:doc.url});
 }
}
