// A single decoder block with small, fixed matrices. The token to the right of
// the cursor never enters attention. The three-number vectors are intentionally
// small enough to draw at the same scale through both residual additions.
const words = ['The', 'waves', 'break'];
const candidates = ['waves', 'break', 'here'];
const embeddings = [[1, .04, .05], [.04, 1, .05], [.04, .06, 1]];
const positionSignals = [[.03, 0, 0], [0, .05, 0], [0, 0, .07]];
const queryMap = [[1.1,.4,0],[.7,1.3,.1],[.15,1.6,.35]];
const keyMap = [[1.05,.1,0],[.05,1.35,.05],[.05,.2,1]];
const valueMap = [[.40,.12,.02],[.08,.57,.16],[.05,.12,.52]];
const upMap = [[.85,.15,-.18,.22],[.04,.95,.32,-.16],[.09,-.15,1.05,.35]];
const downMap = [[.36,.04,.02],[.06,.45,.08],[.05,.03,.40],[.12,.08,.14]];
const readoutMap = [[1.45,-.2,-.16],[-.22,1.55,-.10],[-.14,-.12,1.48]];
const lilac = '#AE9AFF';
const gold = '#FFA277';
const mint = '#70DCC9';
const dust = '#575970';
const white = '#F0ECFF';
const add = (a,b) => a.map((v,i) => v+b[i]);
const dot = (a,b) => a.reduce((s,v,i)=>s+v*b[i],0);
const multiply = (v,m) => m[0].map((_,j) => v.reduce((s,x,i)=>s+x*m[i][j],0));
function softmax(scores) {
  const max = Math.max(...scores);
  const exp = scores.map(s=>Math.exp(s-max));
  const total = exp.reduce((a,b)=>a+b,0);
  return exp.map(x=>x/total);
}
const percentage = v => Math.round(v*100)+'%';
const representations = embeddings.map((v,i)=>add(v,positionSignals[i]));
const forwards = representations.map((input,position) => {
  const available = representations.slice(0,position+1);
  const query = multiply(input,queryMap);
  const scores = available.map(v => dot(query,multiply(v,keyMap))/Math.sqrt(query.length));
  const weights = softmax(scores);
  const values = available.map(v=>multiply(v,valueMap));
  const context = input.map((_,j)=>values.reduce((sum,v,i)=>sum+weights[i]*v[j],0));
  const mixed = add(input,context);
  const hidden = multiply(mixed,upMap).map(v=>Math.max(0,v-.1));
  const update = multiply(hidden,downMap);
  const refined = add(mixed,update);
  const probabilities = softmax(multiply(refined,readoutMap));
  return {input,weights,context,mixed,refined,update,probabilities,
    best:probabilities.indexOf(Math.max(...probabilities))};
});

