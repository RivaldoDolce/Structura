const lin=(c)=>{const s=c/255;return s<=0.04045?s/12.92:((s+0.055)/1.055)**2.4};
const lum=(h)=>{const c=h.replace('#','');const [r,g,b]=[0,2,4].map(i=>parseInt(c.slice(i,i+2),16));return 0.2126*lin(r)+0.7152*lin(g)+0.0722*lin(b)};
const cr=(a,b)=>+(((Math.max(lum(a),lum(b))+0.05)/(Math.min(lum(a),lum(b))+0.05)).toFixed(2));
const BLOCS={
 clair:{ '--couleur-page':'#eef1f4','--couleur-surface':'#ffffff','--couleur-surface-2':'#e9ecef','--couleur-surface-3':'#dee3e8',
  '--couleur-ligne':'#ccd4dc','--couleur-bordure':'#77828f','--couleur-encre':'#0b1622','--couleur-encre-2':'#42505f','--couleur-encre-3':'#55636f',
  '--couleur-accent':'#a64d1c','--couleur-accent-survol':'#8a3f12','--couleur-accent-fond':'#b9561f','--couleur-accent-fond-survol':'#a04a18',
  '--couleur-accent-encre':'#ffffff','--couleur-focus':'#a64d1c','--couleur-succes':'#0f7a4d','--couleur-attention':'#8a5a00','--couleur-danger':'#b3261e','--couleur-danger-fond':'#a01f18'},
 sombre:{'--couleur-page':'#0b1622','--couleur-surface':'#111c28','--couleur-surface-2':'#1a2634','--couleur-surface-3':'#22303f',
  '--couleur-ligne':'#243343','--couleur-bordure':'#66798a','--couleur-encre':'#f4f6f8','--couleur-encre-2':'#b6c2ce','--couleur-encre-3':'#93a2b0',
  '--couleur-accent':'#e3925f','--couleur-accent-survol':'#eea87e','--couleur-accent-fond':'#b9561f','--couleur-accent-fond-survol':'#a04a18',
  '--couleur-accent-encre':'#ffffff','--couleur-focus':'#e3925f','--couleur-succes':'#63bd84','--couleur-attention':'#e0a84b','--couleur-danger':'#e9705f','--couleur-danger-fond':'#a01f18'}};
const PA=[['--couleur-encre','--couleur-surface',4.5],['--couleur-encre','--couleur-page',4.5],['--couleur-encre','--couleur-surface-2',4.5],['--couleur-encre','--couleur-surface-3',4.5],
['--couleur-encre-2','--couleur-surface',4.5],['--couleur-encre-2','--couleur-page',4.5],['--couleur-encre-2','--couleur-surface-2',4.5],['--couleur-encre-2','--couleur-surface-3',4.5],
['--couleur-encre-3','--couleur-surface',4.5],['--couleur-encre-3','--couleur-page',4.5],['--couleur-encre-3','--couleur-surface-2',4.5],['--couleur-encre-3','--couleur-surface-3',4.5],
['--couleur-accent','--couleur-surface',4.5],['--couleur-accent','--couleur-surface-2',4.5],['--couleur-accent','--couleur-page',4.5],
['--couleur-accent-survol','--couleur-surface',4.5],['--couleur-accent-survol','--couleur-surface-2',4.5],
['--couleur-succes','--couleur-surface-2',4.5],['--couleur-attention','--couleur-surface-2',4.5],['--couleur-danger','--couleur-surface-2',4.5],
['--couleur-succes','--couleur-surface',4.5],['--couleur-attention','--couleur-surface',4.5],['--couleur-danger','--couleur-surface',4.5],
['--couleur-accent-encre','--couleur-accent-fond',4.5],['--couleur-accent-encre','--couleur-accent-fond-survol',4.5],['--couleur-accent-encre','--couleur-danger-fond',4.5],
['--couleur-bordure','--couleur-surface',3],['--couleur-bordure','--couleur-page',3],['--couleur-bordure','--couleur-surface-2',3],
['--couleur-focus','--couleur-surface',3],['--couleur-focus','--couleur-page',3],
['--couleur-accent-fond','--couleur-surface',3],['--couleur-accent-fond','--couleur-page',3],
['--couleur-ligne','--couleur-surface',1.25],['--couleur-ligne','--couleur-page',1.25]];
for(const [nom,b] of Object.entries(BLOCS)){let nok=0; let s='';
 for(const [x,y,seuil] of PA){const r=cr(b[x],b[y]); if(r<seuil){nok++;s+=`  ECHEC ${x}(${b[x]}) sur ${y}(${b[y]}) = ${r} < ${seuil}\n`}}
 console.log(`theme ${nom}: ${nok===0?'TOUT PASSE':nok+' echec(s)'}\n${s}`);}
