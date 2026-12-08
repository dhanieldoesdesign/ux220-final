/* ============================================================
   Editor constants: element catalogue (ASSETS), tools, cell helpers
   - ASSETS  every placeable element + its properties
   - TOOLS  tool list and hotkeys
   ============================================================ */
const $=s=>document.querySelector(s);
const FACE=[[1,0],[-1,0],[0,1],[0,-1]],BC={white:'#e1e1e8',red:'#e24646',green:'#6edd62',yellow:'#f8d557',blue:'#4651e0',terrain:'#6d6d6d'};
const ROT=['+X (right)','+Z (down)','-X (left)','-Z (up)'],DIRS0=0;
const SIZE=[['w','Width (cells)','int'],['d','Depth (cells)','int']],HT=['h','Height','num',{min:.25,max:8,step:.25}];
/* ---------------------------------------------------------------------------
   ASSET TABLE: one entry per placeable element.
   `color` is the temporary look used here; `model` / `anims` are the slots where your own
   models and animation states plug in later. `defaults` is what gets saved in the level JSON
   (sizes are in cells, heights in world units); `props` builds the property panel.
--------------------------------------------------------------------------- */
const ROTP=['rot','Output side','sel',[0,1,2,3]];
const ASSETS={
  block:{label:'Block',key:'b',layer:'obj',color:'#e1e1e8',model:null,anims:[],defaults:{w:1,d:1,h:.5,c:'white'},
    props:[...SIZE,HT,['c','Colour','sel',Object.keys(BC)]]},
  crate:{label:'Crate (one axis)',key:'c',layer:'obj',color:'#e8913a',model:null,anims:['idle','push'],defaults:{w:1,d:1,h:.5,axis:'x'},
    props:[...SIZE,HT,['axis','Slides along','sel',['x','z']]]},
  crate2:{label:'Crate (X or Z)',key:'f',layer:'obj',color:'#c9702a',model:null,anims:['idle','push'],defaults:{w:1,d:1,h:.5},
    props:[...SIZE,HT]},
  door:{label:'Door',key:'d',layer:'obj',color:'#8d6bf0',model:null,anims:['closed','open'],defaults:{w:2,d:1,h:1},
    props:[...SIZE,HT]},
  holo:{label:'Hologram',key:'h',layer:'obj',color:'#56e8ff',model:null,anims:['off','on'],defaults:{w:1,d:1,s:.6,text:'HELLO THERE',face:'z',auto:false},
    props:[...SIZE,['s','Panel scale','num',{min:.2,max:4,step:.1}],['text','Text','area'],['face','Panel faces','sel',['z','x']],['auto','Always on','bool']]},
  wire:{label:'Wire',key:'w',layer:'floor',color:'#5b6275',model:null,anims:['off','on'],defaults:{th:.3},
    props:[['th','Thickness','num',{min:.1,max:1,step:.05}]]},
  button:{label:'Button',key:'u',layer:'floor',color:'#ff9d3c',model:null,anims:['up','down'],defaults:{w:2,d:2,latch:false},
    props:[...SIZE,['latch','Stays pressed','bool']]},
  lamp:{label:'Lamp',key:'l',layer:'obj',color:'#ffd866',model:null,anims:['off','on'],defaults:{},props:[]},
  checkpoint:{label:'Checkpoint pedestal',key:'j',layer:'obj',color:'#7dff9b',model:null,anims:['off','on'],defaults:{},props:[]},
  source:{label:'Power source',key:'p',layer:'floor',color:'#56e8ff',model:null,anims:['idle'],defaults:{},props:[]},
  and:{label:'AND gate',key:'a',layer:'floor',color:'#8b7cf6',model:null,anims:['off','on'],defaults:{rot:0},props:[ROTP]},
  or:{label:'OR gate',key:'o',layer:'floor',color:'#8b7cf6',model:null,anims:['off','on'],defaults:{rot:0},props:[ROTP]},
  not:{label:'NOT gate',key:'n',layer:'floor',color:'#8b7cf6',model:null,anims:['off','on'],defaults:{rot:0},props:[ROTP]},
  xor:{label:'XOR gate',key:'x',layer:'floor',color:'#8b7cf6',model:null,anims:['off','on'],defaults:{rot:0},props:[ROTP]},
  timer:{label:'Timer',key:'t',layer:'floor',color:'#c58cf6',model:null,anims:['off','on'],defaults:{rot:0,dur:3},props:[ROTP,['dur','Stays on for (s)','num',{min:.2,max:60,step:.2}]]},
  toggle:{label:'Toggle (flip-flop)',key:'g',layer:'floor',color:'#c58cf6',model:null,anims:['off','on'],defaults:{rot:0},props:[ROTP]}
};
const TOOLS=[['select','Select','v','#efeef5'],['erase','Erase','e','#ff6b6b'],['pan','Pan','','#a3a2b3'],['spawn','Player spawn','s','#ff8fb8'],['zone','Reset area','z','#9be37a'],['floor','Floor area (dig)','k','#a08560'],['copy','Copy area','m','#f5c542'],['paste','Paste','i','#f5c542']];
const DEF={};for(const k in ASSETS)DEF[k]=JSON.parse(JSON.stringify(ASSETS[k].defaults));
const ck=(x,z)=>x+','+z,fw=i=>i.w||1,fd=i=>i.d||1;
/* cells under the home cubes (4x4) and the stairs below them: the game builds those itself */
const reserved=(x,z)=>(x>=-2&&x<=1&&z>=-2&&z<=1)||(x>=-1&&x<=0&&z>=2&&z<=4);
const cellsOf=i=>{const r=[];for(let a=0;a<fw(i);a++)for(let b=0;b<fd(i);b++)r.push([i.x+a,i.z+b]);return r};