// Keep station centers spaced along the screen's horizontal axis while
// local geometry and its lighting respond naturally to the camera.
function anchor(scene, station, offset = [0,0,0]) {
  const right = scene.right || [.8944,0,-.4472];
  return [right[0]*station+offset[0],offset[1],right[2]*station+offset[2]];
}
function plate(scene,x,y,color) {
  scene.box(anchor(scene,x,[0,y,0]),[1.52,.11,1.02],'#33354B',{edge:color,edgeWidth:.85});
}
function label(scene,position,text,color=white) {
  scene.label(position,text,{color,size:scene.width<450?11:13,weight:600,background:true});
}
function stream(scene,points,color,strength,time,phase=0) {
  scene.line(points,color,1+3*strength,{alpha:.65+.3*strength,arrowEnd:true,arrowSize:5});
  const progress=(time*.42+phase)%1;
  const pointAt=fraction=>{
    const t=Math.max(0,fraction)*(points.length-1);
    const i=Math.min(Math.floor(t),points.length-2);
    return points[i].map((v,n)=>v+(points[i+1][n]-v)*(t-i));
  };
  const bead=pointAt(progress);
  scene.line([pointAt(progress-.075),bead],white,1.1+2*strength,{alpha:.82});
  scene.sphere(bead,.053+.082*strength,color,{glow:3});
}
function arch(start,end,rise) {
  return Array.from({length:25},(_,i)=>{
    const t=i/24;
    const p=start.map((v,j)=>v+(end[j]-v)*t);
    p[1]+=Math.sin(t*Math.PI)*rise;
    return p;
  });
}
function features(scene,x,base,parts) {
  plate(scene,x,base-.06,'#8B83B3');
  for(let j=0;j<3;j++){
    const column=x+(j-1)*.41;
    let bottom=base;
    for(const [values,color] of parts) {
      const height=values[j]*.97;
      if(height>.001) scene.box(anchor(scene,column,[0,bottom+height/2,0]),[.31,height,.56],color);
      bottom+=height;
    }
  }
}
function attentionView(scene,model,position,time) {
  const slots=[-3,0,3];
  const receive=anchor(scene,0,[0,1.32,-.35]);
  const base=-1;
  words.forEach((word,i)=>{
    const open=i<=position;
    const w=model.weights[i]||0;
    const x=slots[i], height=.95*w;
    plate(scene,x,base,open?lilac:dust);
    scene.box(anchor(scene,x,[0,base+.12+height/2,0]),[.94,.12+height,.62],open?lilac:dust);
    const tip=anchor(scene,x,[0,base+.22+height,0]);
    if(open){
      stream(scene,arch(tip,receive,.46),i===position?gold:lilac,w,time,.19*i);
    } else {
      // A closed shutter sits directly where an available word would emit its stream.
      const shutter=anchor(scene,x,[0,base+.36,.02]);
      scene.box(shutter,[.89,.08,.7],'#454456',{edge:'#9694A8'});
      for(const offset of [-.23,0,.23]) {
        scene.line([[shutter[0]+offset-.13,shutter[1]+.044,shutter[2]-.24],
          [shutter[0]+offset+.13,shutter[1]+.044,shutter[2]+.24]],'#AAA7BD',1.2);
      }
    }
    label(scene,anchor(scene,x,[0,-1.54,.45]),word,open?white:'#A3A3B4');
    scene.label(anchor(scene,x,[0,-1.54,.45]),open?percentage(w):'blocked',
      {offsetY:16,color:open?'#D4C7FF':'#ADACBD',size:11});
  });
  scene.sphere(receive,.31,gold,{glow:9});
  label(scene,anchor(scene,0,[0,2.04,-.35]),'Reading “'+words[position]+'”','#FFD5B9');
}
function refineView(scene,model,time) {
  const slots=[-3.25,0,3.25], base=-1.1;
  const layers=[[model.input,lilac],[model.context,gold],[model.update,mint]];
  slots.forEach((slot,i)=>features(scene,slot,base,layers.slice(0,i+1)));
  for (let i=0;i<2;i++){
    const start=anchor(scene,slots[i]+.92,[0,-.56,0]);
    const end=anchor(scene,slots[i+1]-.92,[0,-.56,0]);
    stream(scene,[start,end],i===0?gold:mint,.45,time,.5*i);
  }
  ['Original','Add context','Refine'].forEach((title,i)=>label(scene,anchor(scene,slots[i],[0,-1.58,.35]),title));
  const main=model.refined.indexOf(Math.max(...model.refined));
  scene.label(anchor(scene,slots[2]+(main-1)*.41,[0,base+.97*model.refined[main],0]),'+'+model.update[main].toFixed(2),
    {offsetY:-15,color:'#A5FFF0',size:13,leader:true,background:true});
}
function predictionView(scene,model,position,time){
  const slots=[-3,0,3], base=-1;
  const source=anchor(scene,0,[0,1.82,-.35]);
  scene.sphere(source,.20,gold,{glow:5});
  label(scene,anchor(scene,0,[0,2.32,-.35]),'After “'+words.slice(0,position+1).join(' ')+'”');
  model.probabilities.forEach((p,i)=>{
    const x=slots[i], h=1.56*p;
    const accent=i===model.best?mint:lilac;
    plate(scene,x,base,accent);
    scene.box(anchor(scene,x,[0,base+.055+h/2,0]),[.84,h,.67],accent);
    const top=anchor(scene,x,[0,base+.055+h,0]);
    stream(scene,arch(source,top,.20),accent,p,time,.28*i);
    label(scene,anchor(scene,x,[0,-1.54,.4]),candidates[i],accent);
    scene.label(anchor(scene,x,[0,-1.54,.4]),percentage(p),{offsetY:16,size:12,color:white});
  });
}

