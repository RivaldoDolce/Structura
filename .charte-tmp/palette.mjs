const lin=(c)=>{const s=c/255;return s<=0.04045?s/12.92:((s+0.055)/1.055)**2.4};
const lum=(h)=>{const c=h.replace('#','');const [r,g,b]=[0,2,4].map(i=>parseInt(c.slice(i,i+2),16));return 0.2126*lin(r)+0.7152*lin(g)+0.0722*lin(b)};
const cr=(a,b)=>+(((Math.max(lum(a),lum(b))+0.05)/(Math.min(lum(a),lum(b))+0.05)).toFixed(2));
const S={page:'#0B1622',surface:'#111C28',s2:'#1A2634',ligne:'#243343',bordure:'#66798A',
 encre:'#F4F6F8',encre2:'#B6C2CE',encre3:'#93A2B0',accent:'#E3925F',accentSurvol:'#EEA87E',
 accentEncre:'#1A0A02',succes:'#63BD84',attention:'#E0A84B',danger:'#E9705F'};
console.log('--- SOMBRE (fond surface) ---');
for(const [k,v] of Object.entries(S)) console.log(k.padEnd(13), v, 'page',cr(v,S.page), '| surface',cr(v,S.surface), '| s2',cr(v,S.s2));
const L={page:'#F2F4F6',surface:'#FFFFFF',s2:'#E9ECEF',ligne:'#D7DDE2',bordure:'#6C7885',
 encre:'#0B1622',encre2:'#42505F',encre3:'#5E6C7A',accent:'#B9561F',accentTexte:'#8A3F12',accentSurvol:'#98450F',
 accentEncre:'#FFFFFF',succes:'#0F7A4D',attention:'#8A5A00',danger:'#B3261E'};
console.log('--- CLAIR ---');
for(const [k,v] of Object.entries(L)) console.log(k.padEnd(13), v, 'page',cr(v,L.page),'| surface',cr(v,L.surface), '| s2',cr(v,L.s2));
