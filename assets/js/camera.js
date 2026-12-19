/* عرض مباشر من الكاميرا بإذن المتصفح، وبديل صورة محلي عند تعذر البث. لا تجاوز لأذونات الخصوصية. */
(function(){
'use strict';
let host=null,video=null,shape=null,meta=null,message=null,opts=null,stream=null,front=false,scale=1,rx=-8,ry=0,panX=0,panY=0,lastPointer=null,token=0,closing=false,photoURL=null,cameraRenderer=null;
const cameraPointers=new Map();
const cameraTapOrigins=new Map();
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const mobileDevice=()=>/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||(/Macintosh/i.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
function el(selector){return host?.querySelector(selector)}
function create(){if(host)return;
 host=document.createElement('section');host.id='chemCrossCamera';host.className='camera-shell camera-direct';host.setAttribute('role','dialog');host.setAttribute('aria-modal','true');host.setAttribute('aria-label','استوديو الكاميرا');
 host.innerHTML=`<div class="camera-toolbar"><strong class="camera-heading">استوديو الواقع المعزز</strong><button class="camera-close" type="button" data-cam-action="close" aria-label="إغلاق الكاميرا">×</button></div>
 <div class="camera-view"><video class="camera-video" autoplay muted playsinline webkit-playsinline aria-label="مشهد الكاميرا"></video><img class="camera-photo" alt="صورة كاميرا محلية لخلفية التجربة"><div class="camera-backdrop"></div><div class="camera-object" tabindex="0" role="group" aria-label="نموذج علمي تفاعلي"></div><span class="camera-chip" id="camInfo"></span><span class="camera-static-caption" id="camCaption"></span><span class="camera-status" aria-live="polite" id="camMessage"></span></div>
 <div class="camera-control-deck"><div class="camera-title-line"><strong id="camTitle"></strong><small id="camSubtitle"></small></div><div class="camera-tools"><button type="button" class="camera-retry" data-cam-action="retry" hidden>تشغيل الكاميرا من جديد</button><button type="button" data-cam-action="switch">تبديل الكاميرا <span aria-hidden="true">↺</span></button><button type="button" data-cam-action="photo">فتح كاميرا الجهاز / صورة</button><button type="button" data-cam-action="smaller">تصغير −</button><button type="button" data-cam-action="larger">تكبير +</button><button type="button" data-cam-action="reset">إعادة العرض</button><button type="button" class="cam-xr-button" data-cam-action="native" hidden>تثبيت على السطح</button></div><div class="camera-action-strip" id="camActions" aria-label="أحداث التجربة"></div><div class="camera-particle-controls" id="camParticles"></div><div id="cameraHelp" class="camera-help" role="status" hidden></div><p class="camera-note">النموذج تعليمـي فوق مشهد الكاميرا؛ لا يُظهر الجسيمات الصغيرة حقيقةً بالتصوير. تثبيت المجسم على سطح يتطلب دعم WebXR.</p><input class="camera-capture-input" type="file" accept="image/*" capture="environment" aria-label="اختيار صورة أو التقاط صورة"></div>`;
 document.body.appendChild(host);
 video=el('.camera-video');shape=el('.camera-object');meta=el('#camInfo');message=el('#camMessage');
 video.muted=true;video.autoplay=true;video.playsInline=true;
 host.addEventListener('click',handleClick);
 el('.camera-capture-input').addEventListener('change',evt=>{
  const file=evt.target.files?.[0];if(!file)return;
  if(!file.type.startsWith('image/')){setHelp('اختر صورة من كاميرا الجهاز أو المعرض.');return}
  if(photoURL)URL.revokeObjectURL(photoURL);photoURL=URL.createObjectURL(file);
  el('.camera-photo').src=photoURL;host.classList.add('has-photo');host.classList.remove('camera-failed');
  if(!host.classList.contains('has-video')){message.textContent='عرض النموذج فوق الصورة الملتقطة';setHelp('يمكن تحريك النموذج وتكبيره فوق الصورة. للبث الحي من الكاميرا، افتح الموقع عبر HTTPS واسمح بإذن الكاميرا.')}
 });
 shape.addEventListener('pointerdown',evt=>{cameraPointers.set(evt.pointerId,{x:evt.clientX,y:evt.clientY});cameraTapOrigins.set(evt.pointerId,{x:evt.clientX,y:evt.clientY,multi:cameraPointers.size>1});if(cameraPointers.size>1)cameraTapOrigins.forEach(v=>v.multi=true);lastPointer=cameraPointers.size===1?{id:evt.pointerId,x:evt.clientX,y:evt.clientY}:null;shape.setPointerCapture?.(evt.pointerId)});
 shape.addEventListener('pointermove',evt=>{const old=cameraPointers.get(evt.pointerId);if(!old)return;
  if(cameraPointers.size===2){const prev=[...cameraPointers.values()],a=prev[0],b=prev[1],before=Math.hypot(a.x-b.x,a.y-b.y),cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;cameraPointers.set(evt.pointerId,{x:evt.clientX,y:evt.clientY});const next=[...cameraPointers.values()],c=next[0],d=next[1],after=Math.hypot(c.x-d.x,c.y-d.y);panX+=((c.x+d.x)/2-cx);panY+=((c.y+d.y)/2-cy);if(before>10)scale=clamp(scale*after/before,.55,2.6);
  }else{cameraPointers.set(evt.pointerId,{x:evt.clientX,y:evt.clientY});ry=clamp(ry+(evt.clientX-old.x)*.38,-180,180);rx=clamp(rx-(evt.clientY-old.y)*.32,-75,75)}transformModel()});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])shape.addEventListener(ev,evt=>{const start=cameraTapOrigins.get(evt.pointerId);if(ev==='pointerup'&&start&&!start.multi&&Math.hypot(evt.clientX-start.x,evt.clientY-start.y)<6)placeCameraModel(evt.clientX,evt.clientY);cameraTapOrigins.delete(evt.pointerId);cameraPointers.delete(evt.pointerId);const one=[...cameraPointers.entries()][0];lastPointer=one?{id:one[0],...one[1]}:null});
 // في عرض الكاميرا البديل يمكن نقل المجسم إلى موضع اللمس على الصورة، دون ادعاء تتبّع سطح حقيقي.
 el('.camera-view').addEventListener('pointerup',evt=>{if(evt.target.closest('.camera-object')||evt.target.closest('button'))return;placeCameraModel(evt.clientX,evt.clientY)});
 shape.addEventListener('wheel',evt=>{evt.preventDefault();scale=clamp(scale+(evt.deltaY<0?.09:-.09),.55,2.6);transformModel()},{passive:false});
 document.addEventListener('keydown',evt=>{if(evt.key==='Escape'&&host?.classList.contains('active'))close()});
}
function disposeCameraRenderer(){if(cameraRenderer){try{cameraRenderer()}catch{}cameraRenderer=null}}
function update(){if(!opts||!shape)return;
 disposeCameraRenderer();shape.innerHTML=`<div class="camera-visual-fallback">${opts.render()}</div>`;
 if(opts.mount3D){const canvas=document.createElement('canvas');canvas.className='camera-gl-3d';canvas.setAttribute('aria-label','مجسم ثلاثي الأبعاد يمكن تدويره باللمس');shape.appendChild(canvas);try{cameraRenderer=opts.mount3D(canvas,()=>({rx,ry,scale}))||null;if(cameraRenderer)shape.querySelector('.camera-visual-fallback').hidden=true;else canvas.remove()}catch(e){canvas.remove()}}
 if(!cameraRenderer&&opts.mount2D){const canvas=document.createElement('canvas');canvas.className='camera-gl-3d';canvas.setAttribute('aria-label','تمثيل بمنظور ثلاثي الأبعاد قابل للتدوير');shape.appendChild(canvas);try{cameraRenderer=opts.mount2D(canvas,()=>({rx,ry,scale}))||null;if(cameraRenderer)shape.querySelector('.camera-visual-fallback').hidden=true;else canvas.remove()}catch(e){canvas.remove()}}
 transformModel();meta.textContent=opts.info?.()||'';el('#camCaption').textContent=opts.caption?.()||'';
 const box=el('#camParticles');box.innerHTML=(opts.units||[]).map(x=>`<div class="cam-unit" data-unit="${x.key}"><span>${x.label}</span><div class="cam-count" dir="rtl"><button type="button" data-cam-step="1" data-key="${x.key}" aria-label="إضافة ${x.label}">+</button><b>${opts.getValue(x.key)}</b><button type="button" data-cam-step="-1" data-key="${x.key}" aria-label="إنقاص ${x.label}">−</button></div></div>`).join('');
 el('#camActions').innerHTML=(opts.actions?.()||[]).map(a=>`<button type="button" data-cam-scene="${a.key}" aria-pressed="${!!a.selected}">${a.label}</button>`).join('');
}
function transformModel(){if(!shape)return;const move=`translate(calc(-50% + ${panX}px),calc(-50% + ${panY}px))`;shape.style.transform=cameraRenderer?move:`${move} perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${scale})`}
function placeCameraModel(x,y){if(!shape||!host?.classList.contains('active'))return;const box=el('.camera-view').getBoundingClientRect();if(!box.width||!box.height)return;shape.style.left=clamp((x-box.left)/box.width*100,8,92)+'%';shape.style.top=clamp((y-box.top)/box.height*100,9,91)+'%';panX=0;panY=0;transformModel()}
function setHelp(text){const h=el('#cameraHelp');if(h){h.textContent=text||'';h.hidden=!text}}
function setRetry(show){const b=el('[data-cam-action="retry"]');if(b)b.hidden=!show}
function stopStream(){if(stream){for(const t of stream.getTracks())t.stop();stream=null}if(video){video.pause();video.srcObject=null}}
function originProblem(){
 if(location.protocol==='content:')return 'هذا الملف مفتوح من مدير الملفات (content://). لبث الكاميرا مباشرة، افتح الصفحة عبر رابط HTTPS في Chrome أو Safari ثم اختر «السماح» للكاميرا. ويمكن الآن استخدام صورة ملتقطة من الجهاز.';
 if(location.protocol==='file:')return 'فتح ملف HTML محليًا لا يتيح بث الكاميرا في كل المتصفحات. انشر الملف عبر HTTPS لفتح الكاميرا الحية، أو استخدم التقاط صورة من الجهاز.';
 if(!window.isSecureContext)return 'بث الكاميرا المباشر يتطلب موقعًا آمنًا HTTPS (أو localhost). يمكنك اختيار صورة من كاميرا الجهاز الآن.';
 return 'المتصفح الحالي لا يتيح الوصول المباشر للكاميرا. استخدم Safari أو Chrome عبر رابط HTTPS، أو اختر صورة من الجهاز.';
}
function cameraError(error){const name=error?.name||'';
 if(['NotAllowedError','PermissionDeniedError','SecurityError'].includes(name)){
  if(!window.isSecureContext||location.protocol==='file:'||location.protocol==='content:')return originProblem();
  if(document.permissionsPolicy?.allowsFeature?.('camera')===false||document.featurePolicy?.allowsFeature?.('camera')===false)return 'الصفحة مضمّنة داخل نافذة لا تسمح بالكاميرا. افتح رابط HTTPS مباشرة في Safari أو Chrome، أو اضبط سياسة السماح للكاميرا في الموقع المستضيف.';
  return 'رفض المتصفح أو إعدادات الجهاز إذن الكاميرا. اسمح بالكاميرا من رمز إعدادات الموقع في شريط العنوان، ثم اضغط «تشغيل الكاميرا من جديد». لا يمكن للصفحة منح الإذن تلقائيًا.';
 }
 if(['NotFoundError','DevicesNotFoundError'].includes(name))return 'لا توجد كاميرا متاحة على هذا الجهاز. جرّب تبديل الكاميرا أو اختيار صورة.';
 if(['NotReadableError','TrackStartError'].includes(name))return 'الكاميرا مستخدمة بواسطة تطبيق آخر أو منعها النظام. أغلق التطبيق الآخر، ثم أعد المحاولة.';
 if(['OverconstrainedError'].includes(name))return 'تعذّر اختيار دقة التصوير المطلوبة. جرّب إعادة المحاولة.';
 return 'تعذّر بدء بث الكاميرا. اضغط إعادة التشغيل أو استخدم صورة من كاميرا الجهاز.';
}
function launchCapture(){const input=el('.camera-capture-input');if(!input)return;input.setAttribute('capture',front?'user':'environment');input.value='';input.click()}
async function startCamera({autoCaptureOnInsecure=false}={}){
 const thisToken=++token;stopStream();host.classList.remove('has-video','camera-failed');setRetry(false);
 message.textContent='جارٍ فتح الكاميرا…';setHelp('');
 if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){
  message.textContent='البث المباشر غير متاح من طريقة فتح هذا الملف';setHelp(originProblem());setRetry(false);host.classList.add('camera-failed');
  // تبقى تجربة التقاط الصورة اختيارية، دون فتح منتقي الملفات تلقائيًا.
  return;
 }
 try{
  const facing=front?'user':'environment';let next;
  try{
   next=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:facing}}});
  }catch(e){
   // تخفيف القيود فقط عند غياب الكاميرا المطلوبة، ولا نحاول تجاوز رفض الإذن.
   if(['NotFoundError','DevicesNotFoundError','OverconstrainedError'].includes(e.name))next=await navigator.mediaDevices.getUserMedia({audio:false,video:true});
   else throw e;
  }
  if(thisToken!==token||closing){next.getTracks().forEach(t=>t.stop());return}
  stream=next;video.srcObject=next;
  const track=next.getVideoTracks()[0];
  if(track)track.addEventListener('ended',()=>{if(thisToken===token&&!closing){host.classList.remove('has-video');host.classList.add('camera-failed');message.textContent='توقف بث الكاميرا';setRetry(true);setHelp('أعد تشغيل الكاميرا؛ ربما توقف التصوير من إعدادات الجهاز.')}});
  // ربط الفيديو بالبث قبل إظهار طبقة الكاميرا يمنع عرض شاشة سوداء على بعض الأجهزة.
  try{
   await video.play();
   if(thisToken!==token||closing)return;
   host.classList.add('has-video');host.classList.remove('camera-failed');message.textContent='';setHelp('');setRetry(false);
  }
  catch(e){
   if(thisToken!==token||closing)return;
   host.classList.remove('has-video');host.classList.add('camera-failed');
   message.textContent='الكاميرا متاحة، لكن عرض الفيديو يحتاج إلى إعادة تشغيل.';
   setRetry(true);setHelp('إذن الكاميرا متاح، لكن المتصفح أوقف التشغيل التلقائي للفيديو. اضغط زر إعادة التشغيل.');
  }
 }catch(e){
  if(thisToken!==token||closing)return;
  message.textContent='تعذّر بدء بث الكاميرا';setHelp(cameraError(e));setRetry(true);host.classList.add('camera-failed');
 }
}
async function updateNativeButton(){const btn=el('[data-cam-action="native"]');if(!btn)return;btn.hidden=true;
 if(!opts?.nativeXR||!opts.nativePossible?.()||!navigator.xr?.isSessionSupported)return;
 try{const yes=await navigator.xr.isSessionSupported('immersive-ar');if(host?.classList.contains('active')&&yes)btn.hidden=false}catch{}
}
function handleClick(evt){const step=evt.target.closest('[data-cam-step]');if(step){const key=step.dataset.key,delta=Number(step.dataset.camStep);opts?.change?.(key,delta);update();return}
 const scene=evt.target.closest('[data-cam-scene]');if(scene){opts?.selectAction?.(scene.dataset.camScene);update();return}
 const btn=evt.target.closest('[data-cam-action]');if(!btn)return;
 switch(btn.dataset.camAction){
  case 'close':close();break;
  case 'retry':if(stream?.active){video.play().then(()=>{host.classList.add('has-video');host.classList.remove('camera-failed');message.textContent='';setHelp('');setRetry(false)}).catch(()=>startCamera())}else startCamera();break;
  case 'photo':launchCapture();break;
  case 'switch':front=!front;startCamera();break;
  case 'larger':scale=clamp(scale+.12,.55,2.6);transformModel();break;
  case 'smaller':scale=clamp(scale-.12,.55,2.6);transformModel();break;
  case 'reset':scale=1;rx=-8;ry=0;panX=0;panY=0;shape.style.left='';shape.style.top='';transformModel();break;
  case 'native':{const start=opts?.nativeXR;close();try{start?.()}catch(e){console.warn('Native AR was not available',e)}break}
 }
}
function open(options){if(!options?.render)return;create();closing=false;opts=options;front=/Macintosh|Windows|Linux/i.test(navigator.userAgent)&&!/Android/i.test(navigator.userAgent);
 scale=1;rx=-8;ry=0;panX=0;panY=0;cameraPointers.clear();cameraTapOrigins.clear();shape.style.left='';shape.style.top='';el('#camTitle').textContent=options.title||'المجسم';el('#camSubtitle').textContent=options.subtitle||'';
 host.classList.toggle('is-atom',!!options.units?.length);host.classList.add('active');document.body.classList.add('camera-mode-open');update();
 // ابدأ طلب الكاميرا مباشرة في معالج النقر، لا بعد await قد يفقد تفعيل المستخدم.
 void startCamera();
 void updateNativeButton();
}
function close(){if(!host)return;closing=true;token++;cameraPointers.clear();cameraTapOrigins.clear();stopStream();disposeCameraRenderer();host.classList.remove('active','has-video','has-photo','camera-failed','is-atom');document.body.classList.remove('camera-mode-open');opts=null;
 if(photoURL){URL.revokeObjectURL(photoURL);photoURL=null}const im=el('.camera-photo');if(im)im.removeAttribute('src');setHelp('');setRetry(false);
}
window.ChemCamera={open,close,refresh:update};
})();
