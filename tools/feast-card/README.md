# كارت العيد 3D

الكنيسة وعلبة الهدية اللي في `assets/feast/` متصورين من مجسم 3D (`card.js` و`gift.js`) بإضاءة حقيقية (path tracing). لتغيير الشكل (مش جزء من التطبيق):

```sh
cd tools/feast-card
npm i --no-save three@0.170 three-gpu-pathtracer@0.0.23 three-mesh-bvh@0.7.8 harfbuzzjs@1.6
export OIDN=<فولدر Intel Open Image Denoise 2.3>   # من github.com/RenderKit/oidn/releases
mkdir -p out && node text.mjs                       # الكلام
node shot.mjs 'card.html?v=10&s=0.5' 40             # معاينة في ثواني
node shot.mjs 'card.html?v=10&s=1&n=400&t=95' 150   # النهائي، وكرره لـ 5 و20 و0
node shot.mjs 'card.html?v=10&s=1&n=400&t=95&wide' 170   # نفس المشهد أوسع، لشاشة الموبايل (scene)
node shot.mjs 'gift.html' 60                        # العلبة وغطاها
cp out/*.webp ../../assets/feast/
```

محتاج Google Chrome. `0` نسخة الكاميرا بعلامة "؟". `out/full<value>.png` الكارت بصورة تجريبية، و`out/sbox<value>.json` مكان الباب بالبكسل، ولو اتغير حدّث `DOOR` في `FeastCardView.tsx`. الخط Lalezar (رخصة OFL، مجاني للطباعة).
