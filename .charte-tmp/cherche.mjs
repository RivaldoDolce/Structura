const lin=(c)=>{const s=c/255;return s<=0.04045?s/12.92:((s+0.055)/1.055)**2.4};
const lum=(h)=>{const c=h.replace('#','');const [r,g,b]=[0,2,4].map(i=>parseInt(c.slice(i,i+2),16));return 0.2126*lin(r)+0.7152*lin(g)+0.0722*lin(b)};
const cr=(a,b)=>+(((Math.max(lum(a),lum(b))+0.05)/(Math.min(lum(a),lum(b))+0.05)).toFixed(2));
const hsv=(H,S,V)=>{const C=V*S,X=C*(1-Math.abs(((H/60)%2)-1)),m=V-C;let[r,g,b]=H<60?[C,X,0]:H<120?[X,C,0]:H<180?[0,C,X]:H<240?[0,X,C]:H<300?[X,0,C]:[C,0,X];
 return '#'+[r+m,g+m,b+m].map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('')};
// Latérite #B9561F -> H 21.4, S .832, V .7255. On ne touche qu'à V.
for(let V=0.7255;V>0.45;V-=0.0125){const h=hsv(21.4,0.832,V);
 console.log(h,'V',V.toFixed(4),'| blanc',cr('#FFFFFF',h),'| beton',cr('#E9ECEF',h),'| page',cr('#F2F4F6',h),'| stile sur lat',cr('#1A0A02',h));}
