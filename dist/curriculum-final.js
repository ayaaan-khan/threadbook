// Keep the live study view scoped to the portions identified for the final.
// Load after all lesson, problem, glossary, and visualization files.
const FINAL_LESSON_IDS=new Set(COURSE_SECTIONS.flatMap(section=>section.modules.flatMap(module=>module.ids)));
for(let i=LESSONS.length-1;i>=0;i--)if(!FINAL_LESSON_IDS.has(LESSONS[i].id))LESSONS.splice(i,1);
for(let i=EXAM_PROBLEMS.length-1;i>=0;i--)if(!FINAL_LESSON_IDS.has(EXAM_PROBLEMS[i].lesson))EXAM_PROBLEMS.splice(i,1);
for(const [key,definition] of Object.entries(GLOSSARY))if(!FINAL_LESSON_IDS.has(definition[2]))delete GLOSSARY[key];
for(const doc of COURSE_DOCUMENTS)doc.ids=doc.ids.filter(id=>FINAL_LESSON_IDS.has(id));
for(let i=COURSE_DOCUMENTS.length-1;i>=0;i--)if(!COURSE_DOCUMENTS[i].ids.length)COURSE_DOCUMENTS.splice(i,1);