export const transformer = {
  id:'transformer',short:'Transformer',title:'Inside a transformer',year:2017,
  paper:'Attention Is All You Need',authors:'Ashish Vaswani et al.',arxiv:'1706.03762',
  sourceUrl:'https://arxiv.org/abs/1706.03762',
  sceneTitle:'From a phrase to the next word',
  description:'Read “The waves break” one word at a time. A transformer looks back at the words available so far, updates a set of numbers describing the current word, and uses those numbers to rank possible continuations.',
  experiment:'Choose Score words and read through “The.” Predict which bar will rise when you extend the phrase to “The waves,” then move the reading point to check.',
  formula:'mixed = input + attention   ·   final = mixed + edit',
  formulaNote:'This decoder-only example uses three numbers per word, a small position signal and hand-set weights. Attention mixes earlier and current words. A feed-forward network edits each position separately. Softmax turns the final scores into chances. The original translation model used an encoder and a decoder, several attention heads and normalization.',
  question:'Can the word “break” help the model guess what follows “The waves” before it reads “break”?',
  answer:'No. A causal mask blocks words beyond the current reading point. Moving the reading point forward makes that word available for the next prediction.',
  legend:[['Token features',lilac],['Context',gold],['Refinement or top choice',mint]],
  controls:[
    {key:'position',label:'Read through this word',type:'select',options:words.map((w,i)=>[String(i),w]),value:'1'},
    {key:'view',label:'Look inside the block',type:'select',options:[['attend','Read context'],['refine','Refine'],['predict','Score words']],value:'attend'}
  ],
  guide:[
    {title:'Read up to “waves”',body:'The first two words can send information to “waves.” The gray block is a later word, so it gets no vote in this prediction.',state:{position:'1',view:'attend'}},
    {title:'Keep the original and edit it',body:'Compare the three sets of bars. Orange adds information from the words read so far, then mint adds an edit calculated from that mixture.',state:{position:'1',view:'refine'}},
    {title:'Choose a continuation',body:'Each bar is the chance of one possible next word. “Break” leads for “The waves” in this small model with three choices.',state:{position:'1',view:'predict'}}
  ],
  metrics(state) {
    const i=Number(state.position), m=forwards[i];
    return [['Words available',(i+1)+' of 3'],['Top next word',candidates[m.best]+' · '+percentage(m.probabilities[m.best])]];
  },
  insight(state) {
    const i=Number(state.position), m=forwards[i];
    if(state.view==='attend'){
      if(i===0)return 'The first word has only itself to read. The two later words are blocked, so “The” supplies the full mixture.';
      return 'Reading “'+words[i]+'” allows '+m.weights.length+' words to contribute. The percentages show each word’s share of the information gathered here.';
    }
    if(state.view==='refine')return 'Each purple bar carries part of the word’s numerical description. Context adds the orange section, and a small network adds the mint edit while keeping the mixture underneath.';
    return 'After “'+words.slice(0,i+1).join(' ')+'”, “'+candidates[m.best]+'” has the tallest bar at '+percentage(m.probabilities[m.best])+'. These chances come from this model’s hand-set weights.';
  },
  draw(scene,state,time){
    const i=Number(state.position), model=forwards[i];
    if(state.view==='refine')refineView(scene,model,time);
    else if(state.view==='predict')predictionView(scene,model,i,time);
    else attentionView(scene,model,i,time);
  }
};
