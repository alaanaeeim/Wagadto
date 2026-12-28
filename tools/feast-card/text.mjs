// Shapes the Arabic text into outlines the 3D scene can extrude.
import * as hb from 'harfbuzzjs'; import fs from 'fs';
const F='../../assets/fonts/';
const out={};
const add=(key,text,file)=>{const face=new hb.Face(new hb.Blob(new Uint8Array(fs.readFileSync(file.includes('/')?file:F+file)).buffer));const font=new hb.Font(face);
 const b=new hb.Buffer();b.addText(text);b.guessSegmentProperties();hb.shape(font,b);const pos=b.getGlyphPositions();let x=0;const g=[];
 b.getGlyphInfos().forEach((i,k)=>{const p=pos[k];const d=font.glyphToPath(i.codepoint);if(d)g.push({d,x:x+p.xOffset,y:p.yOffset});x+=p.xAdvance});out[key]={g,width:x,upem:face.upem}};
add('title','عيد ميلاد مجيد','./Lalezar.ttf');
add('verse','المجد لله في الأعالي، وعلى الأرض السلام، وبالناس المسرة','Amiri-Bold.ttf');
for(const n of ['5','10','20']) add(n,n,'./Lalezar.ttf');
add('0','؟','./Lalezar.ttf');
add('pounds','جنيه','./Lalezar.ttf');
fs.writeFileSync('text.json',JSON.stringify(out));console.log(Object.entries(out).map(([k,v])=>k+':'+v.g.length+':'+v.width+'/'+v.upem).join(' '));
