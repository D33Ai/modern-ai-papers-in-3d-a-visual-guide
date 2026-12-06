// A tiny conditional-frequency model makes autoregressive decoding inspectable.
// Each full report counts once. Each prediction only sees the current prefix.
const reports = [
  ...Array(4).fill(['break', 'over', 'sand']),
  ...Array(2).fill(['break', 'over', 'reef']),
  ['break', 'near', 'shore'],
  ['roll', 'toward', 'shore'], ['roll', 'past', 'us'], ['fade', 'near', 'shore']
];
const prefix = ['The', 'waves'];
const generated = [];
const snapshots = [];
for (let position = 0; position < 3; position++) {
  const matches = reports.filter(row => generated.every((word,i) => row[i] === word));
  const counts = new Map();
  for (const row of matches) counts.set(row[position], (counts.get(row[position]) || 0) + 1);
  const ranking = [...counts.entries()].sort((a,b) => b[1] - a[1]);
  snapshots.push({ prefix:[...prefix,...generated], ranking, total:matches.length });
  generated.push(ranking[0][0]);
}
const ocean = '#79C7BA', linen = '#E3D4AA', brass = '#D68E61', pale = '#F4F0DC';
function draw(scene, state, time) {
  const step = Math.min(2,Number(state.position));
  const row = snapshots[step], compact = scene.width < 520;
  const baseY=-1.12, z=.08;
  const count = row.ranking.length;
  const tileGap = compact ? 2.55 : 2.85;
  const positionX = i => (i - (count-1)/2) * tileGap;
  const promptText = row.prefix.join(' ');
  scene.box([0,1.47,-.48],[8.25,.98,.22],'#405456',{edge:'#AEB8A7'});
  scene.label([0,1.48,-.22],promptText,{size:compact?14:19,weight:650,color:pale,background:'#263C3F'});
  for (const [i,[word,n]] of row.ranking.entries()) {
    const x=positionX(i), chance=n/row.total, height=chance*1.82;
    const color=i===0?ocean:linen;
    scene.box([x,baseY-.1,z],[1.76,.18,1.45],'#485C59',{edge:'#86968A'});
    scene.box([x,baseY+height/2,z],[.94,height,.84],color,{edge:i===0?'#AFE3CA':'#D6C399'});
    scene.label([x,baseY+height+.16,z],Math.round(chance*100)+'%',{size:compact?12:14,color:pale});
    scene.label([x,baseY-.47,.62],word,{size:compact?13:15,weight:650,color});
  }
  const winningX=positionX(0);
  const path=Array.from({length:25},(_,i)=>{
    const t=i/24;
    return [winningX+(3.82-winningX)*t, baseY+row.ranking[0][1]/row.total*1.82 + (1.48-(baseY+row.ranking[0][1]/row.total*1.82))*t + .75*Math.sin(t*Math.PI),-.73+1.45*Math.sin(t*Math.PI)];
  });
  scene.line(path,brass,1.9,{alpha:.82,arrowEnd:true,arrowSize:6});
  scene.sphere(path[Math.floor((time*.54%1)*24)],.10,brass,{glow:1});
}
export const generation = {
  id:'generation', short:'Generation', title:'Write a surf report, one word at a time.',
  year:2020, authors:'Tom B. Brown et al.',paper:'Language Models are Few-Shot Learners',
  sourceUrl:'https://arxiv.org/abs/2005.14165',
  sceneTitle:'How a word becomes the next input',
  description:'GPT-3 used a neural network to estimate which token might come next. This small example counts words in ten invented surf reports so you can follow the same generation loop by eye.',
  experiment:'Look at the endings after “The waves break over.” Which would you choose? The relative bar heights show how often each ending appears.',
  formula:'next-word share = matching reports with this ending ÷ all reports matching the line',
  formulaNote:'Each bar uses only the reports that still match the words on screen. Picking the tallest bar is one way to generate text. A model can also sample from the choices.',
  question:'Why can the percentages change after the model adds a word?',
  answer:'That word becomes part of the input. The list of reports that share the new beginning can have a different mix of endings.',
  controls:[{key:'position',type:'range',label:'Words already added',value:0,min:0,max:2,step:1}],
  legend:[['Most frequent ending',ocean],['Other endings',linen],['Word fed back',brass]],
  insight(s){return this.guide[s.position].body},
  guide:[
    {title:'Start with “The waves”',body:'Seven of our ten example reports continue with “break.” The model picks that word and adds it to the line. The curved path shows the word feeding back in.',state:{position:0}},
    {title:'Read what you just wrote',body:'The line now reads “The waves break.” Six of the seven matching reports continue with “over.” The model uses its longer sentence to pick the next word.',state:{position:1}},
    {title:'Finish the thought',body:'After “The waves break over,” four reports say “sand” and two say “reef.” Choosing the more common word gives “The waves break over sand.”',state:{position:2}}
  ],
  metrics(s){const row=snapshots[s.position];return [['Next word',row.ranking[0][0]],['Reports matching this prefix',row.total]]},
  draw
};
