/* محرك الحالة: كل تغيير يعيد رسم الجزء الضروري فقط */
const state={protons:1,electrons:1,neutrons:0,atomActivity:1,decay:'alpha',model:{x:-15,y:20,scale:1},level:1,qIndex:0,score:0,quizStarted:false};
const elements=[['هيدروجين','H'],['هيليوم','He'],['ليثيوم','Li'],['بيريليوم','Be'],['بورون','B'],['كربون','C'],['نيتروجين','N'],['أكسجين','O'],['فلور','F'],['نيون','Ne'],['صوديوم','Na'],['مغنيسيوم','Mg'],['ألومنيوم','Al'],['سيليكون','Si'],['فوسفور','P'],['كبريت','S'],['كلور','Cl'],['أرجون','Ar'],['بوتاسيوم','K'],['كالسيوم','Ca']];
const isotopes={H:[{n:0,name:'هيدروجين-1',half:'مستقر'},{n:1,name:'ديوتيريوم-2',half:'مستقر'},{n:2,name:'تريتيوم-3',half:'12.32 سنة'}],C:[{n:6,name:'كربون-12',half:'مستقر'},{n:7,name:'كربون-13',half:'مستقر'},{n:8,name:'كربون-14',half:'5730 سنة'}],U:[{n:146,name:'يورانيوم-238',half:'4.47 مليار سنة'}]};
const overlay=document.getElementById('overlay'),bodyEl=document.body,panelBody=document.getElementById('panelBody'),panelTitle=document.getElementById('panelTitle'),panelIcon=document.getElementById('panelIcon'),toast=document.getElementById('toast');let toastTimer;
/* محرك أصوات Web Audio API: لا يحتاج ملفات خارجية ويعمل بعد أول لمسة من المستخدم */
let audioCtx=null;
function audioReady(){if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume();return audioCtx}
function tone(freq,duration=.08,type='sine',volume=.035,delay=0){try{const c=audioReady(),o=c.createOscillator(),g=c.createGain(),t=c.currentTime+delay;o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(60,freq*.82),t+duration);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+duration+.02)}catch(e){}}
function soundTouch(){tone(520,.045,'sine',.025)}
function soundOpen(){tone(330,.07,'sine',.025);tone(520,.11,'sine',.025,.06)}
function soundSuccess(){tone(523,.1,'sine',.04);tone(659,.1,'sine',.04,.09);tone(784,.16,'sine',.045,.18)}
function soundError(){tone(190,.16,'sawtooth',.025);tone(130,.18,'sawtooth',.02,.1)}
function soundAtom(){tone(260,.07,'triangle',.025);tone(390,.1,'triangle',.03,.07)}
function soundParticle(kind,direction){const base=kind==='protons'?220:kind==='neutrons'?310:460;const shift=direction==='plus'?1.22:.78;tone(base*shift,.075,kind==='electrons'?'sine':'triangle',.04);tone(base*shift*1.45,.09,kind==='electrons'?'sine':'triangle',.028,.07)}
function soundActivityNumber(){tone(430,.06,'sine',.03);tone(650,.1,'sine',.028,.06)}
function soundDrag(){tone(250,.05,'triangle',.018)}
function soundReaction(){tone(180,.11,'square',.02);tone(360,.12,'triangle',.03,.1);tone(540,.18,'sine',.035,.22)}
// لا يوجد صوت عام لكل نقرة؛ الأصوات مرتبطة بالأحداث التعليمية المحددة فقط.
const panels={atom:['مختبر الذرة','fa-atom',renderAtom],periodic:['الجدول الدوري','fa-table-cells',renderAtom],ionic:['تكوين رابطة أيونية','fa-link',renderIonic],covalent:['الرابطة التساهمية','fa-share-nodes',renderCovalent],quiz:['اختبر فهمك','fa-clipboard-check',renderQuiz]};
function openPanel(key){if(atomGL&&!atomXRSession)destroyAtomViewer();const p=panels[key];if(!p)return;if(key==='atom')state.atomActivity=1;else if(key==='periodic')state.atomActivity=2;panelTitle.textContent=p[0];panelIcon.className='fa-solid '+p[1];document.getElementById('atomHeaderTabs').innerHTML='';panelBody.innerHTML=p[2]();panelBody.style.flex=key==='periodic'?'1 1 auto':'';const footer=document.getElementById('panelFooterControls');if(footer)footer.innerHTML=key==='periodic'?periodicControls():key==='atom'?atomControls():'';overlay.classList.add('active');overlay.setAttribute('aria-hidden','false');bodyEl.classList.add('modal-open');document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.open===key));bind(key)}
function closePanel(){if(atomGL&&!atomXRSession)destroyAtomViewer();overlay.classList.remove('active');overlay.setAttribute('aria-hidden','true');bodyEl.classList.remove('modal-open');document.querySelectorAll('.nav-item').forEach(b=>b.classList.remove('active'))}
document.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',()=>openPanel(b.dataset.open)));document.getElementById('closePanel').addEventListener('click',closePanel);overlay.addEventListener('click',e=>{if(e.target===overlay)closePanel()});document.addEventListener('keydown',e=>{if(e.key==='Escape')closePanel()});
function getElement(){return elements[Math.min(elements.length-1,Math.max(0,state.protons-1))]}
function particles(type,count){return Array.from({length:Math.min(count,18)},()=>`<i class="particle ${type}"></i>`).join('')}
function periodic(){const pos={};const put=(z,row,col)=>pos[z]=[row,col];put(1,1,1);put(2,1,18);put(3,2,1);put(4,2,2);for(let z=5;z<=10;z++)put(z,2,z+8);put(11,3,1);put(12,3,2);for(let z=13;z<=18;z++)put(z,3,z);for(let z=19;z<=36;z++)put(z,4,z-18);for(let z=37;z<=54;z++)put(z,5,z-36);put(55,6,1);put(56,6,2);put(57,6,3);for(let z=72;z<=86;z++)put(z,6,z-68);put(87,7,1);put(88,7,2);put(89,7,3);for(let z=104;z<=118;z++)put(z,7,z-100);const focus=`<div class="periodic-focus embedded-focus"><span><small>العدد الذري</small><b>${state.protons}</b></span><strong>${getElement()[1]}</strong><span><small>النيوترونات</small><b>${state.neutrons}</b></span></div>`;return focus+Object.entries(pos).map(([z,rc])=>`<button class="element-cell ${Number(z)===state.protons?'active':''}" style="grid-column:${rc[1]};grid-row:${rc[0]}" data-periodic-z="${z}"><b>${periodicSymbols[Number(z)-1]||''}</b><small>${z}</small></button>`).join('')}
const periodicSymbols=['H','He','Li','Be','B','C','N','O','F','Ne','Na','Mg','Al','Si','P','S','Cl','Ar','K','Ca','Sc','Ti','V','Cr','Mn','Fe','Co','Ni','Cu','Zn','Ga','Ge','As','Se','Br','Kr','Rb','Sr','Y','Zr','Nb','Mo','Tc','Ru','Rh','Pd','Ag','Cd','In','Sn','Sb','Te','I','Xe','Cs','Ba','La','Ce','Pr','Nd','Pm','Sm','Eu','Gd','Tb','Dy','Ho','Er','Tm','Yb','Lu','Hf','Ta','W','Re','Os','Ir','Pt','Au','Hg','Tl','Pb','Bi','Po','At','Rn','Fr','Ra','Ac','Th','Pa','U','Np','Pu','Am','Cm','Bk','Cf','Es','Fm','Md','No','Lr','Rf','Db','Sg','Bh','Hs','Mt','Ds','Rg','Cn','Nh','Fl','Mc','Lv','Ts','Og'];
function nuclideChart(){let cells='';for(let z=10;z>=1;z--){for(let n=0;n<=12;n++){const visible=(n>=Math.max(0,z-3)&&n<=Math.min(12,z+4))||(z<=2&&n<=5);const stable=Math.abs(n-z)<=1;const active=z===state.protons&&n===state.neutrons;const type=stable?'stable':((n<z-1)?'proton':(n>z+2?'beta':'alpha'));cells+=`<button class="nuclide-cell ${visible?'':'blank'} ${type} ${active?'active':''}" data-nuclide-p="${z}" data-nuclide-n="${n}" title="بروتونات ${z} · نيوترونات ${n}">${active?getElement()[1]:''}</button>`}}return `<div class="nuclide-chart-wrap"><div class="nuclide-chart-title"><strong>مخطط النويات الجزئية</strong><small>تتغير الخلية والأرقام مع عدد الجسيمات</small></div><div class="nuclide-chart-body"><div class="nuclide-y-title">رقم البروتون</div><div class="nuclide-y-numbers">${Array.from({length:10},(_,i)=>{const z=10-i;return `<span class="${z===state.protons?'axis-active-proton':''}">${z}</span>`}).join('')}</div><div class="nuclide-chart-main"><div class="nuclide-x-numbers">${Array.from({length:13},(_,i)=>`<span class="${i===state.neutrons?'axis-active-neutron':''}">${i}</span>`).join('')}</div><div class="nuclide-grid">${cells}</div><div class="nuclide-x-title">رقم النيوترون →</div></div></div><div class="nuclide-readout"><span class="readout-proton">● بروتون: <b>${state.protons}</b></span><span class="readout-neutron">● نيوترون: <b>${state.neutrons}</b></span><span class="readout-electron">● إلكترون: <b>${state.electrons}</b></span></div><div class="nuclide-legend"><span><i class="stable"></i>مستقر</span><span><i class="alpha"></i>تحلل α</span><span><i class="beta"></i>تحلل β</span><span><i class="proton"></i>إشعاع بروتون</span></div></div>`}
function atomControls(){return `<div class="atom-controls"><div class="control-unit"><div class="control-buttons"><button class="mini-btn gold" data-count="protons" data-step="1">+</button><b>${state.protons}</b><button class="mini-btn" data-count="protons" data-step="-1">−</button></div><span class="control-name"><i class="fa-solid fa-circle-plus proton-icon"></i> بروتون</span></div><div class="control-unit"><div class="control-buttons"><button class="mini-btn gold" data-count="neutrons" data-step="1">+</button><b>${state.neutrons}</b><button class="mini-btn" data-count="neutrons" data-step="-1">−</button></div><span class="control-name"><i class="fa-solid fa-circle neutron-icon"></i> نيوترون</span></div><div class="control-unit"><div class="control-buttons"><button class="mini-btn gold" data-count="electrons" data-step="1">+</button><b>${state.electrons}</b><button class="mini-btn" data-count="electrons" data-step="-1">−</button></div><span class="control-name"><i class="fa-solid fa-bolt electron-icon"></i> إلكترون</span></div></div>`}
function electronParticles(){let out='';const total=Math.min(state.electrons,20);for(let i=0;i<total;i++){const angle=(360/Math.max(1,total))*i;const radius=i<2?86:124;out+=`<i class="orbit-electron" style="transform:rotate(${angle}deg) translateX(${radius}px)"></i>`}return out}
function atomSphere(){const [name,symbol]=getElement(),charge=state.protons-state.electrons,mass=state.protons+state.neutrons;return `<div class="model-card atom-model-card" id="modelCard"><div class="model-stage"><div class="molecule" id="molecule" style="transform:rotateX(${state.model.x}deg) rotateY(${state.model.y}deg) scale(${state.model.scale})"><div class="atom-cluster model-cluster">${clusterParticles()}</div>${electronParticles()}<div class="molecule-ring"></div><div class="molecule-ring r2"></div><div class="molecule-ring r3"></div><div class="molecule-core">${symbol}</div></div></div><div class="zoom-controls"><button id="zoomIn" aria-label="تكبير"><i class="fa-solid fa-plus"></i></button><button id="zoomOut" aria-label="تصغير"><i class="fa-solid fa-minus"></i></button><button id="resetModel" aria-label="إعادة الضبط"><i class="fa-solid fa-rotate"></i></button></div><div class="atom-model-label"><strong>${name} · ${symbol}</strong><small>العدد الكتلي ${mass} · الشحنة ${charge>0?'+':''}${charge}</small></div></div>`}
function clusterParticles(){const out=[];let index=0;const coords=[[0,0,0],[-18,-12,10],[18,-12,-8],[-22,14,-4],[22,14,7],[0,24,18],[0,-25,-18],[-28,0,8],[28,0,-9],[-12,4,25],[12,4,-25],[-6,-20,20],[6,20,-20],[-30,-16,-12],[30,16,12],[-16,26,3],[16,-26,-3],[-35,8,0],[35,-8,0]];for(let i=0;i<state.protons && index<coords.length;i++,index++){const c=coords[index];out.push(`<i class="cluster-particle cp" style="transform:translate3d(${c[0]}px,${c[1]}px,${c[2]}px)"></i>`)}for(let i=0;i<state.neutrons && index<coords.length;i++,index++){const c=coords[index];out.push(`<i class="cluster-particle cn" style="transform:translate3d(${c[0]}px,${c[1]}px,${c[2]}px)"></i>`)}return out.join('')}
function atomFacts(){const [name,symbol]=getElement(),charge=state.protons-state.electrons,mass=state.protons+state.neutrons;return `<div class="fact-strip"><div class="fact"><b>${state.protons}</b><small>عدد ذري</small></div><div class="fact"><b>${mass}</b><small>عدد كتلي</small></div><div class="fact"><b>${symbol}</b><small>${name}</small></div><div class="fact"><b>${charge>0?'+':''}${charge}</b><small>الشحنة</small></div></div>`}
function activityHeading(title,description){return `<div class="activity-heading"><h4>${title}</h4><p>${description}</p></div>`}
function renderAtomActivity(){return renderAtomActivityNew()}
function atomTabsMarkup(){return `<div class="atom-activity-tabs">${[['1','بناء الذرة'],['2','الجدول الدوري']].map((x,i)=>`<button class="atom-tab ${state.atomActivity===i+1?'active':''}" data-atom-activity="${i+1}"><b>${x[0]}</b><span>${x[1]}</span></button>`).join('')}</div>`}
function renderAtom(){return renderAtomActivity()}
function decayText(type,s){return type==='alpha'?`تحلل ألفا: تفقد النواة 2 بروتون و2 نيوترون. مثال: ${s}-A ⟶ ${s}-4 + α.`:type==='beta'?`تحلل بيتا السالب: يتحول نيوترون إلى بروتون وينبعث إلكترون. العدد الذري يزيد بمقدار 1.`:type==='proton'?`انبعاث بروتون: تفقد النواة بروتونًا، فينخفض العدد الذري بمقدار 1.`:type==='neutron'?`انبعاث نيوترون: تفقد النواة نيوترونًا، فينخفض العدد الكتلي بمقدار 1.`:'أشعة غاما: تنخفض طاقة النواة دون تغيير العدد الذري أو الكتلي.'}
function renderIonic(){return renderIonicNew()}
function renderCovalent(){return renderCovalentNew()}
function renderReaction(){return renderReactionNew()}
const quizLevels={1:[['ما الذي يحدث في الرابطة الأيونية؟',['تنتقل إلكترونات','تختفي الإلكترونات','تتوقف الذرات'],0,'mc'],['هل الذرة المتعادلة لها شحنة كلية تساوي صفرًا؟',['صح','خطأ'],0,'tf'],['ما جسيم النواة الموجب؟',['البروتون','الإلكترون','الفوتون'],0,'mc'],['العدد الذري يساوي عدد البروتونات؟',['صح','خطأ'],0,'tf'],['ما رمز الصوديوم؟',['Na','So','Sd'],0,'mc'],['الإلكترون شحنته سالبة؟',['صح','خطأ'],0,'tf'],['ما الذي يحدد هوية العنصر؟',['عدد البروتونات','عدد النيوترونات','عدد المدارات'],0,'mc'],['كلوريد الصوديوم مركب أيوني؟',['صح','خطأ'],0,'tf'],['ما جسيم النواة المتعادل؟',['النيوترون','البروتون','الإلكترون'],0,'mc'],['الإلكترونات توجد حول النواة؟',['صح','خطأ'],0,'tf'],['H₂ يمثل جزيء الهيدروجين؟',['صح','خطأ'],0,'tf'],['العمر النصفي هو زمن تحلل نصف العينة؟',['صح','خطأ'],0,'tf']],2:[['أي تغير يحدث في تحلل بيتا السالب؟',['نيوترون يتحول إلى بروتون','بروتون يتحول إلى نيوترون','تفقد النواة بروتونين'],0,'mc'],['في تحلل ألفا ينخفض العدد الذري بمقدار؟',['2','1','4'],0,'mc'],['الرابطة التساهمية تعتمد على؟',['مشاركة الإلكترونات','انتقال الإلكترونات فقط','تكوين نيوترونات'],0,'mc'],['إذا زادت النيوترونات مع ثبات البروتونات يتكون نظير جديد؟',['صح','خطأ'],0,'tf'],['طاقة أشعة غاما تغيّر العدد الكتلي؟',['صح','خطأ'],1,'tf'],['ما العدد الكتلي؟',['بروتونات + نيوترونات','إلكترونات + بروتونات','نيوترونات - بروتونات'],0,'mc'],['العمر النصفي لا يعتمد على كمية العينة؟',['صح','خطأ'],0,'tf'],['الأيون الموجب فقد إلكترونات؟',['صح','خطأ'],0,'tf'],['الرابطة الثلاثية تشارك كم زوجًا؟',['3','1','2'],0,'mc'],['يؤدي اكتساب إلكترون إلى أيون سالب؟',['صح','خطأ'],0,'tf'],['النواة الأكثر استقرارًا تقع قرب حزام الاستقرار؟',['صح','خطأ'],0,'tf'],['تفاعل الاحتراق يحتاج غالبًا إلى الأكسجين؟',['صح','خطأ'],0,'tf']]};
function renderQuiz(){return renderQuizNew()}
function renderQuizResult(){const total=quizLevels[state.level].length,pct=Math.round(state.score/total*100),pass=pct>=60;return `<div class="result-screen show"><h4>${pass?'نتيجة رائعة!':'نتيجة المحاولة'}</h4><div class="score-ring" style="--score:${pct}%"><div class="score-ring-content"><strong>${pct}%</strong><small>${state.score} من ${total}</small></div></div><p style="color:var(--muted)">${pass?'أتممت المستوى بنجاح. استمر إلى التحدي التالي.':'يمكنك إعادة المستوى وتحسين نتيجتك.'}</p><div class="result-actions"><button class="primary-btn" id="retryQuiz"><i class="fa-solid fa-rotate"></i> إعادة المستوى</button>${state.level<2?'<button class="experiment-btn" id="nextLevel">المستوى الثاني <i class="fa-solid fa-arrow-left"></i></button>':''}</div></div>`}
function bind(key){if(key==='atom'||key==='periodic')bindAtom();if(key==='periodic')bindPeriodicControls();if(key==='ionic')bindIonic();if(key==='covalent')bindCovalent();if(key==='reaction')bindReaction();if(key==='quiz')bindQuiz()}
function atomRerender(message='تم تحديث الذرة'){return atomRerenderNew(message)}
function bindAtom(){return bindAtomNew()}
function bindIonic(){return bindIonicNew()}
function bindCovalent(){return bindCovalentNew()}
function bindReaction(){return bindReactionNew()}
function bindQuiz(){return bindQuizNew()}
function showToast(title,text,duration=2200){clearTimeout(toastTimer);document.getElementById('toastTitle').textContent=title;document.getElementById('toastText').textContent=text;toast.classList.add('show');toastTimer=setTimeout(()=>toast.classList.remove('show'),duration)}
function celebrate(){const c=document.getElementById('celebration');c.innerHTML='';for(let i=0;i<26;i++){const s=document.createElement('span');s.className='confetti';s.style.left=Math.random()*100+'%';s.style.animationDelay=Math.random()*.8+'s';s.innerHTML=`<i class="fa-solid ${i%3===0?'fa-heart':i%3===1?'fa-thumbs-up':'fa-star'}"></i>`;c.appendChild(s)}setTimeout(()=>c.innerHTML='',3500)}
/* ===================== ترقيات مختبر الذرة داخل التصميم الأصلي ===================== */
const VERIFIED_NUCLIDES={
 '1-0':{name:'هيدروجين-1',status:'مستقر',half:null},'1-1':{name:'ديوتيريوم (هيدروجين-2)',status:'مستقر',half:null},'1-2':{name:'تريتيوم (هيدروجين-3)',status:'مشع',half:'12.32 سنة'},
 '6-6':{name:'كربون-12',status:'مستقر',half:null},'6-7':{name:'كربون-13',status:'مستقر',half:null},'6-8':{name:'كربون-14',status:'مشع',half:'5730 سنة'},
 '8-8':{name:'أكسجين-16',status:'مستقر',half:null},'8-10':{name:'أكسجين-18',status:'مستقر',half:null},
 '11-12':{name:'صوديوم-23',status:'مستقر',half:null},'11-13':{name:'صوديوم-24',status:'مشع',half:'14.96 ساعة'}
};
const NUCLEAR_EXAMPLES=[['1-2','هيدروجين-3 · 12.32 سنة'],['6-8','كربون-14 · 5730 سنة'],['11-13','صوديوم-24 · 14.96 ساعة']];
const SCIENCE_QWHY={
 1:['تنتقل إلكترونات مستوى الطاقة الخارجي من ذرة إلى أخرى، ثم تتجاذب الأيونات المختلفة الشحنة.','عدد البروتونات الموجبة يساوي عدد الإلكترونات السالبة في الذرة المتعادلة.','البروتون داخل النواة يحمل شحنة موجبة.','العدد الذري Z هو عدد البروتونات، وهو الذي يحدد هوية العنصر.','الرمز الكيميائي للصوديوم هو Na.','الإلكترون جسيم سالب الشحنة.','يتغير العنصر عندما يتغير عدد البروتونات، بينما تغير النيوترونات ينتج نظيرًا.','NaCl مادة أيونية تتكون من شبكة بلورية من أيونات الصوديوم والكلوريد.','النيوترون جسيم متعادل كهربائيًا في النواة.','توجد الإلكترونات في مناطق حول النواة؛ المدارات الدائرية هنا تبسيط مدرسي.','الجزيء H₂ يتكوّن من ذرتي هيدروجين برابطة تساهمية أحادية.','العمر النصفي زمن تحلل نصف عدد النوى المشعة في عينة كبيرة إحصائيًا.'],
 2:['في اضمحلال بيتا السالب يتحول نيوترون إلى بروتون، ويصدر إلكترون وضديد نيوترينو.','تحلل ألفا ينقص العدد الذري 2 والعدد الكتلي 4.','الرابطة التساهمية تقوم على مشاركة أزواج من إلكترونات مستوى الطاقة الخارجي.','اختلاف عدد النيوترونات مع ثبات البروتونات يعني نظائر العنصر نفسه.','غاما تفريغ للطاقة ولا يغير Z أو A.','العدد الكتلي A مجموع البروتونات والنيوترونات في النواة.','العمر النصفي ثابت للنظير في الظروف المعتادة، مستقل عن كمية العينة الابتدائية.','الأيون الموجب ينشأ عند فقد إلكترونات؛ عدد البروتونات لا يتغير.','الرابطة الثلاثية تتضمن ثلاثة أزواج إلكترونية مشتركة؛ مثالها N₂.','باكتساب إلكترون تتكون شحنة سالبة، مثل Cl⁻.','الاستقرار النووي لا يحدد من نسبة واحدة لكل العناصر؛ البيانات هنا أمثلة موثقة.','يستهلك الاحتراق المعتاد O₂ وقد ينتج CO₂ وH₂O في الاحتراق التام للهيدروكربونات.']
};
/* تقتصر أسئلة التقويم على الروابط وحقائق الذرة اللازمة لفهمها؛ تُستبعد الموضوعات النووية والتفاعلات المستقلة. */
for(const [level,chosen] of [[1,[0,1,2,3,4,5,6,7,8,9,10]],[2,[2,5,7,8,9]]]){
 const questions=quizLevels[level],explanations=SCIENCE_QWHY[level];
 quizLevels[level]=chosen.map(i=>questions[i]);
 SCIENCE_QWHY[level]=chosen.map(i=>explanations[i]);
}
SCIENCE_QWHY[1][0]='ينتقل إلكترون من مستوى الطاقة الخارجي لذرة الصوديوم إلى ذرة الكلور، ثم تتجاذب الأيونات المختلفة الشحنة.';
SCIENCE_QWHY[2][0]='الرابطة التساهمية تقوم على مشاركة أزواج من الإلكترونات في مستويات الطاقة الخارجية للذرات.';
function escapeChem(t){return String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function atomIdentity(){const [name,symbol]=getElement(),z=state.protons,a=z+state.neutrons,q=z-state.electrons;const sign=q>0?`+${q}`:q<0?`${q}`:'0';return {name,symbol,z,a,q,sign,known:VERIFIED_NUCLIDES[`${z}-${state.neutrons}`]}}
function electronShells(n){const cap=[2,8,8,2], out=[];let left=Math.max(0,Math.min(20,n));for(const c of cap){const k=Math.min(left,c);if(k)out.push(k);left-=k;}return out}
function atomFactsNew(){const x=atomIdentity();return `<div class="fact-strip" id="atomFactsLive"><div class="fact"><b>${x.z}</b><small>العدد الذري Z</small></div><div class="fact"><b>${x.a}</b><small>العدد الكتلي A</small></div><div class="fact"><b>${x.symbol}</b><small>${x.name}</small></div><div class="fact"><b>${x.sign}</b><small>شحنة الأيون</small></div></div>`}
function atomFallbackMarkup(){const x=atomIdentity();return `<div class="molecule" id="molecule" style="transform:rotateX(${state.model.x}deg) rotateY(${state.model.y}deg) scale(${state.model.scale})"><div class="atom-cluster model-cluster">${clusterParticles()}</div>${electronParticles()}<div class="molecule-ring"></div><div class="molecule-ring r2"></div><div class="molecule-ring r3"></div><div class="molecule-core">${x.symbol}</div></div>`}
function atomSceneNew(){const x=atomIdentity();return `<div class="model-card atom-model-card ar-upgraded" id="modelCard"><canvas id="atomCanvas" class="atom-3d-canvas" aria-label="مجسم كروي تفاعلي للعنصر ${x.name}، تمثيل مبسط غير مقياسي"></canvas><div class="model-stage" id="atomFallback">${atomFallbackMarkup()}</div><div class="atom-isotope-badge" id="atomNuclideBadge"><span class="nuclide-num"><sup>${x.a}</sup><sub>${x.z}</sub></span><strong>${x.symbol}</strong><small>${x.sign==='0'?'متعادلة':`شحنة ${x.sign}`}</small></div><div class="zoom-controls"><button id="zoomIn" aria-label="تكبير المجسم" title="تكبير">+</button><button id="zoomOut" aria-label="تصغير المجسم" title="تصغير">−</button><button id="resetModel" aria-label="إعادة زاوية العرض" title="إعادة">↻</button></div><div class="atom-model-label" id="atomLiveLabel"><strong>${x.name} · ${x.symbol}</strong><small>${state.protons} بروتون · ${state.neutrons} نيوترون · ${state.electrons} إلكترون</small></div><div class="atom-ar-action"><button class="primary-btn" id="startAtomAR" type="button"><i class="fa-solid fa-cube"></i> عرض AR الحقيقي</button><small id="atomARSupport">المجسم داخل البطاقة عرض ثلاثي الأبعاد؛ AR الحقيقي يفتح كاميرا الهاتف المتوافق.</small></div><div class="atom-model-hint">اسحب للتدوير · استخدم + و − للتكبير</div></div>`}
function atomChargeInfo(){const x=atomIdentity();return `${x.q===0?'ذرة متعادلة: عدد البروتونات يساوي عدد الإلكترونات.':x.q>0?`أيون موجب بشحنة +${x.q}: عدد الإلكترونات أقل من البروتونات.`:`أيون سالب بشحنة ${x.q}: عدد الإلكترونات أكثر من البروتونات.`} التمثيل الإلكتروني الدائري مبسّط للتعلّم ولا يُظهر مدارات كمّية حقيقية.`}
function renderAtomActivityNew(){const x=atomIdentity();if(state.atomActivity===1)return `${activityHeading('النشاط ١ · بناء الذرة واستوديو الواقع المعزز','أضف بروتونات ونيوترونات وإلكترونات وشاهد رمز العنصر ومجسمه يتغيران فورًا في أول بطاقة، ثم شغّل AR على هاتف متوافق.') }<div class="subcard activity-main atom-single-card">${atomSceneNew()}${atomFactsNew()}<div class="stability stability-bottom" id="atomScienceNote"><div class="stability-head"><span>قراءة علمية للتجربة</span><strong>شحنة ${x.sign}</strong></div><small>${atomChargeInfo()}</small></div></div>`;
if(state.atomActivity===2)return `${activityHeading('النشاط ٢ · تحديد العنصر','عدد البروتونات يحدد العنصر؛ يمكنك النقر على العناصر العشرين الأولى. عرض بقية الجدول مرجعي فقط.') }<div class="subcard activity-main atom-single-card"><h4>الجدول الدوري التفاعلي</h4><div class="periodic-wrap periodic-expanded"><div class="periodic">${periodic()}</div></div><p class="activity-quiet tile-legend">Z: العدد الذري · A: العدد الكتلي لنظير مرجعي؛ وهو غير الكتلة الذرية المتوسطة.</p><p class="activity-note">يمثل المختبر العناصر العشرين الأولى فقط بدقة في هذا الإصدار. إذا غيّرت عدد النيوترونات بقي العنصر نفسه وتغيّر النظير.</p>${atomFactsNew()}</div>`;
if(state.atomActivity===3){const rec=x.known;return `${activityHeading('النشاط ٣ · الاستقرار النووي','لا يوجد مؤشر مئوي بسيط موثوق يُحسب من البروتونات والنيوترونات وحدهما؛ نعرض بيانات أمثلة محددة فقط.') }<div class="subcard activity-main atom-single-card"><h4>بيانات النظير الحالي</h4><div class="stability"><div class="stability-head"><span>${rec?escapeChem(rec.name):`نظير ${x.symbol}-${x.a}`}</span><strong>${rec?rec.status:'غير متاح'}</strong></div><small>${rec?rec.half?`نظير مشع · عمره النصفي التقريبي ${rec.half}.`:'نظير مستقر بحسب البيانات المدرجة.':'لم تُدرج بيانات موثّقة لهذا النظير، ولا يُستنتج استقراره من لون أو نسبة شكلية.'}</small></div><div class="reaction-steps">${[['¹H','مستقر'],['³H','مشع · 12.32 سنة'],['¹²C','مستقر'],['¹⁴C','مشع · 5730 سنة'],['¹⁶O','مستقر'],['²⁴Na','مشع · 14.96 ساعة']].map(z=>`<div class="step"><i class="fa-solid fa-atom"></i><span><b>${z[0]}:</b> ${z[1]}</span></div>`).join('')}</div><p class="activity-note">هذا قسم إثرائي عن النواة. التفاعل الكيميائي وتكوّن الروابط لا يغيران النواة أو العدد الذري.</p>${atomFactsNew()}</div>`}
if(state.atomActivity===4){const r=x.known;return `${activityHeading('النشاط ٤ · النظائر والتحللات','النظائر لها العدد الذري نفسه وأعداد نيوترونات مختلفة؛ تجارب التحلل التالية أمثلة مستقلة صحيحة، ولا يُفترض أن كل نظير يتحلل بكل الأنواع.') }<div class="subcard activity-main atom-single-card"><h4>اختاري نظيرًا معروفًا</h4><select class="isotope-select" id="isotopeSelect"><option value="">— اختاري مثالًا لتطبيق أعداده على الذرة —</option>${Object.entries(VERIFIED_NUCLIDES).map(([v,r])=>`<option value="${v}" ${v===`${state.protons}-${state.neutrons}`?'selected':''}>${r.name} · ${r.status}${r.half?' · '+r.half:''}</option>`).join('')}</select><div class="decay-tabs">${[['alpha','تحلل ألفا'],['beta','تحلل بيتا −'],['gamma','إشعاع غاما']].map(a=>`<button class="decay-tab ${state.decay===a[0]?'active':''}" data-decay="${a[0]}">${a[1]}</button>`).join('')}</div><div class="decay-info" id="decayInfo">${verifiedDecayText(state.decay)}</div><p class="activity-note">${r?`النظير الحالي: ${r.name} · ${r.status}.`:`لا توجد بيانات نووية موثّقة للنظير ${x.symbol}-${x.a} في قاعدة الأمثلة المحدودة.`}</p>${atomFactsNew()}</div>`}
const v=NUCLEAR_EXAMPLES.some(e=>e[0]===state.halfChoice)?state.halfChoice:'1-2';const info=VERIFIED_NUCLIDES[v],n=state.halfSteps||0,pct=100*Math.pow(.5,n);return `${activityHeading('النشاط ٥ · العمر النصفي','اختر نظيرًا مشعًا معروفًا ثم مرّر فترات العمر النصفي لرؤية النسبة المتبقية نظريًا في عينة كبيرة.') }<div class="subcard atom-single-card half-life-lab"><div class="half-life-header"><div><strong>العمر النصفي</strong><small>${info.name} · ${info.half}</small></div><div class="isotope-card"><b>نظير مشع</b><strong>${v==='1-2'?'³H':v==='6-8'?'¹⁴C':'²⁴Na'}</strong><small>${info.half}</small></div></div><select class="isotope-select" id="halfIsotope">${NUCLEAR_EXAMPLES.map(a=>`<option value="${a[0]}" ${v===a[0]?'selected':''}>${a[1]}</option>`).join('')}</select><div class="stability" style="margin-top:14px"><div class="stability-head"><span>النوى المشعة المتبقية تقديريًا</span><strong id="halfPct">${Number(pct.toFixed(2))}%</strong></div><div class="meter"><span id="halfBar" style="width:${pct}%"></span></div></div><div class="reaction-row" style="margin-top:12px"><div><strong>بداية التجربة</strong><div class="formula">100%</div></div><div class="plus">⟶</div><div><strong>بعد ${n} فترات</strong><div class="formula" id="halfFraction">${n===0?'1':`1/${2**n}`}</div></div></div><div class="reaction-controls"><button class="experiment-btn" id="halfPrev" ${n<=0?'disabled':''}>− نصف عمر</button><button class="experiment-btn" id="halfNext" ${n>=8?'disabled':''}>+ نصف عمر</button><button class="experiment-btn" id="halfReset">إعادة</button></div><p class="activity-note">العلاقة التعليمية: المتبقي = (½)ⁿ. لا يعني ذلك أن نواة مفردة تتحلل بالضبط بعد عمر نصفي واحد.</p>${atomFactsNew()}</div>`}
function verifiedDecayText(which){return which==='alpha'?'مثال موثّق: ²³⁸U ⟶ ²³⁴Th + ⁴He (α). ينقص Z بمقدار 2 وA بمقدار 4.':which==='beta'?'مثال موثّق: ¹⁴C ⟶ ¹⁴N + e⁻ + ضديد نيوترينو. يرتفع Z بمقدار 1 دون تغيير A.':'مثال: ⁹⁹ᵐTc ⟶ ⁹⁹Tc + γ. تنخفض طاقة النواة دون تغيير Z أو A.'}
function atomRerenderNew(msg='تم تحديث الذرة'){soundAtom();if(state.atomActivity!==1){openPanel('periodic');return}syncAtomUI();showToast(msg,`${getElement()[0]} · ${getElement()[1]} | بروتونات: ${state.protons}، نيوترونات: ${state.neutrons}، إلكترونات: ${state.electrons}`,1150)}
function syncAtomUI(){const x=atomIdentity();const badge=document.getElementById('atomNuclideBadge');if(badge)badge.innerHTML=`<span class="nuclide-num"><sup>${x.a}</sup><sub>${x.z}</sub></span><strong>${x.symbol}</strong><small>${x.sign==='0'?'متعادلة':`شحنة ${x.sign}`}</small>`;const label=document.getElementById('atomLiveLabel');if(label)label.innerHTML=`<strong>${x.name} · ${x.symbol}</strong><small>${state.protons} بروتون · ${state.neutrons} نيوترون · ${state.electrons} إلكترون</small>`;const fallback=document.getElementById('atomFallback');if(fallback)fallback.innerHTML=atomFallbackMarkup();const facts=document.getElementById('atomFactsLive');if(facts)facts.outerHTML=atomFactsNew();const note=document.getElementById('atomScienceNote');if(note)note.innerHTML=`<div class="stability-head"><span>قراءة علمية للتجربة</span><strong>شحنة ${x.sign}</strong></div><small>${atomChargeInfo()}</small>`;document.querySelectorAll('.panel-footer-controls [data-count]').forEach(b=>{const v=b.parentElement.querySelector('b');if(v)v.textContent=state[b.dataset.count]});const arLabel=document.getElementById('arAtomLabel');if(arLabel)arLabel.textContent=`${x.name} (${x.symbol}) — ${x.z}p · ${state.neutrons}n · ${state.electrons}e⁻`;document.querySelectorAll('.atom-xr-controls [data-xr-count]').forEach(b=>{const v=b.parentElement.querySelector('b');if(v)v.textContent=state[b.dataset.xrCount]});}
function bindAtomNew(){document.querySelectorAll('[data-atom-activity]').forEach(b=>b.addEventListener('click',()=>{state.atomActivity=Number(b.dataset.atomActivity);soundActivityNumber();openPanel(state.atomActivity===2?'periodic':'atom')}));document.querySelectorAll('.panel-footer-controls [data-count]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.count,step=Number(b.dataset.step);state[k]=Math.max(k==='protons'?1:0,Math.min(k==='protons'?20: k==='electrons'?20:30,state[k]+step));soundParticle(k,step>0?'plus':'minus');atomRerenderNew(`تم ${step>0?'إضافة':'إنقاص'} ${k==='protons'?'بروتون':k==='neutrons'?'نيوترون':'إلكترون'}`)}));document.querySelectorAll('[data-decay]').forEach(b=>b.addEventListener('click',()=>{state.decay=b.dataset.decay;openPanel(state.atomActivity===2?'periodic':'atom')}));document.querySelectorAll('[data-periodic-z]').forEach(b=>b.addEventListener('click',()=>{let z=+b.dataset.periodicZ;if(z>20){showToast('خارج نطاق النموذج','يدعم بناء الذرة تفاعليًا العناصر العشرين الأولى.');return}state.protons=z;state.electrons=z;state.neutrons= Math.max(0,Math.round(z*1.04));openPanel(state.atomActivity===2?'periodic':'atom')}));document.querySelectorAll('[data-nuclide-p]').forEach(b=>b.addEventListener('click',()=>{state.protons=+b.dataset.nuclideP;state.neutrons=+b.dataset.nuclideN;state.electrons=state.protons;openPanel(state.atomActivity===2?'periodic':'atom')}));const select=document.getElementById('isotopeSelect');if(select)select.onchange=()=>{if(!select.value)return;const [z,n]=select.value.split('-').map(Number);state.protons=z;state.neutrons=n;state.electrons=z;openPanel(state.atomActivity===2?'periodic':'atom')};const half=document.getElementById('halfIsotope');if(half)half.onchange=()=>{state.halfChoice=half.value;state.halfSteps=0;openPanel(state.atomActivity===2?'periodic':'atom')};for(const [id,delta] of [['halfPrev',-1],['halfNext',1],['halfReset',0]]){const btn=document.getElementById(id);if(btn)btn.onclick=()=>{state.halfSteps=delta===0?0:Math.max(0,Math.min(8,(state.halfSteps||0)+delta));openPanel(state.atomActivity===2?'periodic':'atom')}};
 if(state.atomActivity===1){mountAtomViewer();document.getElementById('zoomIn')?.addEventListener('click',()=>{state.model.scale=Math.min(2.2,state.model.scale+.15);syncAtomViewFallback()});document.getElementById('zoomOut')?.addEventListener('click',()=>{state.model.scale=Math.max(.5,state.model.scale-.15);syncAtomViewFallback()});document.getElementById('resetModel')?.addEventListener('click',()=>{state.model={x:-15,y:20,scale:1};syncAtomViewFallback()});document.getElementById('startAtomAR')?.addEventListener('click',startAtomAR)} }
function syncAtomViewFallback(){const mol=document.getElementById('molecule');if(mol)mol.style.transform=`rotateX(${state.model.x}deg) rotateY(${state.model.y}deg) scale(${state.model.scale})`}
function renderIonicNew(){const done=!!state.ionicDone;return `<p class="section-intro">ابدأ بذرتين متعادلتين، ثم انقل إلكترون مستوى الطاقة الخارجي من Na إلى Cl. الحركة تبسيط لعملية تكوّن الأيونات؛ NaCl الصلب شبكة أيونية وليس جزيئًا منفردًا.</p><div class="subcard"><div class="bond-board"><div class="element-box" id="naBox"><div><div class="element-circle">${done?'Na⁺':'Na'}</div><strong>الصوديوم</strong><small>${done?'Na⁺ · التوزيع 2،8':'Na · التوزيع 2،8،1'}</small>${done?'':`<div class="electron" id="dragElectron" draggable="true" role="button" tabindex="0" aria-label="إلكترون الصوديوم، اضغطه أو اسحبه للكلور"><i class="fa-solid fa-bolt"></i></div>`}</div></div><div class="bond-connector"><i class="fa-solid fa-arrow-left-long"></i><small>${done?'تم الانتقال':'انتقال إلكترون'}</small></div><div class="element-box" id="clBox"><div><div class="element-circle cl">${done?'Cl⁻':'Cl'}</div><strong>الكلور</strong><small>${done?'Cl⁻ · التوزيع 2،8،8':'Cl · التوزيع 2،8،7'}</small><div class="electron" id="dropZone"><i class="fa-solid ${done?'fa-check':'fa-bullseye'}"></i></div></div></div></div><div style="text-align:center;margin-top:16px"><button class="primary-btn" id="transferBtn"><i class="fa-solid ${done?'fa-rotate':'fa-arrow-right-arrow-left'}"></i> ${done?'إعادة التجربة':'نقل الإلكترون الآن'}</button></div>${done?'<div class="result-banner show" id="ionicResult">تكوَّن Na⁺ وCl⁻؛ بين الأيونين تجاذب كهروستاتيكي يساهم في بناء شبكة NaCl البلورية. عدد البروتونات ثابت.</div>':'<div class="result-banner" id="ionicResult"></div>'}</div>`}
function bindIonicNew(){const complete=()=>{if(state.ionicDone)return;state.ionicDone=true;soundSuccess();openPanel('ionic');showToast('تكوّنت الأيونات','فقد Na إلكترونًا، واكتسبه Cl، فتجاذبت الشحنتان المتعاكستان.')};const b=document.getElementById('transferBtn');if(b)b.onclick=()=>{if(state.ionicDone){state.ionicDone=false;openPanel('ionic')}else complete()};const source=document.getElementById('dragElectron'),box=document.getElementById('clBox');if(!source||!box)return;source.addEventListener('click',complete);source.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();complete()}});source.addEventListener('dragstart',e=>e.dataTransfer?.setData('text/plain','ionic-electron'));box.addEventListener('dragover',e=>e.preventDefault());box.addEventListener('drop',e=>{e.preventDefault();if(e.dataTransfer?.getData('text/plain')==='ionic-electron')complete()})}
const COVALENT_EXAMPLES={H2:{name:'الهيدروجين H₂',el:'H',n:1,symbol:'H—H',dots:'H : H',explain:'يتشارك كل هيدروجين إلكترونًا واحدًا ليكمل المستوى الأول بإلكترونين (قاعدة الثنائية).'},O2:{name:'الأكسجين O₂',el:'O',n:2,symbol:'O=O',dots:'O :: O',explain:'تتشارك الذرتان زوجين من الإلكترونات؛ لكل أكسجين ستة إلكترونات تكافؤ قبل الرابطة.'},N2:{name:'النيتروجين N₂',el:'N',n:3,symbol:'N≡N',dots:'N ::: N',explain:'تتشارك الذرتان ثلاثة أزواج إلكترونية؛ الرابطة ثلاثية.'}};
function renderCovalentNew(){const key=state.covalentModel||'H2',m=COVALENT_EXAMPLES[key];return `<p class="section-intro">اختر الجزيء أولًا، ثم عدد الأزواج الإلكترونية المشتركة. لا يمكن تكوين رابطة ثنائية أو ثلاثية بين ذرتي الهيدروجين.</p><div class="two-col"><div class="subcard"><div class="reaction-controls"><select class="select-control" id="covalentSelect">${Object.entries(COVALENT_EXAMPLES).map(([k,v])=>`<option value="${k}" ${key===k?'selected':''}>${v.name}</option>`).join('')}</select></div><div class="reaction-row"><div><div class="formula">${m.el}</div><small>الذرة الأولى</small></div><div class="plus"><i class="fa-solid fa-share-nodes"></i></div><div><div class="formula">${m.el}</div><small>الذرة الثانية</small></div></div><div class="reaction-controls">${[1,2,3].map(n=>`<button class="primary-btn cov-pair" data-pairs="${n}">${n===1?'زوج واحد':n===2?'زوجان':'ثلاثة أزواج'}</button>`).join('')}</div><div class="result-banner" id="covalentResult"></div></div><div class="subcard"><h4>الإلكترونات المشتركة</h4><div id="octetVisual" class="reaction-row"><span class="formula">${m.symbol}</span></div><p style="color:var(--muted);line-height:1.8" id="covalentExplain">${m.explain}</p><p class="activity-note">التمثيل رمزي مبسّط؛ أزواج الإلكترونات غير الرابطة غير معروضة كاملة في الشكل.</p></div></div>`}
function bindCovalentNew(){const s=document.getElementById('covalentSelect');if(s)s.onchange=()=>{state.covalentModel=s.value;openPanel('covalent')};document.querySelectorAll('.cov-pair').forEach(b=>b.onclick=()=>{const m=COVALENT_EXAMPLES[state.covalentModel||'H2'],n=Number(b.dataset.pairs),r=document.getElementById('covalentResult');if(n!==m.n){soundError();r.textContent=`هذا الاختيار غير صحيح لـ ${m.name}: عدد الأزواج المشتركة الصحيح ${m.n}. جرّب مجسمًا آخر من القائمة.`;r.classList.add('show');r.style.color='var(--red)';return}soundSuccess();document.getElementById('octetVisual').innerHTML=`<span class="formula">${m.dots} · ${m.symbol}</span>`;r.textContent=`✓ ${m.name}: رابطة ${n===1?'أحادية':n===2?'ثنائية':'ثلاثية'} صحيحة. ${m.explain}`;r.style.color='var(--green)';r.classList.add('show')})}
const CHEM_REACTIONS={salt:{name:'تكوين كلوريد الصوديوم',left:'2Na + Cl₂',right:'2NaCl',steps:['في البداية يوجد Na وCl₂ متعادلان.','تنشأ أيونات Na⁺ وCl⁻ بفقد واكتساب إلكترونات.','ينتج مركب أيوني في شبكة بلورية؛ المعادلة موزونة.'],coeff:[2,1,2]},water:{name:'تكوين الماء',left:'2H₂ + O₂',right:'2H₂O',steps:['تكسر روابط في جزيئات H₂ وO₂ ضمن التفاعل.','تتكون روابط O—H جديدة وتتحرر طاقة في المحصلة.','الناتج 2H₂O، وعدد ذرات H وO محفوظ.'],coeff:[2,1,2]},combustion:{name:'احتراق الميثان',left:'CH₄ + 2O₂',right:'CO₂ + 2H₂O',steps:['في الاحتراق التام يتفاعل CH₄ مع O₂.','تنكسر روابط وتتكون روابط جديدة مع انطلاق طاقة.','المنتجات CO₂ وH₂O وفق المعادلة الموزونة.'],coeff:[1,2,1,2]}};
function reactionEquationHTML(v){const r=CHEM_REACTIONS[v];return `<div class="formula">${r.left}</div><div class="plus">⟶</div><div class="formula">${r.right}</div>`}
function renderReactionNew(){const v=state.reactionType||'salt',r=CHEM_REACTIONS[v];return `<p class="section-intro">اختر التفاعل، تحقّق من موازنته، ثم شاهد خطوات مبسطة. تُحفظ الذرات في المعادلة الكيميائية ولا تتحول عناصرها إلى عناصر أخرى.</p><div class="subcard"><div class="reaction-controls"><select class="select-control" id="reactionSelect">${Object.entries(CHEM_REACTIONS).map(([id,x])=>`<option value="${id}" ${id===v?'selected':''}>${x.name}</option>`).join('')}</select><button class="experiment-btn" id="reactBtn"><i class="fa-solid fa-play"></i> تشغيل التفاعل</button></div><div class="reaction-row" id="reactionEquation">${reactionEquationHTML(v)}</div><div class="reaction-steps" id="reactionSteps"><div class="step"><i class="fa-solid fa-circle-info"></i><span>معادلة موزونة. اضغط تشغيل لمتابعة التفسير العلمي خطوة بخطوة.</span></div></div><p class="activity-note">المحاكاة النصية تشرح المبدأ ولا تمثل حركة الذرات الجزيئية في زمن فعلي.</p></div>`}
function bindReactionNew(){const s=document.getElementById('reactionSelect');s.onchange=()=>{state.reactionType=s.value;document.getElementById('reactionEquation').innerHTML=reactionEquationHTML(s.value);document.getElementById('reactionSteps').innerHTML='<div class="step"><i class="fa-solid fa-circle-info"></i><span>معادلة موزونة. اضغط تشغيل لمتابعة التفسير العلمي خطوة بخطوة.</span></div>'};document.getElementById('reactBtn').onclick=()=>{const r=CHEM_REACTIONS[s.value];soundReaction();document.getElementById('reactionSteps').innerHTML=r.steps.map((x,i)=>`<div class="step"><i class="fa-solid fa-${i===2?'check-circle':'arrow-left'}"></i><span><b>الخطوة ${i+1}:</b> ${x}</span></div>`).join('');showToast('معادلة موزونة','تساوى عدد ذرات كل عنصر قبل التفاعل وبعده.')}}
function quizShuffle(){const key=`${state.level}/${state.qIndex}`;state.quizPermutations||={};if(!state.quizPermutations[key]){const q=quizLevels[state.level][state.qIndex];const perms=q[1].map((_,i)=>i);for(let i=perms.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[perms[i],perms[j]]=[perms[j],perms[i]]}state.quizPermutations[key]=perms}return state.quizPermutations[key]}
function renderQuizNew(){const list=quizLevels[state.level],q=list[state.qIndex];if(!q)return renderQuizResult();const p=quizShuffle(),picked=state.quizPicked;const feedback=picked!==undefined;return `<div class="quiz-top"><span class="level-badge">المستوى ${state.level} · ${q[3]==='tf'?'صح أو خطأ':'اختيار من متعدد'}</span><div class="progress-line"><span style="width:${((state.qIndex)/list.length)*100}%"></span></div><strong>${state.qIndex+1}/${list.length}</strong></div><div class="quiz-question"><span class="quiz-kind">سؤال تدريبي مع تفسير</span><br>${q[0]}</div><div class="quiz-options">${p.map((origin,i)=>`<button class="quiz-option ${feedback?(origin===q[2]?'correct':picked===origin?'wrong':''):''}" data-answer="${origin}" ${feedback?'disabled':''}>${q[1][origin]}</button>`).join('')}</div>${feedback?`<div class="stability" style="margin-top:15px"><strong>${picked===q[2]?'✓ أحسنت!':'◉ تحتاج إلى مراجعة'}</strong><p style="margin:7px 0 0;line-height:1.8">${SCIENCE_QWHY[state.level][state.qIndex]}</p></div><div class="reaction-controls"><button class="primary-btn" id="nextQuizQuestion">${state.qIndex===list.length-1?'اعرض النتيجة':'السؤال التالي'}</button></div>`:''}`}
function bindQuizNew(){document.querySelectorAll('.quiz-option').forEach(b=>b.onclick=()=>{if(state.quizPicked!==undefined)return;const q=quizLevels[state.level][state.qIndex];state.quizPicked=+b.dataset.answer;if(state.quizPicked===q[2]){state.score++;soundSuccess()}else soundError();openPanel('quiz')});document.getElementById('nextQuizQuestion')?.addEventListener('click',()=>{state.quizPicked=undefined;state.qIndex++;openPanel('quiz');if(state.qIndex>=quizLevels[state.level].length&&state.score/state.qIndex>=.6)celebrate()});document.getElementById('retryQuiz')?.addEventListener('click',()=>{state.qIndex=0;state.score=0;state.quizPicked=undefined;state.quizPermutations={};openPanel('quiz')});document.getElementById('nextLevel')?.addEventListener('click',()=>{state.level=2;state.qIndex=0;state.score=0;state.quizPicked=undefined;state.quizPermutations={};openPanel('quiz')})}

/* Real WebXR atom renderer. The embedded canvas is a 3D preview, NOT AR. */
let atomGL=null,atomPreviewRAF=0,atomXRSession=null,atomXRSpace=null,atomXRHitSource=null,atomXRHitPose=null,atomXRAnchor=null,atomXRSurfaceFound=false,atomXRScale=1,atomMouse=null,atomXRHitSources=[],atomXRTargets=[],atomXRTap=null,atomXRDrag=false,atomXRViewer=null,atomXRTransient=null,atomXRProjection=null,atomXRPendingTap=null;
function atomI(){return [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}
function atomMM(a,b){const o=Array(16).fill(0);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)o[j*4+i]+=a[k*4+i]*b[j*4+k];return o}
function atomTr(x,y,z){const o=atomI();o[12]=x;o[13]=y;o[14]=z;return o}
function atomSc(x,y,z){return [x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1]}
function atomRX(t){let c=Math.cos(t),s=Math.sin(t);return [1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1]}
function atomRY(t){let c=Math.cos(t),s=Math.sin(t);return [c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1]}
function atomPerspective(fov,aspect,near,far){const f=1/Math.tan(fov/2),n=1/(near-far);return [f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*n,-1,0,0,(2*far*near)*n,0]}
function atomSphereMesh(){const p=[],n=[],ind=[],lat=12,lon=18;for(let y=0;y<=lat;y++){const t=y*Math.PI/lat;for(let x=0;x<=lon;x++){const u=x*Math.PI*2/lon,xx=Math.sin(t)*Math.cos(u),yy=Math.cos(t),zz=Math.sin(t)*Math.sin(u);p.push(xx,yy,zz);n.push(xx,yy,zz)}}for(let y=0;y<lat;y++)for(let x=0;x<lon;x++){const a=y*(lon+1)+x,b=a+lon+1;ind.push(a,a+1,b,b,a+1,b+1)}return {p,n,ind}}
function atomRingMesh(){const p=[],n=[],ind=[],sections=72;for(let i=0;i<=sections;i++){const t=i*Math.PI*2/sections,cs=Math.cos(t),sn=Math.sin(t);p.push(cs*.99,0,sn*.99,cs*1.01,0,sn*1.01);n.push(0,1,0,0,1,0)}for(let i=0;i<sections;i++){const a=i*2;ind.push(a,a+1,a+2,a+1,a+3,a+2)}return {p,n,ind}}
function atomShader(gl,type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
function atomBuffer(gl,m){const v=gl.createBuffer(),n=gl.createBuffer(),i=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.p),gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,n);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.n),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(m.ind),gl.STATIC_DRAW);return {v,n,i,count:m.ind.length}}
function atomMakeGL(canvas){const gl=canvas.getContext('webgl',{xrCompatible:true,alpha:true,antialias:true,depth:true,preserveDrawingBuffer:false});if(!gl)throw Error('WebGL غير مدعوم');const vs=`attribute vec3 p,n;uniform mat4 proj,view,world;varying vec3 normal;void main(){vec4 pt=world*vec4(p,1.0);normal=normalize(mat3(world)*n);gl_Position=proj*view*pt;}`;const fs=`precision mediump float;varying vec3 normal;uniform vec3 color;void main(){vec3 l=normalize(vec3(.3,.85,.8));float d=max(0.,dot(normalize(normal),l));vec3 c=color*(.42+.58*d)+vec3(.05);gl_FragColor=vec4(min(c,vec3(1.)),1.);}`;const prog=gl.createProgram();gl.attachShader(prog,atomShader(gl,gl.VERTEX_SHADER,vs));gl.attachShader(prog,atomShader(gl,gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));return {canvas,gl,prog,sphere:atomBuffer(gl,atomSphereMesh()),ring:atomBuffer(gl,atomRingMesh()),attr:{p:gl.getAttribLocation(prog,'p'),n:gl.getAttribLocation(prog,'n')},u:{proj:gl.getUniformLocation(prog,'proj'),view:gl.getUniformLocation(prog,'view'),world:gl.getUniformLocation(prog,'world'),color:gl.getUniformLocation(prog,'color')}}}
function atomDrawMesh(sys,mesh,world,color){const gl=sys.gl;gl.uniformMatrix4fv(sys.u.world,false,new Float32Array(world));gl.uniform3fv(sys.u.color,new Float32Array(color));gl.bindBuffer(gl.ARRAY_BUFFER,mesh.v);gl.vertexAttribPointer(sys.attr.p,3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(sys.attr.p);gl.bindBuffer(gl.ARRAY_BUFFER,mesh.n);gl.vertexAttribPointer(sys.attr.n,3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(sys.attr.n);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.i);gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0)}
function atomDrawScene(sys,projection,view,anchor,t,reticle=false){const gl=sys.gl;gl.useProgram(sys.prog);gl.uniformMatrix4fv(sys.u.proj,false,new Float32Array(projection));gl.uniformMatrix4fv(sys.u.view,false,new Float32Array(view));if(reticle){atomDrawMesh(sys,sys.ring,atomMM(anchor,atomSc(.15,.15,.15)),[.95,.75,.31]);return}
 const total=state.protons+state.neutrons;
 // Nucleons: deterministic golden-angle placement in a compact illustrative nucleus.
 for(let i=0;i<total;i++){const y=1-(i+.5)*2/total,rad=Math.sqrt(Math.max(0,1-y*y)),theta=i*2.399963229728653,rr=total===1?0:.20+Math.pow(i/(total-1),.6)*.23;const x=Math.cos(theta)*rad*rr,z=Math.sin(theta)*rad*rr,k=i<state.protons;atomDrawMesh(sys,sys.sphere,atomMM(anchor,atomMM(atomTr(x,y*rr,z),atomSc(.13,.13,.13))),k?[.96,.47,.29]:[.72,.79,.85]);}
 const shells=electronShells(state.electrons);let global=0;
 for(let shell=0;shell<shells.length;shell++){const r=.80+shell*.40;const orient=atomMM(atomRY((shell%2)*.85),atomRX((shell+1)*.42));atomDrawMesh(sys,sys.ring,atomMM(anchor,atomMM(orient,atomSc(r,r,r))),[.36,.72,.72]);for(let j=0;j<shells[shell];j++){const ang=j*2*Math.PI/shells[shell]+t*(.00012/(1+shell*.23)),pt=[Math.cos(ang)*r,0,Math.sin(ang)*r];const x=orient[0]*pt[0]+orient[8]*pt[2],y=orient[1]*pt[0]+orient[9]*pt[2],z=orient[2]*pt[0]+orient[10]*pt[2];atomDrawMesh(sys,sys.sphere,atomMM(anchor,atomMM(atomTr(x,y,z),atomSc(.085,.085,.085))),[.69,.97,1]);global++}}}
function atomDrawPreview(t){if(!atomGL||atomXRSession||!document.getElementById('atomCanvas'))return;const sys=atomGL,gl=sys.gl,canvas=sys.canvas,rect=canvas.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);const w=Math.max(1,Math.round(rect.width*d)),h=Math.max(1,Math.round(rect.height*d));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const world=atomMM(atomRY(state.model.y*Math.PI/180),atomMM(atomRX(state.model.x*Math.PI/180),atomSc(state.model.scale,state.model.scale,state.model.scale)));atomDrawScene(sys,atomPerspective(Math.PI/3,w/h,.01,50),atomTr(0,0,-4.35),world,t);atomPreviewRAF=requestAnimationFrame(atomDrawPreview)}
function destroyAtomViewer(){if(atomPreviewRAF)cancelAnimationFrame(atomPreviewRAF);atomPreviewRAF=0;atomMouse=null;if(atomGL&&!atomXRSession){try{atomGL.gl.getExtension('WEBGL_lose_context')?.loseContext()}catch{}}atomGL=null}
function mountAtomViewer(){destroyAtomViewer();const canvas=document.getElementById('atomCanvas'),card=document.getElementById('modelCard');if(!canvas||!card)return;try{atomGL=atomMakeGL(canvas);card.classList.add('atom-gl-ready');canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();card.classList.remove('atom-gl-ready');atomGL=null;document.getElementById('atomARSupport').textContent='تعذّر تشغيل المجسم WebGL؛ يجري عرض النموذج الأصلي البديل.'});atomPreviewRAF=requestAnimationFrame(atomDrawPreview)}catch(err){card.classList.remove('atom-gl-ready');document.getElementById('atomARSupport').textContent='العرض الأصلي ثلاثي الأبعاد متاح؛ WebGL غير متوفر في هذا المتصفح.'}
 // Drag on card works for WebGL and original CSS fallback, but excludes buttons.
 card.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;atomMouse={id:e.pointerId,x:e.clientX,y:e.clientY};card.setPointerCapture?.(e.pointerId)});
 card.addEventListener('pointermove',e=>{if(!atomMouse||atomMouse.id!==e.pointerId)return;state.model.y+=(e.clientX-atomMouse.x)*.48;state.model.x-=(e.clientY-atomMouse.y)*.48;atomMouse.x=e.clientX;atomMouse.y=e.clientY;syncAtomViewFallback()});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])card.addEventListener(ev,()=>atomMouse=null);
 card.addEventListener('wheel',e=>{if(e.target.closest('button'))return;e.preventDefault();state.model.scale=Math.max(.5,Math.min(2.2,state.model.scale+(e.deltaY<0?.1:-.1)));syncAtomViewFallback()},{passive:false});checkAtomARSupport();}
async function checkAtomARSupport(){const el=document.getElementById('atomARSupport');if(!el)return;if(!window.isSecureContext){el.textContent='لـ AR الحقيقي: انشر الصفحة عبر HTTPS وافتحها على هاتف يدعم WebXR.';return}if(!navigator.xr){el.textContent='WebXR غير متاح هنا؛ المجسم الثلاثي الأبعاد يعمل داخل البطاقة.';return}try{const yes=await navigator.xr.isSessionSupported('immersive-ar');if(document.getElementById('atomARSupport'))document.getElementById('atomARSupport').textContent=yes?'جهازك يعلن دعم AR؛ اضغط الزر للانتقال إلى الكاميرا الحقيقية.':'لا يدعم هذا المتصفح AR الحقيقي؛ العرض الثلاثي الأبعاد متاح.'}catch{if(document.getElementById('atomARSupport'))document.getElementById('atomARSupport').textContent='تعذر فحص AR؛ يتوفر العرض داخل البطاقة.'}}
function atomXRMessage(t){const e=document.getElementById('arAtomHint');if(e)e.textContent=t}
function atomXRUpdate(){syncAtomUI();const label=document.getElementById('arAtomLabel');if(label){const x=atomIdentity();label.textContent=`${x.name} ${x.symbol} · p:${x.z} n:${state.neutrons} e:${state.electrons}`}}
/* اكتشاف أسطح حقيقية في اتجاهات متعددة بلا رسم مؤشرات فوق مشهد الكاميرا. */
async function arExtraPlaneSources(session,viewer){if(typeof XRRay==='undefined')return [];const samples=[[-.28,0,.30,.50],[.28,0,.70,.50],[0,.20,.50,.30],[0,-.20,.50,.70]];const r=await Promise.allSettled(samples.map(async([x,y,u,v])=>({source:await session.requestHitTestSource({space:viewer,offsetRay:new XRRay({x:0,y:0,z:0},{x,y,z:-1})}),u,v})));return r.filter(x=>x.status==='fulfilled').map(x=>x.value)}
function arPlaneTargets(frame,ref,sources){const targets=[];for(const item of sources){try{const hit=frame.getHitTestResults(item.source)[0],pose=hit?.getPose(ref);if(pose)targets.push({pose,matrix:Array.from(pose.transform.matrix),u:item.u,v:item.v})}catch{}}return targets}
function arClosestTarget(targets,tap){if(!targets.length)return null;if(!tap)return targets[0];return targets.reduce((best,t)=>Math.hypot(t.u-tap.u,t.v-tap.v)<Math.hypot(best.u-tap.u,best.v-tap.v)?t:best,targets[0])}
function arReleaseSources(sources){for(const item of sources)try{item.source.cancel()}catch{}}
/* إذا كان المتصفح يدعم لمس WebXR المباشر، تؤخذ نتيجة النقطة الملموسة نفسها. */
function arTransientTouchPose(event,source,reference){if(!source||!event?.frame?.getHitTestResultsForTransientInput)return null;try{const results=event.frame.getHitTestResultsForTransientInput(source);const selected=results.find(r=>r.inputSource===event.inputSource&&r.results?.length)||results.find(r=>r.results?.length);return selected?.results[0]?.getPose(reference)||null}catch{return null}}
/* بديل لمتصفحات لا تدعم transient hit-test: يُسقط شعاعًا عند موضع اللمس. */
async function arScreenTouchSource(session,viewer,tap,projection){if(!session||!viewer||!tap||!projection||typeof XRRay==='undefined')return null;const px=projection[0],py=projection[5];if(!px||!py)return null;const x=((tap.u*2-1)-projection[8])/px,y=((1-tap.v*2)-projection[9])/py;try{return await session.requestHitTestSource({space:viewer,offsetRay:new XRRay({x:0,y:0,z:0},{x,y,z:-1})})}catch{return null}}
function arDiscardPendingTouch(task){if(task?.source)try{task.source.cancel()}catch{}}
function arPendingTouchPose(frame,reference,task){if(!task)return null;try{const hit=frame.getHitTestResults(task.source)[0],pose=hit?.getPose(reference);if(pose)return pose}catch{}task.frames--;return null}
function arTouchRotation(ui,onRotate,onTap,onDrag){let gesture=null;ui.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};onDrag(false);onTap({u:e.clientX/Math.max(1,innerWidth),v:e.clientY/Math.max(1,innerHeight)})});ui.addEventListener('pointermove',e=>{if(!gesture||e.pointerId!==gesture.id)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(Math.hypot(dx,dy)>2){gesture.moved=true;onDrag(true);onRotate(dx,dy)}gesture.x=e.clientX;gesture.y=e.clientY});for(const name of ['pointerup','pointercancel','lostpointercapture'])ui.addEventListener(name,e=>{if(gesture&&e.pointerId===gesture.id)gesture=null});ui.addEventListener('beforexrselect',e=>{if(e.target.closest('button'))e.preventDefault()})}
async function startAtomAR(silentFallback=false){if(atomXRSession)return true;if(!atomGL||!window.isSecureContext||!navigator.xr)return false;let session=null;try{
 session=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['local','hit-test','dom-overlay'],domOverlay:{root:document.getElementById('atomXRUI')}});
 atomXRSession=session;
 if(atomGL.gl.makeXRCompatible)await atomGL.gl.makeXRCompatible();session.updateRenderState({baseLayer:new XRWebGLLayer(session,atomGL.gl)});
 atomXRSpace=await session.requestReferenceSpace('local');const viewer=await session.requestReferenceSpace('viewer');atomXRViewer=viewer;atomXRHitSource=await session.requestHitTestSource({space:viewer});atomXRHitSources=[{source:atomXRHitSource,u:.5,v:.5}];atomXRTargets=[];atomXRTap=null;atomXRDrag=false;atomXRHitPose=null;atomXRAnchor=null;atomXRScale=1;atomXRSurfaceFound=false;atomXRProjection=null;atomXRTransient=null;atomXRPendingTap=null;
 void arExtraPlaneSources(session,viewer).then(extra=>{if(atomXRSession===session)atomXRHitSources.push(...extra);else arReleaseSources(extra)});
 if(session.requestHitTestSourceForTransientInput)void session.requestHitTestSourceForTransientInput({profile:'generic-touchscreen'}).then(source=>{if(atomXRSession===session)atomXRTransient=source;else source.cancel()}).catch(()=>{});
 session.addEventListener('end',atomOnXREnd);
 session.addEventListener('select',event=>{if(atomXRDrag)return;const exact=arTransientTouchPose(event,atomXRTransient,atomXRSpace);if(exact){arDiscardPendingTouch(atomXRPendingTap);atomXRPendingTap=null;atomXRAnchor=Array.from(exact.transform.matrix);atomXRMessage('تم وضع الذرة في موضع اللمس. اسحب لتدويرها.');return}const tap=atomXRTap,nearest=arClosestTarget(atomXRTargets,tap);if(!tap||!atomXRProjection){if(nearest)atomXRAnchor=nearest.matrix;return}void arScreenTouchSource(session,atomXRViewer,tap,atomXRProjection).then(source=>{if(atomXRSession!==session){arDiscardPendingTouch({source});return}arDiscardPendingTouch(atomXRPendingTap);atomXRPendingTap=source?{source,frames:45}:null;if(!source&&nearest)atomXRAnchor=nearest.matrix})});
 const arUI=document.getElementById('atomXRUI');arUI.classList.add('active');arUI.setAttribute('aria-hidden','false');atomXRUpdate();atomXRMessage('جارٍ اكتشاف سطح مستوٍ لوضع الذرة تلقائيًا…');
 if(atomPreviewRAF)cancelAnimationFrame(atomPreviewRAF);atomPreviewRAF=0;session.requestAnimationFrame(atomOnXRFrame);return true;
 }catch(err){if(!silentFallback)showToast('تعذّر بدء الواقع المعزز',String(err?.message||err).slice(0,170),5000);if(session){try{await session.end()}catch{}}else atomOnXREnd();return false}}
function atomOnXRFrame(time,frame){const session=frame.session;if(!atomXRSession||session!==atomXRSession||!atomGL)return;session.requestAnimationFrame(atomOnXRFrame);const gl=atomGL.gl,layer=session.renderState.baseLayer,pose=frame.getViewerPose(atomXRSpace);if(!pose)return;gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 atomXRTargets=arPlaneTargets(frame,atomXRSpace,atomXRHitSources);atomXRHitPose=atomXRTargets[0]?.pose||null;atomXRProjection=pose.views[0]?.projectionMatrix||null;
 if(!atomXRAnchor&&atomXRTargets.length){atomXRAnchor=atomXRTargets[0].matrix;atomXRSurfaceFound=true;atomXRMessage('تم وضع الذرة تلقائيًا. المس أي سطح مستوٍ لنقلها، أو اسحب لتدويرها.')}
 if(atomXRPendingTap){const found=arPendingTouchPose(frame,atomXRSpace,atomXRPendingTap);if(found){atomXRAnchor=Array.from(found.transform.matrix);atomXRMessage('تم نقل الذرة إلى موضع اللمس.');arDiscardPendingTouch(atomXRPendingTap);atomXRPendingTap=null}else if(atomXRPendingTap.frames<=0){arDiscardPendingTouch(atomXRPendingTap);atomXRPendingTap=null;atomXRMessage('لم يُكتشف سطح مستوٍ في موضع اللمس؛ جرّب مكانًا آخر.')}}
 for(const v of pose.views){const vp=layer.getViewport(v);gl.viewport(vp.x,vp.y,vp.width,vp.height);const p=v.projectionMatrix,view=v.transform.inverse.matrix;if(atomXRAnchor){const angle=atomMM(atomRY(state.model.y*Math.PI/180),atomRX(state.model.x*Math.PI/180));const anchor=atomMM(atomXRAnchor,atomMM(atomTr(0,.17*atomXRScale,0),atomMM(angle,atomSc(.17*atomXRScale,.17*atomXRScale,.17*atomXRScale))));atomDrawScene(atomGL,p,view,anchor,time)}}}
function atomOnXREnd(){arReleaseSources(atomXRHitSources);arDiscardPendingTouch(atomXRPendingTap);try{atomXRTransient?.cancel()}catch{}atomXRHitSources=[];atomXRTargets=[];atomXRSession=null;atomXRSpace=null;atomXRViewer=null;atomXRTransient=null;atomXRProjection=null;atomXRPendingTap=null;atomXRHitSource=null;atomXRHitPose=null;atomXRAnchor=null;const el=document.getElementById('atomXRUI');if(el){el.classList.remove('active');el.setAttribute('aria-hidden','true')}atomXRMessage('حرّك الهاتف للبحث عن سطح، ثم اضغط لوضع الذرة.');if(atomGL&&document.getElementById('atomCanvas')&&!atomPreviewRAF)atomPreviewRAF=requestAnimationFrame(atomDrawPreview)}
function initAtomXRControls(){const ui=document.getElementById('atomXRUI');if(!ui)return;arTouchRotation(ui,(dx,dy)=>{state.model.y+=dx*.43;state.model.x=Math.max(-80,Math.min(80,state.model.x-dy*.43))},tap=>atomXRTap=tap,drag=>atomXRDrag=drag);ui.addEventListener('beforexrselect',e=>{if(atomXRDrag)e.preventDefault()});ui.addEventListener('click',e=>{const btn=e.target.closest('button');if(!btn)return;if(btn.id==='atomXREnd'){atomXRSession?.end();return}if(btn.dataset.xrCount){const k=btn.dataset.xrCount,step=Number(btn.dataset.xrStep);state[k]=Math.max(k==='protons'?1:0,Math.min(k==='protons'?20:k==='electrons'?20:30,state[k]+step));atomXRUpdate();return}if(btn.id==='atomXRZoomIn'){atomXRScale=Math.min(2.5,atomXRScale+.2)}if(btn.id==='atomXRZoomOut'){atomXRScale=Math.max(.55,atomXRScale-.2)}})}
initAtomXRControls();


/* نموذج الجزيئات الثلاثية الأبعاد */
const CHEM_MODELS={
  H2:{name:'الهيدروجين H₂',formula:'H₂',atoms:[['H',-.78,0,0],['H',.78,0,0]],bonds:[[0,1,1]],lewis:'H—H',explain:'ذرتا هيدروجين تشتركان في زوج واحد من الإلكترونات؛ كل هيدروجين يحقق قاعدة الثنائية.'},
  O2:{name:'الأكسجين O₂',formula:'O₂',atoms:[['O',-.8,0,0],['O',.8,0,0]],bonds:[[0,1,2]],lewis:'O=O',explain:'تشارك ذرتا الأكسجين زوجين من الإلكترونات، فتتكون رابطة تساهمية ثنائية. يوجد زوجان منفردان على كل ذرة أكسجين.'},
  N2:{name:'النيتروجين N₂',formula:'N₂',atoms:[['N',-.82,0,0],['N',.82,0,0]],bonds:[[0,1,3]],lewis:'N≡N',explain:'تشارك ذرتا النيتروجين ثلاثة أزواج من الإلكترونات، وتبقى على كل ذرة منها مجموعة إلكترونية منفردة.'},
  H2O:{name:'الماء H₂O',formula:'H₂O',atoms:[['O',0,.1,0],['H',-.87,-.58,0],['H',.87,-.58,0]],bonds:[[0,1,1],[0,2,1]],lewis:'H—O—H',explain:'يرتبط الأكسجين بذرتَي هيدروجين برابطتين أحاديتين، وله زوجان منفردان. الشكل الجزيئي منحني وليس خطيًا.'},
  CH4:{name:'الميثان CH₄',formula:'CH₄',atoms:[['C',0,0,0],['H',1,1,1],['H',-1,-1,1],['H',-1,1,-1],['H',1,-1,-1]],bonds:[[0,1,1],[0,2,1],[0,3,1],[0,4,1]],lewis:'أربع روابط C—H',explain:'تشارك ذرة الكربون أربعة أزواج من الإلكترونات مع أربع ذرات هيدروجين في ترتيب رباعي السطوح.'},
  CO2:{name:'ثاني أكسيد الكربون CO₂',formula:'CO₂',atoms:[['O',-1.55,0,0],['C',0,0,0],['O',1.55,0,0]],bonds:[[0,1,2],[1,2,2]],lewis:'O=C=O',explain:'ترتبط ذرة الكربون بكل ذرة أكسجين برابطة ثنائية، والجزيء خطي. لكل ذرة أكسجين زوجان منفردان.'},
  NaCl:{name:'شبكة أيونية NaCl',formula:'NaCl',atoms:Array.from({length:32},(_,i)=>{const x=i%4,y=Math.floor(i/4)%4,z=Math.floor(i/16);return [(x+y+z)%2?'Na':'Cl',(x-1.5)*.78,(y-1.5)*.78,(z-.5)*.78]}),bonds:[],lewis:'Na⁺ ⋯ Cl⁻',explain:'هذه عينة تعليمية صغيرة من شبكة NaCl البلورية، تتناوب فيها أيونات Na⁺ وCl⁻ في ترتيب متكرر؛ لا تتكون المادة الصلبة من جزيئات NaCl منفصلة. الأحجام والمسافات غير مقياسية.'}
};
const CHEM_COLORS={H:[.92,.94,.98],C:[.24,.31,.39],N:[.23,.58,.91],O:[.95,.35,.32],Na:[.78,.57,.25],Cl:[.34,.78,.47]};
function chemI(){return [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]}
function chemMm(a,b){const o=Array(16).fill(0);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)o[j*4+i]+=a[k*4+i]*b[j*4+k];return o}
function chemTr(x,y,z){const o=chemI();o[12]=x;o[13]=y;o[14]=z;return o}
function chemSc(x,y,z){return [x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1]}
function chemRx(t){const c=Math.cos(t),s=Math.sin(t);return [1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]}
function chemRy(t){const c=Math.cos(t),s=Math.sin(t);return [c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]}
function chemPerspective(fov,aspect,near,far){const f=1/Math.tan(fov/2),n=1/(near-far);return [f/aspect,0,0,0, 0,f,0,0, 0,0,(far+near)*n,-1, 0,0,(2*far*near)*n,0]}
function chemNorm(a){const n=Math.hypot(...a)||1;return a.map(v=>v/n)}
function chemCross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function chemCylinderBetween(a,b,r){const delta=b.map((v,i)=>v-a[i]),len=Math.hypot(...delta),axis=chemNorm(delta),ref=Math.abs(axis[1])<.94?[0,1,0]:[1,0,0],x=chemNorm(chemCross(ref,axis)),z=chemNorm(chemCross(axis,x)),mid=a.map((v,i)=>(v+b[i])/2);return [x[0]*r,x[1]*r,x[2]*r,0, axis[0]*len,axis[1]*len,axis[2]*len,0, z[0]*r,z[1]*r,z[2]*r,0, mid[0],mid[1],mid[2],1]}
function chemMeshSphere(){let p=[],n=[],idx=[];const lat=16,lon=24;for(let y=0;y<=lat;y++){const t=y*Math.PI/lat;for(let x=0;x<=lon;x++){const f=x*2*Math.PI/lon,xx=Math.sin(t)*Math.cos(f),yy=Math.cos(t),zz=Math.sin(t)*Math.sin(f);p.push(xx,yy,zz);n.push(xx,yy,zz)}}for(let y=0;y<lat;y++)for(let x=0;x<lon;x++){const a=y*(lon+1)+x,b=a+lon+1;idx.push(a,a+1,b,b,a+1,b+1)}return {p,n,idx}}
function chemMeshCylinder(){let p=[],n=[],idx=[];const nSeg=20;for(let y=0;y<=1;y++)for(let i=0;i<=nSeg;i++){let theta=2*Math.PI*i/nSeg,x=Math.cos(theta),z=Math.sin(theta);p.push(x,y-.5,z);n.push(x,0,z)}for(let i=0;i<nSeg;i++){const a=i,b=a+nSeg+1;idx.push(a,b,a+1,b,b+1,a+1)}return {p,n,idx}}
function chemMeshRing(){const p=[],n=[],idx=[],segments=48;for(let i=0;i<=segments;i++){const t=i*Math.PI*2/segments,x=Math.cos(t),z=Math.sin(t);p.push(x*.22,0,z*.22,x*.17,0,z*.17);n.push(0,1,0,0,1,0)}for(let i=0;i<segments;i++){let a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}return {p,n,idx}}
function chemCompileShader(gl,type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
function chemMakeGPU(gl,m){const v=gl.createBuffer(),n=gl.createBuffer(),i=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.p),gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,n);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.n),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(m.idx),gl.STATIC_DRAW);return {v,n,i,count:m.idx.length}}
function chemCreateGL(canvas){const gl=canvas.getContext('webgl',{xrCompatible:true,alpha:true,antialias:true,depth:true,preserveDrawingBuffer:false});if(!gl)throw Error('المتصفح لا يدعم WebGL');const vert=`attribute vec3 aPosition;attribute vec3 aNormal;uniform mat4 uProjection,uView,uModel;varying vec3 vNormal;varying vec3 vLocal;void main(){vec4 p=uModel*vec4(aPosition,1.0);vNormal=normalize(mat3(uModel)*aNormal);vLocal=aPosition;gl_Position=uProjection*uView*p;}`;const frag=`precision mediump float;varying vec3 vNormal;varying vec3 vLocal;uniform vec3 uColor;void main(){vec3 light=normalize(vec3(0.4,0.85,0.66));float l=max(dot(normalize(vNormal),light),0.0);float bright=0.45+0.55*l;float shine=pow(max(dot(normalize(vNormal),normalize(vec3(-0.4,0.8,1.0))),0.0),11.0)*0.16;gl_FragColor=vec4(min(uColor*bright+shine,vec3(1.0)),1.0);}`;const prog=gl.createProgram();gl.attachShader(prog,chemCompileShader(gl,gl.VERTEX_SHADER,vert));gl.attachShader(prog,chemCompileShader(gl,gl.FRAGMENT_SHADER,frag));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));const u={proj:gl.getUniformLocation(prog,'uProjection'),view:gl.getUniformLocation(prog,'uView'),model:gl.getUniformLocation(prog,'uModel'),color:gl.getUniformLocation(prog,'uColor')};return {gl,canvas,prog,u,attr:{pos:gl.getAttribLocation(prog,'aPosition'),chemNorm:gl.getAttribLocation(prog,'aNormal')},sphere:chemMakeGPU(gl,chemMeshSphere()),cyl:chemMakeGPU(gl,chemMeshCylinder()),ring:chemMakeGPU(gl,chemMeshRing())}}
function chemDrawObj(sys,mesh,model,color){const {gl,u,attr}=sys;gl.uniformMatrix4fv(u.model,false,new Float32Array(model));gl.uniform3fv(u.color,new Float32Array(color));gl.bindBuffer(gl.ARRAY_BUFFER,mesh.v);gl.vertexAttribPointer(attr.pos,3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(attr.pos);gl.bindBuffer(gl.ARRAY_BUFFER,mesh.n);gl.vertexAttribPointer(attr.chemNorm,3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(attr.chemNorm);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.i);gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0)}
function chemDrawMolecule(sys,proj,view,anchor,modelName,reticle=false){const {gl}=sys;gl.useProgram(sys.prog);gl.uniformMatrix4fv(sys.u.proj,false,new Float32Array(proj));gl.uniformMatrix4fv(sys.u.view,false,new Float32Array(view));if(reticle){chemDrawObj(sys,sys.ring,anchor,[.95,.73,.31]);return}const m=CHEM_MODELS[modelName]||CHEM_MODELS.H2O;const atomPos=m.atoms.map(a=>a.slice(1));m.bonds.forEach(([i,j,count])=>{if(count<1)return;const a=atomPos[i],b=atomPos[j],axis=chemNorm(b.map((v,k)=>v-a[k]));let per=chemNorm(chemCross(axis,Math.abs(axis[2])<.9?[0,0,1]:[0,1,0]));for(let k=0;k<count;k++){const off=(k-(count-1)/2)*.20,v=per.map(x=>x*off),aa=a.map((x,t)=>x+v[t]),bb=b.map((x,t)=>x+v[t]);chemDrawObj(sys,sys.cyl,chemMm(anchor,chemCylinderBetween(aa,bb,.055)),[.8,.83,.86]);}});m.atoms.forEach(([el,x,y,z])=>{let rad=el==='H'?.27:el==='C'?.43:el==='O'?.43:el==='N'?.44:el==='Na'?.27:modelName==='NaCl'?.39:.55;chemDrawObj(sys,sys.sphere,chemMm(anchor,chemMm(chemTr(x,y,z),chemSc(rad,rad,rad))),CHEM_COLORS[el]||[.7,.8,.7]);});}
/* ترقية الأنشطة داخل واجهة الموقع الأصلية. يعمل العرض المصغر دون مكتبات خارجية. */
const NUCLIDE_PLOT={
 '1-0':'stable','1-1':'stable','1-2':'beta',
 '2-1':'stable','2-2':'stable',
 '3-3':'stable','3-4':'stable','3-5':'beta',
 '4-3':'positron','4-4':'alpha','4-5':'stable','4-6':'beta',
 '5-5':'stable','5-6':'stable','5-7':'beta',
 '6-5':'positron','6-6':'stable','6-7':'stable','6-8':'beta',
 '7-6':'positron','7-7':'stable','7-8':'stable','7-9':'beta',
 '8-7':'positron','8-8':'stable','8-9':'stable','8-10':'stable','8-11':'beta',
 '9-9':'positron','9-10':'stable','9-11':'beta',
 '10-9':'positron','10-10':'stable','10-11':'stable','10-12':'stable','10-13':'beta'
};
const NUCLEUS_DEFAULT_NEUTRONS={1:0,2:2,3:4,4:5,5:6,6:6,7:7,8:8,9:10,10:10,11:12,12:12,13:14,14:14,15:16,16:16,17:18,18:22,19:20,20:20};
const NUCLEUS_LABELS={stable:'مستقر',beta:'بيتا السالب β−',positron:'بيتا الموجب/التقاط إلكترون',alpha:'ألفا α'};
const EXTRA_PERIODIC_NAMES=[
 'سكانديوم','تيتانيوم','فاناديوم','كروم','منغنيز','حديد','كوبالت','نيكل','نحاس','زنك',
 'غاليوم','جرمانيوم','زرنيخ','سيلينيوم','بروم','كريبتون','روبيديوم','سترونشيوم','إيتريوم','زركونيوم',
 'نيوبيوم','موليبدينوم','تكنيتيوم','روثينيوم','روديوم','بالاديوم','فضة','كادميوم','إنديوم','قصدير',
 'أنتيمون','تيلوريوم','يود','زينون','سيزيوم','باريوم','لانثانوم','سيريوم','براسيوديميوم','نيوديميوم',
 'بروميثيوم','ساماريوم','يوروبيوم','غادولينيوم','تيربيوم','ديسبروسيوم','هولميوم','إربيوم','ثوليوم','إيتربيوم',
 'لوتيتيوم','هافنيوم','تانتالوم','تنغستن','رينيوم','أوزميوم','إيريديوم','بلاتين','ذهب','زئبق',
 'ثاليوم','رصاص','بزموت','بولونيوم','أستاتين','رادون','فرانسيوم','راديوم','أكتينيوم','ثوريوم',
 'بروتاكتينيوم','يورانيوم','نبتونيوم','بلوتونيوم','أمريسيوم','كوريوم','بركليوم','كاليفورنيوم','أينشتاينيوم','فيرميوم',
 'مندليفيوم','نوبليوم','لورنسيوم','رذرفورديوم','دوبنيوم','سيبورغيوم','بوريوم','هاسيوم','مايتنريوم','دارمشتاتيوم',
 'رونتغينيوم','كوبرنيسيوم','نيهونيوم','فليروفيوم','موسكوفيوم','ليفرموريوم','تينيسين','أوغانيسون'
];
function elementNameOrSymbol(z){return z>=1&&z<=20?elements[z-1][0]:(EXTRA_PERIODIC_NAMES[z-21]||periodicSymbols[z-1])}
const REFERENCE_ISOTOPE_A=[1,4,7,9,11,12,14,16,19,20,23,24,27,28,31,32,35,40,39,40,45,48,51,52,55,56,59,58,63,64,69,74,75,80,79,84,85,88,89,90,93,98,97,102,103,106,107,114,115,120,121,130,127,132,133,138,139,140,141,142,145,152,153,158,159,164,165,166,169,174,175,180,181,184,187,192,193,195,197,202,205,208,209,209,210,222,223,226,227,232,231,238,236,238,241,243,247,249,252,257,258,259,262,267,268,271,270,269,278,281,281,285,284,289,288,293,292,294];
/* بيانات الجدول مستقلة عن مجسم الذرة؛ اختيار عنصر ثقيل لا يحمّل محاكاة ثلاثية الأبعاد ضخمة. */
const periodicSelection={z:state.protons,n:state.neutrons,e:state.electrons};
function periodicInfo(){const z=periodicSelection.z,a=z+periodicSelection.n,q=z-periodicSelection.e;return {z,a,name:elementNameOrSymbol(z),symbol:periodicSymbols[z-1],n:periodicSelection.n,e:periodicSelection.e,charge:q===0?'0':q>0?`+${q}`:String(q)}}
function periodicFacts(){const p=periodicInfo();return `<div class="fact-strip" id="periodicFactsLive"><div class="fact"><b>${p.z}</b><small>العدد الذري Z</small></div><div class="fact"><b>${p.a}</b><small>العدد الكتلي A</small></div><div class="fact"><b>${p.symbol}</b><small>${p.name}</small></div><div class="fact"><b>${p.charge}</b><small>شحنة الأيون</small></div></div>`}
function periodicControls(){const p=periodicInfo();return `<div class="atom-controls"><div class="control-unit"><div class="control-buttons"><button class="mini-btn gold" data-periodic-count="z" data-periodic-step="1">+</button><b>${p.z}</b><button class="mini-btn" data-periodic-count="z" data-periodic-step="-1">−</button></div><span class="control-name"><i class="fa-solid fa-circle-plus proton-icon"></i> بروتون</span></div><div class="control-unit"><div class="control-buttons"><button class="mini-btn gold" data-periodic-count="n" data-periodic-step="1">+</button><b>${p.n}</b><button class="mini-btn" data-periodic-count="n" data-periodic-step="-1">−</button></div><span class="control-name"><i class="fa-solid fa-circle neutron-icon"></i> نيوترون</span></div><div class="control-unit"><div class="control-buttons"><button class="mini-btn gold" data-periodic-count="e" data-periodic-step="1">+</button><b>${p.e}</b><button class="mini-btn" data-periodic-count="e" data-periodic-step="-1">−</button></div><span class="control-name"><i class="fa-solid fa-bolt electron-icon"></i> إلكترون</span></div></div>`}
function bindPeriodicControls(){document.querySelectorAll('[data-periodic-count]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.periodicCount,step=Number(b.dataset.periodicStep),limits={z:118,n:200,e:128};periodicSelection[k]=Math.max(k==='z'?1:0,Math.min(limits[k],periodicSelection[k]+step));soundParticle(k==='z'?'protons':k==='n'?'neutrons':'electrons',step>0?'plus':'minus');openPanel('periodic')}))}
/* A عدد كتلي لنظير مرجعي شائع/مختار، لا يمثل الكتلة الذرية المتوسطة. */
/* الجدول الدوري يطابق تخطيط المجموعات 1–18 والفترات 1–7، مع إظهار الصفوف الرئيسية. */
function periodic(){
 const spots=[];const put=(z,row,col)=>spots.push({z,row,col});put(1,1,1);put(2,1,18);
 for(let z=3;z<=10;z++){let row=2,col=z<=4?z-2:z+8;put(z,row,col)}
 for(let z=11;z<=18;z++){let row=3,col=z<=12?z-10:z;put(z,row,col)}
 for(let z=19;z<=36;z++)put(z,4,z-18);
 for(let z=37;z<=54;z++)put(z,5,z-36);
 put(55,6,1);put(56,6,2);put(57,6,3);
 for(let z=72;z<=86;z++)put(z,6,z-68);
 put(87,7,1);put(88,7,2);put(89,7,3);
 for(let z=104;z<=118;z++)put(z,7,z-100);
 const cells=spots.map(({z,row,col})=>`<button class="element-cell ${z===periodicSelection.z?'active':''}" data-periodic-z="${z}" style="grid-column:${col};grid-row:${row}" title="${elementNameOrSymbol(z)} · Z=${z} · A=${REFERENCE_ISOTOPE_A[z-1]} (نظير مرجعي)" aria-label="${elementNameOrSymbol(z)}، عدد ذري ${z}، عدد كتلي ${REFERENCE_ISOTOPE_A[z-1]} لنظير مرجعي" aria-pressed="${z===periodicSelection.z}"><small class="tile-z">${z}</small><b>${periodicSymbols[z-1]}</b><small class="tile-a">${REFERENCE_ISOTOPE_A[z-1]}</small></button>`).join('');
 return cells;
}
function chartSVGline(value,max=20,label=''){
 const end=635,start=35,w=end-start,pos=start+Math.max(0,Math.min(1,value/max))*w;
 return `<svg class="inline-chart" viewBox="0 0 670 102" role="img" aria-label="${label}: ${value}"><line x1="${start}" y1="46" x2="${end}" y2="46" stroke="#0b1d33" stroke-width="3"/><path d="M ${end} 46 l -12 -7 v 14z" fill="#0b1d33"/>${Array.from({length:max+1},(_,n)=>{let x=start+n*w/max;return `<line x1="${x}" y1="40" x2="${x}" y2="53" stroke="#87919a" stroke-width="1.4"/>${n%Math.max(1,Math.ceil(max/10))===0?`<text x="${x}" y="72" fill="#687687" text-anchor="middle" font-size="10">${n}</text>`:''}`}).join('')}<circle cx="${pos}" cy="46" r="10" fill="#bd9540" stroke="#065952" stroke-width="3"/><text x="${pos}" y="22" text-anchor="middle" font-weight="bold" fill="#065952" font-size="14">${value}</text></svg>`;
}
function nuclideChart(){
 let cells='';for(let z=10;z>=1;z--){for(let n=0;n<=15;n++){
 const key=`${z}-${n}`,kind=NUCLIDE_PLOT[key],active=z===state.protons&&n===state.neutrons;
 cells+=`<button class="nuclide-cell ${kind||'empty'} ${active?'active':''}" ${kind?'':`disabled aria-disabled="true"`} data-nuclide-p="${z}" data-nuclide-n="${n}" aria-label="${periodicSymbols[z-1]}-${z+n}: ${kind?NUCLEUS_LABELS[kind]:'بيانات غير معروضة'}" title="${periodicSymbols[z-1]}-${z+n}: ${NUCLEUS_LABELS[kind]||'غير مدرج'}">${active?periodicSymbols[z-1]:''}</button>`;
 }}
 const current=NUCLIDE_PLOT[`${state.protons}-${state.neutrons}`];
 return `<div class="nuclide-chart-wrap"><div class="nuclide-chart-title"><strong>مخطط النويات</strong><small>أمثلة محددة ذات بيانات معروفة</small></div><div class="nuclide-chart-body"><div class="nuclide-y-title">رقم البروتون</div><div class="nuclide-y-numbers">${Array.from({length:10},(_,i)=>`<span class="${10-i===state.protons?'axis-active-proton':''}">${10-i}</span>`).join('')}</div><div class="nuclide-chart-main"><div class="nuclide-x-numbers">${Array.from({length:16},(_,i)=>`<span class="${i===state.neutrons?'axis-active-neutron':''}">${i}</span>`).join('')}</div><div class="nuclide-grid">${cells}</div><div class="nuclide-x-title">رقم النيوترون →</div></div></div><div class="nuclide-legend"><span><i class="stable"></i>مستقر</span><span><i class="beta"></i>بيتا −</span><span><i class="positron"></i>بيتا + / التقاط إلكترون</span><span><i class="alpha"></i>ألفا</span></div><p class="activity-quiet" id="chartInfo">${current?`النظير المختار: ${atomIdentity().symbol}-${state.protons+state.neutrons} · ${NUCLEUS_LABELS[current]}`:'النظير الحالي خارج الأمثلة المعروضة؛ لا يُستنتج الاستقرار من موقعه وحده.'}</p></div>`;
}
function isotopeTrackMarkup(z=state.protons,n=state.neutrons){const total=z+n,ratio=Math.min(1,z/20),x=30+Math.min(20,z)/20*570,xx=30+Math.min(30,n)/30*570;return `<div class="nuclear-track"><h4>مقارنة أعداد الجسيمات في النواة</h4><div class="nuclide-stats"><div><b>${z}</b><small>بروتونات Z</small></div><div><b>${n}</b><small>نيوترونات N</small></div><div><b>${total}</b><small>العدد الكتلي A</small></div></div><div><strong>البروتونات</strong>${chartSVGline(z,20,'البروتونات')}<strong>النيوترونات</strong>${chartSVGline(n,30,'النيوترونات')}</div></div>`}
function halfCurveMarkup(n){const plotX=56,plotY=22,width=568,height=175,pointX=plotX+n*width/8,pointY=plotY+height*(1-Math.pow(.5,n));let path='';for(let i=0;i<=80;i++){const step=i/10;const x=plotX+step*width/8,y=plotY+height*(1-Math.pow(.5,step));path+=(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)+' '}
 return `<div class="nuclear-track"><h4>منحنى النسبة المتبقية من العينة</h4><svg viewBox="0 0 690 256" role="img" aria-label="منحنى العمر النصفي، عند الفترة ${n} يتبقى ${(100*Math.pow(.5,n)).toFixed(2)} بالمئة"><line x1="${plotX}" y1="${plotY}" x2="${plotX}" y2="${plotY+height}" stroke="#0b1d33" stroke-width="2"/><line x1="${plotX}" y1="${plotY+height}" x2="${plotX+width+10}" y2="${plotY+height}" stroke="#0b1d33" stroke-width="2"/>${[0,25,50,75,100].map(p=>`<line x1="${plotX}" y1="${plotY+height-p/100*height}" x2="${plotX+width}" y2="${plotY+height-p/100*height}" stroke="#cfd6dc" stroke-dasharray="3,5"/><text x="${plotX-9}" y="${plotY+height-p/100*height+4}" text-anchor="end">${p}%</text>`).join('')}${Array.from({length:9},(_,i)=>`<text x="${plotX+i*width/8}" y="${plotY+height+19}" text-anchor="middle">${i}</text>`).join('')}<path d="${path}" fill="none" stroke="#065952" stroke-width="5" stroke-linecap="round"/><line x1="${pointX}" y1="${pointY}" x2="${pointX}" y2="${plotY+height}" stroke="#bd9540" stroke-width="3" stroke-dasharray="4,4"/><circle cx="${pointX}" cy="${pointY}" r="10" fill="#bd9540" stroke="#fff" stroke-width="3"/><text x="${Math.max(60,Math.min(605,pointX))}" y="${Math.max(15,pointY-15)}" font-size="14" text-anchor="middle" font-weight="bold">${(100*Math.pow(.5,n)).toFixed(n<3?1:2)}%</text><text x="${plotX+width/2}" y="${plotY+height+42}" text-anchor="middle">عدد فترات العمر النصفي</text></svg><input id="halfRange" type="range" min="0" max="8" step="1" value="${n}" aria-label="عدد فترات العمر النصفي"/><div class="range-numbers"><span>0</span><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span></div></div>`}
const NUCLEAR_DECAYS={alpha:{z1:92,n1:146,z2:90,n2:144,a1:238,a2:234,start:'²³⁸U',end:'²³⁴Th',particle:'⁴He',explain:'تنقص البروتونات بمقدار 2 والنيوترونات بمقدار 2؛ ينقص العدد الكتلي 4.'},beta:{z1:6,n1:8,z2:7,n2:7,a1:14,a2:14,start:'¹⁴C',end:'¹⁴N',particle:'e⁻ + ν̄ₑ',explain:'يتحوّل نيوترون إلى بروتون؛ يبقى العدد الكتلي ثابتًا ويزداد العدد الذري واحدًا.'},gamma:{z1:43,n1:56,z2:43,n2:56,a1:99,a2:99,start:'⁹⁹ᵐTc',end:'⁹⁹Tc',particle:'γ',explain:'تصدر النواة فوتون غاما وتنخفض طاقتها دون تغير أعداد البروتونات أو النيوترونات.'}};
function decayFlowMarkup(kind){const d=NUCLEAR_DECAYS[kind];return `<div class="nuclear-track"><h4>قبل التحلل وبعده</h4><div class="reaction-row"><div><small>قبل</small><div class="formula">${d.start}</div><small>Z=${d.z1} | N=${d.n1}</small></div><div class="plus">→</div><div><small>بعد</small><div class="formula">${d.end}</div><small>Z=${d.z2} | N=${d.n2}</small></div></div><div class="nuclide-stats"><div><b>${d.z2-d.z1>0?'+':''}${d.z2-d.z1}</b><small>Δ البروتون</small></div><div><b>${d.n2-d.n1>0?'+':''}${d.n2-d.n1}</b><small>Δ النيوترون</small></div><div><b>${d.a2-d.a1>0?'+':''}${d.a2-d.a1}</b><small>Δ العدد الكتلي</small></div></div><p class="activity-quiet">${d.explain} الجسيم المنبعث: ${d.particle}.</p></div>`}
function renderAtomActivityNew(){const x=atomIdentity(),h=t=>activityHeading(t,'');
 if(state.atomActivity===1)return `${h('بناء الذرة واستوديو الواقع المعزز')}<div class="subcard activity-main atom-single-card">${atomSceneNew()}${atomFactsNew()}</div>`;
 if(state.atomActivity===2)return `${h('الجدول الدوري التفاعلي')}<div class="subcard activity-main atom-single-card"><div class="periodic-wrap periodic-expanded"><div class="periodic">${periodic()}</div></div><div class="periodic-foot"><span><strong>${periodicInfo().name}</strong> · اختر عنصرًا من خانات الجدول</span><span>العدد الذري Z = ${periodicInfo().z} | A = ${periodicInfo().a} | الشحنة ${periodicInfo().charge}</span></div>${periodicFacts()}</div>`;
 state.atomActivity=1;
 return `${h('بناء الذرة واستوديو الواقع المعزز')}<div class="subcard activity-main atom-single-card">${atomSceneNew()}${atomFactsNew()}</div>`;
}
/* إنشاء نموذج كيميائي من كرات وروابط ثلاثية الأبعاد، مع تجميع ذرات التفاعل دون خرق قانون حفظ الذرات. */
function chemShiftedCopies(parts){const atoms=[],bonds=[];for(const [name,dx,dy,dz] of parts){const m=CHEM_MODELS[name];if(!m)continue;const base=atoms.length;for(const a of m.atoms)atoms.push([a[0],a[1]+dx,a[2]+dy,a[3]+dz]);for(const [a,b,c] of m.bonds)bonds.push([a+base,b+base,c])}return {atoms,bonds}}
CHEM_MODELS.Na={name:'ذرة صوديوم Na',atoms:[['Na',0,0,0]],bonds:[]};
CHEM_MODELS.Cl2={name:'كلور Cl₂',atoms:[['Cl',-.65,0,0],['Cl',.65,0,0]],bonds:[[0,1,1]]};
CHEM_MODELS.waterBefore={name:'قبل تكوين الماء',...chemShiftedCopies([['H2',-2,1,0],['H2',-2,-1,0],['O2',1.7,0,0]])};
CHEM_MODELS.waterAfter={name:'بعد تكوين الماء',...chemShiftedCopies([['H2O',-1.65,0,0],['H2O',1.65,0,0]])};
CHEM_MODELS.saltBefore={name:'قبل التفاعل',...chemShiftedCopies([['Na',-2.2,.65,0],['Na',-2.2,-.65,0],['Cl2',1,0,0]])};
CHEM_MODELS.saltAfter=CHEM_MODELS.NaCl;
CHEM_MODELS.combustionBefore={name:'قبل الاحتراق',...chemShiftedCopies([['CH4',-2,0,0],['O2',1.5,1,0],['O2',1.5,-1,0]])};
CHEM_MODELS.combustionAfter={name:'بعد الاحتراق',...chemShiftedCopies([['CO2',-1.6,0,0],['H2O',1.5,1,0],['H2O',1.5,-1,0]])};
/* Three additional balanced reactions with representative molecular models. */
CHEM_MODELS.HCl={name:'كلوريد الهيدروجين HCl',atoms:[['H',-.54,0,0],['Cl',.54,0,0]],bonds:[[0,1,1]]};
CHEM_MODELS.NH3={name:'الأمونيا NH₃',atoms:[['N',0,.23,0],['H',-1,-.44,0],['H',.5,-.44,.87],['H',.5,-.44,-.87]],bonds:[[0,1,1],[0,2,1],[0,3,1]]};
CHEM_MODELS.H2O2={name:'فوق أكسيد الهيدروجين H₂O₂',atoms:[['H',-1.65,.7,.35],['O',-.65,0,0],['O',.65,0,0],['H',1.65,-.7,.35]],bonds:[[0,1,1],[1,2,1],[2,3,1]]};
CHEM_MODELS.hclBefore={name:'المتفاعلات',...chemShiftedCopies([['H2',-1.8,0,0],['Cl2',1.7,0,0]])};
CHEM_MODELS.hclAfter={name:'النواتج',...chemShiftedCopies([['HCl',-1.55,0,0],['HCl',1.55,0,0]])};
CHEM_MODELS.ammoniaBefore={name:'المتفاعلات',...chemShiftedCopies([['N2',-2.5,0,0],['H2',1.5,1.5,0],['H2',1.5,0,0],['H2',1.5,-1.5,0]])};
CHEM_MODELS.ammoniaAfter={name:'النواتج',...chemShiftedCopies([['NH3',-1.65,0,0],['NH3',1.65,0,0]])};
CHEM_MODELS.peroxideBefore={name:'المتفاعلات',...chemShiftedCopies([['H2O2',-1.95,0,0],['H2O2',1.95,0,0]])};
CHEM_MODELS.peroxideAfter={name:'النواتج',...chemShiftedCopies([['H2O',-2,0,0],['H2O',.4,1.1,0],['O2',1.8,-1,0]])};
Object.assign(CHEM_REACTIONS,{
 hcl:{name:'تكوين كلوريد الهيدروجين',left:'H₂ + Cl₂',right:'2HCl',steps:['يتفاعل الهيدروجين والكلور في ظروف مناسبة.','تتغير الروابط لتكوين روابط H–Cl.','ذرتا H وذرتا Cl محفوظة في 2HCl.'],coeff:[1,1,2]},
 ammonia:{name:'تكوين الأمونيا',left:'N₂ + 3H₂',right:'2NH₃',steps:['تتفاعل جزيئات النيتروجين والهيدروجين بشروط صناعية خاصة.','تُكسر روابط وتُنشأ روابط N–H.','تتساوى ذرتا N وست ذرات H في الطرفين.'],coeff:[1,3,2]},
 peroxide:{name:'تحلّل فوق أكسيد الهيدروجين',left:'2H₂O₂',right:'2H₂O + O₂',steps:['يتحلّل فوق أكسيد الهيدروجين في ظروف مناسبة.','تُعاد ترتيبات الروابط دون تغيير أنواع الذرات.','يتكوّن الماء والأكسجين مع بقاء H وO محفوظين.'],coeff:[2,2,1]}
});
let chemGPU=null,chemRAF=0,chemPointer=null,chemXRSession=null,chemXRRef=null,chemXRHit=null,chemXRHitPose=null,chemXRPlaced=null,chemXRScale=1,chemXRHitSources=[],chemXRTargets=[],chemXRTap=null,chemXRDrag=false,chemXRRotation={x:-.26,y:.43},chemXRViewer=null,chemXRTransient=null,chemXRProjection=null,chemXRPendingTap=null;
state.chemAngle ||= {x:-.26,y:.43,zoom:1};
function chemDestroy(){if(chemRAF)cancelAnimationFrame(chemRAF);chemRAF=0;chemPointer=null;if(!chemXRSession&&chemGPU){try{chemGPU.gl.getExtension('WEBGL_lose_context')?.loseContext()}catch{}}chemGPU=null}
function chemCurrentKey(){const sel=document.getElementById('chemCanvas');return sel?.dataset.model||'H2O'}
function chemDraw(){if(!chemGPU||chemXRSession||!document.getElementById('chemCanvas'))return;const s=chemGPU,g=s.gl,r=s.canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d));if(s.canvas.width!==w||s.canvas.height!==h){s.canvas.width=w;s.canvas.height=h}g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,w,h);g.enable(g.DEPTH_TEST);g.disable(g.CULL_FACE);g.clearColor(.037,.125,.19,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);const key=chemCurrentKey(),m=CHEM_MODELS[key],wide=m?.atoms.length>8||key.endsWith('Before')||key.endsWith('After'),z=wide?10:5.2,scale=(wide?.90:1)*state.chemAngle.zoom;chemDrawMolecule(s,chemPerspective(Math.PI/3,w/h,.01,100),chemTr(0,0,-z),chemMm(chemRy(state.chemAngle.y),chemMm(chemRx(state.chemAngle.x),chemSc(scale,scale,scale))),key);chemRAF=requestAnimationFrame(chemDraw)}
function chemMount(){const c=document.getElementById('chemCanvas');if(!c)return;try{chemGPU=chemCreateGL(c);c.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;chemPointer={id:e.pointerId,x:e.clientX,y:e.clientY};c.setPointerCapture?.(e.pointerId)});c.addEventListener('pointermove',e=>{if(!chemPointer||chemPointer.id!==e.pointerId)return;state.chemAngle.y+=(e.clientX-chemPointer.x)*.012;state.chemAngle.x+=(e.clientY-chemPointer.y)*.012;chemPointer.x=e.clientX;chemPointer.y=e.clientY});for(const t of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(t,()=>chemPointer=null);c.addEventListener('wheel',e=>{e.preventDefault();state.chemAngle.zoom=Math.max(.6,Math.min(1.9,state.chemAngle.zoom+(e.deltaY<0?.08:-.08)))},{passive:false});chemDraw()}catch(e){const f=document.getElementById('chemFallback');if(f){f.style.display='flex';f.textContent='تعذّر عرض المجسم ثلاثي الأبعاد على هذا الجهاز.'}}}
function chemSceneHTML(model,label){return `<div class="chem-model-card"><canvas id="chemCanvas" data-model="${model}" aria-label="مجسم تفاعلي ثلاثي الأبعاد: ${escapeChem(label)}"></canvas><div class="chem-fallback" id="chemFallback"></div><div class="chem-scene-badge" id="chemSceneBadge">${escapeChem(label)}</div></div><div class="chem-model-readout"><strong>${escapeChem(label)}</strong><div class="reaction-controls"><button class="experiment-btn" id="chemARStart" type="button">عرض AR</button><button class="primary-btn" id="chemResetView" type="button">إعادة العرض</button></div></div>`}
function chemSetModel(model,label){const c=document.getElementById('chemCanvas');if(c)c.dataset.model=model;const b=document.getElementById('chemSceneBadge');if(b)b.textContent=label;const read=b?.parentElement?.nextElementSibling?.querySelector('strong');if(read)read.textContent=label;}
const chemOriginalOpenPanel=openPanel;
openPanel=function(key){if(chemGPU&&!chemXRSession)chemDestroy();chemOriginalOpenPanel(key);if(['ionic','covalent','reaction'].includes(key))chemMount();};
const chemOriginalClosePanel=closePanel;
closePanel=function(){if(chemGPU&&!chemXRSession)chemDestroy();chemOriginalClosePanel()};
function chemBindShared(){document.getElementById('chemResetView')?.addEventListener('click',()=>{state.chemAngle={x:-.26,y:.43,zoom:1}});document.getElementById('chemARStart')?.addEventListener('click',chemStartAR)}
/* الرابطة الأيونية: انتقال إلكترون من ذرتين متعادلتين ثم تجاذب داخل شبكة. */
function renderIonicNew(){const done=!!state.ionicDone;return `<div class="two-col chem-lab-columns"><div class="subcard"><h4>انتقال إلكترون مستوى الطاقة الخارجي</h4><div class="electron-line"><div class="e-orb" id="ionicNa">${done?'Na⁺':'Na'}</div><div class="electron-track ${done?'done':''}" id="ionicTrack"><span class="moving-e" aria-hidden="true">e⁻</span></div><div class="e-orb" id="ionicCl" style="background:var(--gold);color:var(--navy)">${done?'Cl⁻':'Cl'}</div></div><div class="nuclide-stats"><div><b>Na ${done?'2،8':'2،8،1'}</b><small>الإلكترونات</small></div><div><b>Cl ${done?'2،8،8':'2،8،7'}</b><small>الإلكترونات</small></div><div><b>${done?'Na⁺ / Cl⁻':'Na / Cl'}</b><small>الشحنات</small></div></div><div class="reaction-controls"><button class="experiment-btn" id="transferBtn">${done?'إعادة التجربة':'نقل الإلكترون'}</button></div><div class="stability"><strong>${done?'تكونت الأيونات':'ذرتان متعادلتان'}</strong><p class="activity-quiet">${done?'يفقد الصوديوم إلكترونًا ويكتسبه الكلور؛ تتجاذب الأيونات ولا تتكون جزيئات NaCl مستقلة في البلورة.':'لا يتغير عدد البروتونات. نقل إلكترون واحد يغير الشحنة والتوزيع الإلكتروني.'}</p></div></div><div class="subcard"><h4>استوديو الواقع المعزز</h4>${chemSceneHTML(done?'NaCl':'saltBefore',done?'ترتيب أيوني متكرر':'قبل انتقال الإلكترون')}<p class="activity-quiet">الكرات تمثل أيونات متناوبة في جزء صغير من البلورة؛ لا نرسم روابط تساهمية بين Na⁺ وCl⁻.</p></div></div>`}
function bindIonicNew(){chemBindShared();document.getElementById('transferBtn')?.addEventListener('click',()=>{state.ionicDone=!state.ionicDone;soundSuccess();openPanel('ionic')})}
/* التساهمية: نسب صحيحة للروابط الأحادية والثنائية والثلاثية والجزيئات المتعددة. */
function renderCovalentNew(){const key=state.covalentModel||'H2',m=CHEM_MODELS[key]||CHEM_MODELS.H2,examples=['H2','O2','N2','H2O','CH4','CO2'];return `<div class="two-col chem-lab-columns"><div class="subcard"><h4>اختيار الجزيء</h4><div class="chem-model-pick">${examples.map(k=>`<button class="${k===key?'active':''}" data-cov-model="${k}">${CHEM_MODELS[k].name}</button>`).join('')}</div><div class="stability"><strong id="covTitle">${m.name}</strong><p class="activity-quiet">${m.explain}</p></div><h4>اختبار الروابط في الجزيء</h4><p class="activity-quiet">اختر عدد أزواج الإلكترونات المشتركة في الرابطة الممثلة.</p><div class="bond-stepper">${[1,2,3].map(n=>`<button data-pairs="${n}">${n===1?'زوج واحد':n===2?'زوجان':'ثلاثة أزواج'}</button>`).join('')}</div><div class="result-banner" id="covalentResult" aria-live="polite"></div><div class="nuclear-track"><h4>عدد أزواج الإلكترونات المشتركة</h4>${chartSVGline(m.bonds[0]?.[2]||1,3,'أزواج إلكترونية')}${key==='CH4'?'<p class="activity-quiet">الميثان يتضمن أربع روابط أحادية C–H، وليست رابطة رباعية.</p>':''}</div></div><div class="subcard"><h4>استوديو الواقع المعزز</h4>${chemSceneHTML(key,m.name)}<p class="activity-quiet">${m.lewis} · الكرات ذرات، والوصلات تمثل روابط تساهمية تعليمية.</p></div></div>`}
function bindCovalentNew(){chemBindShared();document.querySelectorAll('[data-cov-model]').forEach(b=>b.addEventListener('click',()=>{state.covalentModel=b.dataset.covModel;soundOpen();openPanel('covalent')}));document.querySelectorAll('[data-pairs]').forEach(b=>b.addEventListener('click',()=>{const m=CHEM_MODELS[state.covalentModel||'H2'],chosen=Number(b.dataset.pairs),correct=m.bonds[0]?.[2]||1,box=document.getElementById('covalentResult');document.querySelectorAll('[data-pairs]').forEach(x=>x.classList.toggle('active',x===b));box.classList.add('show');box.textContent=chosen===correct?`صحيح: الرابطة المختارة تشارك ${correct} ${correct===1?'زوجًا':'أزواج'} من الإلكترونات.`:`حاول مرة أخرى؛ الرابطة المختارة تشارك ${correct} ${correct===1?'زوجًا':'أزواج'} من الإلكترونات.`;box.style.color=chosen===correct?'var(--green)':'var(--red)';chosen===correct?soundSuccess():soundError()}))}
/* مختبر التفاعلات: معاملات قابلة للتعديل + حفظ الذرات + مجسم قبل/بعد. */
const REACTION_SPEC={
 salt:{left:['Na','Cl₂'],right:['NaCl'],componentsLeft:[{Na:1},{Cl:2}],componentsRight:[{Na:1,Cl:1}],expected:[2,1,2],elements:['Na','Cl'],models:['saltBefore','saltAfter']},
 water:{left:['H₂','O₂'],right:['H₂O'],componentsLeft:[{H:2},{O:2}],componentsRight:[{H:2,O:1}],expected:[2,1,2],elements:['H','O'],models:['waterBefore','waterAfter']},
 combustion:{left:['CH₄','O₂'],right:['CO₂','H₂O'],componentsLeft:[{C:1,H:4},{O:2}],componentsRight:[{C:1,O:2},{H:2,O:1}],expected:[1,2,1,2],elements:['C','H','O'],models:['combustionBefore','combustionAfter']},
 hcl:{left:['H₂','Cl₂'],right:['HCl'],componentsLeft:[{H:2},{Cl:2}],componentsRight:[{H:1,Cl:1}],expected:[1,1,2],elements:['H','Cl'],models:['hclBefore','hclAfter']},
 ammonia:{left:['N₂','H₂'],right:['NH₃'],componentsLeft:[{N:2},{H:2}],componentsRight:[{N:1,H:3}],expected:[1,3,2],elements:['N','H'],models:['ammoniaBefore','ammoniaAfter']},
 peroxide:{left:['H₂O₂'],right:['H₂O','O₂'],componentsLeft:[{H:2,O:2}],componentsRight:[{H:2,O:1},{O:2}],expected:[2,2,1],elements:['H','O'],models:['peroxideBefore','peroxideAfter']}
};
function rxSpec(){return REACTION_SPEC[state.reactionType||'salt']}
function rxCoeffs(){const v=state.reactionType||'salt',sp=rxSpec();state.rxCoeffs||={};if(!Array.isArray(state.rxCoeffs[v]))state.rxCoeffs[v]=Array(sp.expected.length).fill(1);return state.rxCoeffs[v]}
function rxTotals(){const sp=rxSpec(),cs=rxCoeffs(),left={},right={};sp.componentsLeft.forEach((part,i)=>{for(const [atom,n] of Object.entries(part))left[atom]=(left[atom]||0)+cs[i]*n});sp.componentsRight.forEach((part,i)=>{for(const [atom,n] of Object.entries(part))right[atom]=(right[atom]||0)+cs[i+sp.componentsLeft.length]*n});return {left,right,balanced:sp.elements.every(el=>left[el]===right[el])}}
function rxEquation(){const sp=rxSpec(),coef=rxCoeffs(),n=sp.componentsLeft.length;const side=(names,offset,title)=>`<div class="rx-equation-side"><div class="rx-chem" dir="ltr">${names.map((name,i)=>`<span>${coef[i+offset]===1?'':coef[i+offset]}${name}</span>`).join(' + ')}</div><small>${title}</small></div>`;return `<div class="rx-equation">${side(sp.left,0,'المتفاعلات')}<div class="rx-equation-arrow" aria-label="ينتج">⟶</div>${side(sp.right,n,'النواتج')}</div>`}
function rxBalanceChart(){const sp=rxSpec(),t=rxTotals(),max=Math.max(1,...sp.elements.flatMap(x=>[t.left[x]||0,t.right[x]||0]));return `<div class="balance-rows">${sp.elements.map(el=>{const a=t.left[el]||0,b=t.right[el]||0;return `<div class="balance-row"><strong>${el}</strong><div class="balance-bars"><span class="reactant" style="width:${a/max*48}%" title="المتفاعلات ${a}"></span><span class="product" style="width:${b/max*48}%" title="النواتج ${b}"></span></div><small>${a} : ${b} ${a===b?'✓':'×'}</small></div>`}).join('')}</div><p class="activity-quiet"><span style="color:var(--gold)">■</span> المتفاعلات <span style="color:var(--green)">■</span> النواتج · ارفع أو اخفض المعاملات حتى تتساوى أعداد كل عنصر.</p>`}
function rxStepper(){const sp=rxSpec(),coef=rxCoeffs(),labels=[...sp.left,...sp.right];return `<div class="balance-steps ${labels.length===3?'rx-three':''}">${labels.map((label,i)=>`<div class="stepper-unit"><small>${label}</small><b>${coef[i]}</b><div class="rx-stepper-buttons"><button type="button" data-rx-i="${i}" data-rx-step="1" aria-label="زيادة معامل ${label}">+</button><button type="button" data-rx-i="${i}" data-rx-step="-1" ${coef[i]===1?'disabled':''} aria-label="إنقاص معامل ${label}">−</button></div></div>`).join('')}</div>`}
function renderReactionNew(){const v=state.reactionType||'salt',sp=rxSpec(),t=rxTotals(),stage=state.rxStage||0;const model=sp.models[stage===0?0:1],eq=CHEM_REACTIONS[v];return `<div class="two-col chem-lab-columns"><div class="subcard"><h4>موازنة المعادلة</h4><select class="select-control" id="reactionSelect">${Object.entries(CHEM_REACTIONS).map(([k,r])=>`<option value="${k}" ${v===k?'selected':''}>${r.name}</option>`).join('')}</select><div id="reactionEquation" class="reaction-row" style="margin-top:13px">${rxEquation()}</div><div id="rxCoefControls">${rxStepper()}</div><div id="rxCompare">${rxBalanceChart()}</div><div class="result-banner show" id="rxBalanceResult" style="display:block;color:${t.balanced?'var(--green)':'var(--navy)'}">${t.balanced?'المعادلة موزونة: الذرات محفوظة على جانبي المعادلة.':'غيّر المعاملات حتى تتساوى الذرات على جانبي المعادلة.'}</div><div class="reaction-controls"><button class="experiment-btn" id="rxSetCorrect">اعرض الموازنة الصحيحة</button><button class="primary-btn" id="rxReset">إعادة المحاولة</button></div></div><div class="subcard"><h4>استوديو الواقع المعزز</h4><div class="bond-stepper"><button data-rx-stage="0" class="${stage===0?'active':''}">المتفاعلات</button><button data-rx-stage="1" class="${stage===1?'active':''}">تغيّر الروابط</button><button data-rx-stage="2" class="${stage===2?'active':''}">النواتج</button></div>${chemSceneHTML(model,stage===0?'قبل التفاعل':stage===1?'تمثيل انتقال بين حالتين':'بعد التفاعل')}<div class="stability"><strong>${stage===0?'جزيئات وذرات المتفاعلات':stage===1?'إعادة ترتيب الذرات':v==='salt'?'شبكة أيونية متكررة':'جزيئات النواتج'}</strong><p class="activity-quiet">${stage===1?'يمثل هذا الانتقال تغير ترتيب الروابط بصورة تعليمية، وليس المسار الزمني الحقيقي للتفاعل.':stage===0?'احسب الذرات قبل بدء التفاعل، ثم انتقل إلى المرحلة التالية.':eq.steps[2]}</p></div></div></div>`}
function bindReactionNew(){chemBindShared();document.getElementById('reactionSelect')?.addEventListener('change',e=>{state.reactionType=e.target.value;state.rxStage=0;openPanel('reaction')});document.querySelectorAll('[data-rx-i]').forEach(b=>b.addEventListener('click',()=>{const i=+b.dataset.rxI,s=+b.dataset.rxStep,c=rxCoeffs();c[i]=Math.max(1,Math.min(9,c[i]+s));refreshReactionNumbers()}));document.getElementById('rxSetCorrect')?.addEventListener('click',()=>{state.rxCoeffs[state.reactionType||'salt']=rxSpec().expected.slice();refreshReactionNumbers();soundSuccess()});document.getElementById('rxReset')?.addEventListener('click',()=>{state.rxCoeffs[state.reactionType||'salt']=Array(rxSpec().expected.length).fill(1);refreshReactionNumbers()});document.querySelectorAll('[data-rx-stage]').forEach(b=>b.addEventListener('click',()=>{state.rxStage=+b.dataset.rxStage;openPanel('reaction')}))}
function refreshReactionNumbers(){const t=rxTotals(),ele=id=>document.getElementById(id),eq=ele('reactionEquation'),c=ele('rxCoefControls'),chart=ele('rxCompare'),status=ele('rxBalanceResult');if(eq)eq.innerHTML=rxEquation();if(c)c.innerHTML=rxStepper();if(chart)chart.innerHTML=rxBalanceChart();if(status){status.textContent=t.balanced?'صحيح: تساوى عدد الذرات في طرفي المعادلة.':'غير موزونة بعد: عدّل معاملات المواد دون تغيير صيغها الكيميائية.';status.style.color=t.balanced?'var(--green)':'var(--red)'}document.querySelectorAll('[data-rx-i]').forEach(b=>b.onclick=()=>{const cs=rxCoeffs(),i=+b.dataset.rxI;cs[i]=Math.max(1,Math.min(9,cs[i]+Number(b.dataset.rxStep)));refreshReactionNumbers()})}
/* تحكمات نووية إضافية مثبتة في الصفحة دون تغييرات على الشكل العام. */
const bindAtomPrior=bindAtomNew;
bindAtomNew=function(){bindAtomPrior();document.getElementById('halfRange')?.addEventListener('input',e=>{state.halfSteps=Number(e.target.value);openPanel('atom')})};
/* إزالة النصوص غير الضرورية من العرض الذري؛ يظل زر AR ويعطي رسالة فقط عند الضغط إن تعذر. */
atomSceneNew=function(){const x=atomIdentity();return `<div class="model-card atom-model-card ar-upgraded" id="modelCard"><canvas id="atomCanvas" class="atom-3d-canvas" aria-label="تمثيل ثلاثي الأبعاد للذرة ${x.name}"></canvas><div class="model-stage" id="atomFallback">${atomFallbackMarkup()}</div><div class="atom-isotope-badge" id="atomNuclideBadge"><span class="nuclide-num"><sup>${x.a}</sup><sub>${x.z}</sub></span><strong>${x.symbol}</strong><small>${x.sign==='0'?'متعادلة':`شحنة ${x.sign}`}</small></div><div class="zoom-controls"><button id="zoomIn" title="تكبير">+</button><button id="zoomOut" title="تصغير">−</button><button id="resetModel" title="إعادة">↻</button></div><div class="atom-model-label" id="atomLiveLabel"><strong>${x.name} · ${x.symbol}</strong><small>${state.protons} بروتون · ${state.neutrons} نيوترون · ${state.electrons} إلكترون</small></div><div class="atom-ar-action"><button class="primary-btn" id="startAtomAR" type="button"><i class="fa-solid fa-cube"></i> عرض الواقع المعزز</button><small id="atomARSupport" hidden></small></div></div>`};
/* واجهة AR خاصة بربط النماذج الجزيئية بسطح حقيقي، لا كاميرا وهمية. */
function chemARLayer(){let ui=document.getElementById('chemARUI');if(ui)return ui;ui=document.createElement('div');ui.id='chemARUI';ui.className='chem-ar-ui';ui.setAttribute('aria-hidden','true');ui.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><strong id="chemARTitle">النموذج الجزيئي</strong><button id="chemAREnd">إنهاء AR</button></div><div><p id="chemARHint" style="margin:0 0 10px">جارٍ اكتشاف السطح المستوي…</p><div class="reaction-controls"><button id="chemARSmaller">تصغير −</button><button id="chemARLarger">تكبير +</button></div></div>`;document.body.appendChild(ui);arTouchRotation(ui,(dx,dy)=>{chemXRRotation.y+=dx*.012;chemXRRotation.x=Math.max(-1.45,Math.min(1.45,chemXRRotation.x+dy*.012))},tap=>chemXRTap=tap,drag=>chemXRDrag=drag);ui.addEventListener('beforexrselect',e=>{if(chemXRDrag)e.preventDefault()});ui.querySelector('#chemAREnd').onclick=()=>chemXRSession?.end();ui.querySelector('#chemARSmaller').onclick=()=>chemXRScale=Math.max(.4,chemXRScale-.1);ui.querySelector('#chemARLarger').onclick=()=>chemXRScale=Math.min(2.2,chemXRScale+.1);return ui}
async function chemStartAR(silentFallback=false){
 if(!chemGPU||chemGPU.fallback||!window.isSecureContext||!navigator.xr)return false;
 let s=null;
 try{
  const ui=chemARLayer();
  s=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['local','hit-test','dom-overlay'],domOverlay:{root:ui}});
  chemXRSession=s;
  const gl=chemGPU.gl;if(gl.makeXRCompatible)await gl.makeXRCompatible();
  s.updateRenderState({baseLayer:new XRWebGLLayer(s,gl)});
  chemXRRef=await s.requestReferenceSpace('local');
  chemXRViewer=await s.requestReferenceSpace('viewer');
  chemXRHit=await s.requestHitTestSource({space:chemXRViewer});
  chemXRHitSources=[{source:chemXRHit,u:.5,v:.5}];
  chemXRTargets=[];chemXRTap=null;chemXRDrag=false;chemXRPlaced=null;
  chemXRHitPose=null;chemXRScale=1;chemXRProjection=null;chemXRTransient=null;chemXRPendingTap=null;
  chemXRRotation={x:state.chemAngle?.x||-.26,y:state.chemAngle?.y||.43};
  void arExtraPlaneSources(s,chemXRViewer).then(extra=>{if(chemXRSession===s)chemXRHitSources.push(...extra);else arReleaseSources(extra)});
  if(s.requestHitTestSourceForTransientInput)void s.requestHitTestSourceForTransientInput({profile:'generic-touchscreen'}).then(source=>{if(chemXRSession===s)chemXRTransient=source;else source.cancel()}).catch(()=>{});
  s.addEventListener('select',event=>{
   if(chemXRDrag)return;
   const hint=ui.querySelector('#chemARHint');
   const exact=arTransientTouchPose(event,chemXRTransient,chemXRRef);
   if(exact){
    arDiscardPendingTouch(chemXRPendingTap);chemXRPendingTap=null;
    chemXRPlaced=Array.from(exact.transform.matrix);
    hint.textContent='تم وضع المجسم في موضع اللمس. اسحب لتدويره.';
    return;
   }
   const tap=chemXRTap,near=arClosestTarget(chemXRTargets,tap);
   if(!tap||!chemXRProjection){if(near)chemXRPlaced=near.matrix;return}
   void arScreenTouchSource(s,chemXRViewer,tap,chemXRProjection).then(source=>{
    if(chemXRSession!==s){arDiscardPendingTouch({source});return}
    arDiscardPendingTouch(chemXRPendingTap);
    chemXRPendingTap=source?{source,frames:45}:null;
    if(!source&&near)chemXRPlaced=near.matrix;
   });
  });
  s.addEventListener('end',chemAREnd);
  ui.classList.add('active');ui.setAttribute('aria-hidden','false');
  ui.querySelector('#chemARTitle').textContent=CHEM_MODELS[chemCurrentKey()].name;
  ui.querySelector('#chemARHint').textContent='جارٍ اكتشاف سطح مستوٍ لوضع المجسم تلقائيًا…';
  if(chemRAF){cancelAnimationFrame(chemRAF);chemRAF=0}
  s.requestAnimationFrame(chemARFrame);
  return true;
 }catch(err){
  if(!silentFallback)showToast('تعذّر الواقع المعزز',String(err?.message||err).slice(0,110),4600);
  if(s)try{await s.end()}catch{}
  chemAREnd();
  return false;
 }
}
function chemARFrame(_,frame){
 const s=frame.session;
 if(!chemXRSession||chemXRSession!==s||!chemGPU)return;
 s.requestAnimationFrame(chemARFrame);
 const gl=chemGPU.gl,layer=s.renderState.baseLayer,pose=frame.getViewerPose(chemXRRef);
 if(!pose)return;
 gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);
 gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
 gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 chemXRTargets=arPlaneTargets(frame,chemXRRef,chemXRHitSources);
 chemXRHitPose=chemXRTargets[0]?.pose||null;
 chemXRProjection=pose.views[0]?.projectionMatrix||null;
 if(!chemXRPlaced&&chemXRTargets.length){
  chemXRPlaced=chemXRTargets[0].matrix;
  document.getElementById('chemARHint').textContent='تم وضع المجسم تلقائيًا. المس أي سطح مستوٍ لنقله، أو اسحب لتدويره.';
 }
 if(chemXRPendingTap){
  const found=arPendingTouchPose(frame,chemXRRef,chemXRPendingTap);
  if(found){
   chemXRPlaced=Array.from(found.transform.matrix);
   document.getElementById('chemARHint').textContent='تم نقل المجسم إلى موضع اللمس.';
   arDiscardPendingTouch(chemXRPendingTap);chemXRPendingTap=null;
  }else if(chemXRPendingTap.frames<=0){
   arDiscardPendingTouch(chemXRPendingTap);chemXRPendingTap=null;
   document.getElementById('chemARHint').textContent='لم يُكتشف سطح مستوٍ عند اللمس؛ جرّب مكانًا آخر.';
  }
 }
 for(const v of pose.views){
  const vp=layer.getViewport(v);gl.viewport(vp.x,vp.y,vp.width,vp.height);
  const key=chemCurrentKey(),m=CHEM_MODELS[key];
  if(chemXRPlaced){
   const radius=m.atoms.length>8?.11:.23;
   const rotation=chemMm(chemRy(chemXRRotation.y),chemRx(chemXRRotation.x));
   const anchor=chemMm(chemXRPlaced,chemMm(chemTr(0,.25*chemXRScale,0),chemMm(rotation,chemSc(radius*chemXRScale,radius*chemXRScale,radius*chemXRScale))));
   chemDrawMolecule(chemGPU,v.projectionMatrix,v.transform.inverse.matrix,anchor,key);
  }
 }
}
function chemAREnd(){
 arReleaseSources(chemXRHitSources);arDiscardPendingTouch(chemXRPendingTap);
 try{chemXRTransient?.cancel()}catch{}
 chemXRHitSources=[];chemXRTargets=[];chemXRSession=null;chemXRRef=null;chemXRHit=null;
 chemXRViewer=null;chemXRTransient=null;chemXRProjection=null;chemXRPendingTap=null;
 chemXRHitPose=null;chemXRPlaced=null;
 const ui=document.getElementById('chemARUI');
 if(ui){ui.classList.remove('active');ui.setAttribute('aria-hidden','true')}
 if(chemGPU&&document.getElementById('chemCanvas')&&!chemRAF)chemDraw();
}
/* رسم احتياطي تفاعلي عند منع WebGL: نفس الكرات والوصلات دون ادعاء AR. */
function chemStartFallback(){const canvas=document.getElementById('chemCanvas');if(!canvas)return;const ctx=canvas.getContext('2d');if(!ctx){document.getElementById('chemFallback').style.display='flex';return}let pointer=null;canvas.addEventListener('pointerdown',e=>{pointer={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(!pointer||pointer.id!==e.pointerId)return;state.chemAngle.y+=(e.clientX-pointer.x)*.013;state.chemAngle.x+=(e.clientY-pointer.y)*.013;pointer={id:e.pointerId,x:e.clientX,y:e.clientY}});['pointerup','pointercancel'].forEach(ev=>canvas.addEventListener(ev,()=>pointer=null));canvas.addEventListener('wheel',e=>{e.preventDefault();state.chemAngle.zoom=Math.min(1.9,Math.max(.6,state.chemAngle.zoom+(e.deltaY<0?.09:-.09)))},{passive:false});chemGPU={fallback:true,canvas,ctx};chemDrawFallback()}
function chemDrawFallback(){if(!chemGPU?.fallback||chemXRSession||!document.getElementById('chemCanvas'))return;const {canvas,ctx}=chemGPU,d=Math.min(2,window.devicePixelRatio||1),r=canvas.getBoundingClientRect(),w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d));if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}ctx.setTransform(1,0,0,1,0,0);const bg=ctx.createRadialGradient(w*.5,h*.3,10,w*.5,h*.5,w*.65);bg.addColorStop(0,'#125d62');bg.addColorStop(1,'#0b1d33');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 const key=chemCurrentKey(),m=CHEM_MODELS[key],wide=m.atoms.length>8||key.endsWith('Before')||key.endsWith('After'),s=Math.min(w/(wide?10.5:5.9),h/5)*state.chemAngle.zoom,ay=state.chemAngle.y,ax=state.chemAngle.x;
 function project([x,y,z]){const cy=Math.cos(ay),sy=Math.sin(ay),cx=Math.cos(ax),sx=Math.sin(ax);const u=x*cy+z*sy,zz=-x*sy+z*cy,v=y*cx-zz*sx,depth=y*sx+zz*cx,k=1+depth*.035;return {x:w/2+u*s*k,y:h/2-v*s*k,z:depth}}
 const pts=m.atoms.map(a=>project(a.slice(1)));ctx.lineCap='round';
 for(const [i,j,count] of m.bonds){const a=pts[i],b=pts[j];if(!a||!b)continue;const vx=b.x-a.x,vy=b.y-a.y,len=Math.hypot(vx,vy)||1;for(let k=0;k<count;k++){const offset=(k-(count-1)/2)*7*d;ctx.beginPath();ctx.strokeStyle='#d9dee3';ctx.lineWidth=5*d;ctx.moveTo(a.x-vy/len*offset,a.y+vx/len*offset);ctx.lineTo(b.x-vy/len*offset,b.y+vx/len*offset);ctx.stroke()}}
 m.atoms.map((atom,i)=>({atom,p:pts[i]})).sort((a,b)=>a.p.z-b.p.z).forEach(({atom,p})=>{const el=atom[0],rgb=(CHEM_COLORS[el]||[.6,.78,.73]).map(v=>Math.round(v*255)),r=(el==='H'?.28:el==='Na'?.26:.41)*s,grad=ctx.createRadialGradient(p.x-r*.34,p.y-r*.39,r*.04,p.x,p.y,r);grad.addColorStop(0,'#ffffff');grad.addColorStop(.24,`rgb(${rgb.join(',')})`);grad.addColorStop(1,`rgb(${rgb.map(x=>Math.floor(x*.40)).join(',')})`);ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fillStyle=grad;ctx.fill();ctx.lineWidth=.8*d;ctx.strokeStyle='#ffffff44';ctx.stroke()});chemRAF=requestAnimationFrame(chemDrawFallback)}
/* توفير العارض الاحتياطي دون إلغاء الجلسة الحقيقية على الأجهزة الداعمة. */
chemDestroy=function(){if(chemRAF)cancelAnimationFrame(chemRAF);chemRAF=0;chemPointer=null;if(chemGPU&&!chemXRSession&&!chemGPU.fallback){try{chemGPU.gl.getExtension('WEBGL_lose_context')?.loseContext()}catch{}}chemGPU=null};
chemMount=function(){const c=document.getElementById('chemCanvas');if(!c)return;try{chemGPU=chemCreateGL(c);c.addEventListener('pointerdown',e=>{chemPointer={id:e.pointerId,x:e.clientX,y:e.clientY};c.setPointerCapture?.(e.pointerId)});c.addEventListener('pointermove',e=>{if(!chemPointer||chemPointer.id!==e.pointerId)return;state.chemAngle.y+=(e.clientX-chemPointer.x)*.012;state.chemAngle.x+=(e.clientY-chemPointer.y)*.012;chemPointer.x=e.clientX;chemPointer.y=e.clientY});['pointerup','pointercancel','lostpointercapture'].forEach(t=>c.addEventListener(t,()=>chemPointer=null));c.addEventListener('wheel',e=>{e.preventDefault();state.chemAngle.zoom=Math.max(.6,Math.min(1.9,state.chemAngle.zoom+(e.deltaY<0?.08:-.08)))},{passive:false});chemDraw()}catch(e){chemStartFallback()}};
const chemStartARActual=chemStartAR;
chemStartAR=async function(silentFallback=false){if(chemGPU?.fallback)return false;return chemStartARActual(silentFallback)};
/* عند اختيار عنصر من الجدول حُدِّد نظير مرجعي معلوم بدل تقريب النيوترونات. */
const bindAtomV8=bindAtomNew;
bindAtomNew=function(){bindAtomV8();document.querySelectorAll('[data-periodic-z]:not([disabled])').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();const z=Number(b.dataset.periodicZ);periodicSelection.z=z;periodicSelection.e=z;periodicSelection.n=REFERENCE_ISOTOPE_A[z-1]-z;soundAtom();openPanel('periodic')},{capture:true}))};
/* نقل الإلكترون مرئي أولًا ثم تظهر الشحنات والشبكة؛ لا يتم تخطي الحركة عند اللمس. */
bindIonicNew=function(){chemBindShared();document.getElementById('transferBtn')?.addEventListener('click',e=>{if(state.ionicDone){state.ionicDone=false;openPanel('ionic');return}const b=e.currentTarget;b.disabled=true;document.getElementById('ionicTrack')?.classList.add('done');soundParticle('electrons','plus');setTimeout(()=>{if(!document.getElementById('ionicTrack'))return;state.ionicDone=true;soundSuccess();openPanel('ionic')},650)})};


/* معاينة راسخة للروابط والتفاعلات: تُعرض فورًا دون WebGL، ولا تغيّر الواقع المعزز المدعوم بالجهاز. */
const chemicalSceneMarkupOriginal = chemSceneHTML;
function chemSVGMarkup(key){
 const m=CHEM_MODELS[key]||CHEM_MODELS.H2O;
 const a=state.chemAngle||{x:-.26,y:.43,zoom:1};
 const cy=Math.cos(a.y),sy=Math.sin(a.y),cx=Math.cos(a.x),sx=Math.sin(a.x);
 const raw=m.atoms.map(([el,x,y,z])=>{
  const rx=x*cy+z*sy, rz=-x*sy+z*cy, ry=y*cx-rz*sx, depth=y*sx+rz*cx;
  return {el,rx,ry,depth};
 });
 const xs=raw.map(p=>p.rx),ys=raw.map(p=>p.ry);
 const minx=Math.min(...xs),maxx=Math.max(...xs),miny=Math.min(...ys),maxy=Math.max(...ys);
 const mobile=window.matchMedia('(max-width:820px)').matches, viewHeight=mobile?575:380;
 const zoom=Math.max(.60,Math.min(1.9,a.zoom||1));
 const scale=Math.min(132,500/(maxx-minx+1.0),(viewHeight-90)/(maxy-miny+1.0))*zoom;
 const ox=(minx+maxx)/2,oy=(miny+maxy)/2;
 const pts=raw.map(p=>({...p,x:300+(p.rx-ox)*scale,y:viewHeight/2-(p.ry-oy)*scale}));
 const colors={H:['#fdfefe','#b9c3cf','#657486'],C:['#b4bece','#34465b','#132539'],N:['#badcfb','#327bc8','#16467d'],O:['#ffb0a4','#e6524c','#8a2029'],Na:['#ffe1aa','#c98e38','#74501c'],Cl:['#c6ffe0','#3ac68e','#106442']};
 const defs=Object.entries(colors).map(([el,c])=>`<radialGradient id="chemS${el}" cx="31%" cy="24%" r="76%"><stop offset="0" stop-color="#fff"/><stop offset=".20" stop-color="${c[0]}"/><stop offset=".62" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></radialGradient>`).join('');
 let bonds='';
 for(const [ai,bi,n] of m.bonds){
  const p=pts[ai],q=pts[bi]; if(!p||!q)continue;
  const dx=q.x-p.x,dy=q.y-p.y,len=Math.max(1,Math.hypot(dx,dy));
  for(let j=0;j<n;j++){
   const off=(j-(n-1)/2)*8;
   const vx=-dy/len*off,vy=dx/len*off;
   bonds+=`<line x1="${(p.x+vx).toFixed(2)}" y1="${(p.y+vy).toFixed(2)}" x2="${(q.x+vx).toFixed(2)}" y2="${(q.y+vy).toFixed(2)}" stroke="#4c5d6c" stroke-width="10" stroke-linecap="round"/><line x1="${(p.x+vx-1.5).toFixed(2)}" y1="${(p.y+vy-1.5).toFixed(2)}" x2="${(q.x+vx-1.5).toFixed(2)}" y2="${(q.y+vy-1.5).toFixed(2)}" stroke="#d9e4ed" stroke-width="5.8" stroke-linecap="round"/>`;
  }
 }
 const sharedPairs=m.bonds.flatMap(([ai,bi,n])=>{
  const p=pts[ai],q=pts[bi];if(!p||!q)return [];
  const dx=q.x-p.x,dy=q.y-p.y,len=Math.max(1,Math.hypot(dx,dy)),nx=-dy/len,ny=dx/len;
  return Array.from({length:n},(_,i)=>{
   const off=(i-(n-1)/2)*9,mx=(p.x+q.x)/2+nx*off,my=(p.y+q.y)/2+ny*off;
   return `<g class="cam-bond-pair"><circle cx="${(mx-4).toFixed(1)}" cy="${(my-5).toFixed(1)}" r="3.8" fill="#d5fef3" stroke="#0a746c" stroke-width=".8"/><circle cx="${(mx+4).toFixed(1)}" cy="${(my+5).toFixed(1)}" r="3.8" fill="#d5fef3" stroke="#0a746c" stroke-width=".8"/></g>`;
  });
 }).join('');
 const spheres=pts.map((p,i)=>({p,i})).sort((l,r)=>l.p.depth-r.p.depth).map(({p})=>{
   const base={H:22,C:33,N:31,O:31,Na:27,Cl:34}[p.el]||29;
   const depth=Math.max(.82,Math.min(1.18,1+p.depth*.05));
   const r=(base*zoom*depth*(mobile&&m.atoms.length<=8?1.35:1)).toFixed(2),x=p.x.toFixed(2),y=p.y.toFixed(2);
   const name=m.atoms.length<=6?`<text x="${x}" y="${(p.y+5*zoom).toFixed(2)}" text-anchor="middle" font-size="${(12*zoom).toFixed(2)}" font-weight="800" fill="${p.el==='C'||p.el==='N'?'#fff':'#152a37'}">${p.el}</text>`:'';
   return `<g><circle cx="${x}" cy="${(p.y+4*zoom).toFixed(2)}" r="${r}" fill="#021421" opacity=".17"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#chemS${p.el})" stroke="#ffffff55" stroke-width="1.2"/>${name}</g>`;
 }).join('');
 return `<svg viewBox="0 0 600 ${viewHeight}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${escapeChem(m.name)}"><defs>${defs}<radialGradient id="chemBg" cx="52%" cy="44%" r="73%"><stop offset="0" stop-color="#166a6c"/><stop offset="1" stop-color="#0b1d33"/></radialGradient></defs><rect width="600" height="${viewHeight}" fill="url(#chemBg)"/><g class="cam-molecule-motion">${bonds}${sharedPairs}${spheres}</g></svg>`;
}
chemSceneHTML=function(model,label){
 const original=chemicalSceneMarkupOriginal(model,label);
 const slot='<div class="chem-fallback" id="chemFallback"></div>';
 const svg=`<div id="chemSVGWrap" class="chem-svg-view" role="group" aria-label="نموذج تفاعلي: ${escapeChem(label)}">${chemSVGMarkup(model)}</div>`;
 return original.replace(slot,slot+svg);
};
function chemSVGRefresh(){
 const el=document.getElementById('chemSVGWrap'),canvas=document.getElementById('chemCanvas');
 if(!el||!canvas)return;
 el.innerHTML=chemSVGMarkup(canvas.dataset.model||'H2O');
}
function chemSVGMount(){
 const el=document.getElementById('chemSVGWrap');if(!el)return;
 let pointer=null;
 el.addEventListener('pointerdown',e=>{pointer={id:e.pointerId,x:e.clientX,y:e.clientY};el.setPointerCapture?.(e.pointerId)});
 el.addEventListener('pointermove',e=>{
  if(!pointer||pointer.id!==e.pointerId)return;
  state.chemAngle.y+=(e.clientX-pointer.x)*.013;
  state.chemAngle.x+=(e.clientY-pointer.y)*.013;
  pointer.x=e.clientX;pointer.y=e.clientY;
  chemSVGRefresh();
 });
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,()=>pointer=null);
 el.addEventListener('wheel',e=>{e.preventDefault();state.chemAngle.zoom=Math.max(.6,Math.min(1.9,(state.chemAngle.zoom||1)+(e.deltaY<0?.1:-.1)));chemSVGRefresh()},{passive:false});
}
const chemBindSharedOriginal=chemBindShared;
chemBindShared=function(){chemBindSharedOriginal();document.getElementById('chemResetView')?.addEventListener('click',chemSVGRefresh)};
const chemSetModelOriginal=chemSetModel;
chemSetModel=function(model,label){chemSetModelOriginal(model,label);chemSVGRefresh()};
const chemMountOriginalVisible=chemMount;
chemMount=function(){chemMountOriginalVisible();if(chemRAF){cancelAnimationFrame(chemRAF);chemRAF=0}};
/* الربط على مستوى المستند يحافظ على حركة اللمس حتى لو تبدل محتوى SVG أثناء التدوير. */
let chemSVGActivePointer=null;
document.addEventListener('pointerdown',e=>{
 const el=e.target?.closest?.('#chemSVGWrap');if(!el)return;
 chemSVGActivePointer={id:e.pointerId,x:e.clientX,y:e.clientY,el};
 try{el.setPointerCapture(e.pointerId)}catch{}
},true);
document.addEventListener('pointermove',e=>{
 if(!chemSVGActivePointer||e.pointerId!==chemSVGActivePointer.id)return;
 const p=chemSVGActivePointer,dx=e.clientX-p.x,dy=e.clientY-p.y;
 if(dx===0&&dy===0)return;
 state.chemAngle.y+=dx*.013;state.chemAngle.x+=dy*.013;
 p.x=e.clientX;p.y=e.clientY;chemSVGRefresh();
},true);
for(const typ of ['pointerup','pointercancel'])document.addEventListener(typ,e=>{if(e.pointerId===chemSVGActivePointer?.id)chemSVGActivePointer=null},true);
document.addEventListener('wheel',e=>{if(!e.target?.closest?.('#chemSVGWrap'))return;e.preventDefault();state.chemAngle.zoom=Math.max(.6,Math.min(1.9,(state.chemAngle.zoom||1)+(e.deltaY<0?.1:-.1)));chemSVGRefresh()},{capture:true,passive:false});
/* جلسة WebXR الأصلية عند دعمها، وعرض مباشر فوق كاميرا Safari على iOS عند عدم دعمها. */
const nativeAtomAR = startAtomAR;
const nativeChemAR = chemStartAR;
let cameraFeaturePromise=null;
function ensureCameraFeature(){return Promise.resolve(window.ChemCamera)}
function atomCamSVG(){
 const p=state.protons,n=state.neutrons,e=state.electrons,x=atomIdentity();
 let orbit='',dots='',cloud='';const shells=electronShells(e),sizes=[67,98,129,155];
 shells.forEach((count,i)=>{
 const radius=sizes[i]||160; orbit+=`<ellipse cx="180" cy="167" rx="${radius}" ry="${Math.max(14,radius*.32)}" transform="rotate(${i%2?56:-30} 180 167)" fill="none" stroke="#d8f0ed" stroke-opacity=".2" stroke-width="1.5" stroke-dasharray="4 6"/>`;
 cloud+=`<ellipse class="cam-cloud" cx="180" cy="167" rx="${radius}" ry="${Math.max(13,radius*.36)}" transform="rotate(${i%2?56:-30} 180 167)" fill="#8ce7e2" opacity=".13"/>`;
 for(let k=0;k<count;k++){const theta=k*2*Math.PI/count,xx=180+radius*Math.cos(theta),yy=167+radius*.32*Math.sin(theta);
 dots+=`<circle cx="${xx.toFixed(2)}" cy="${yy.toFixed(2)}" r="5.2" fill="#f8ffff" stroke="#7ad7d0" stroke-width="1.2"/>`;
 }});
 const samples=Math.min(28,p+n),balls=Array.from({length:samples},(_,i)=>{
  const theta=i*2.399,rad=Math.sqrt((i+.35)/samples)*23;
  return `<circle cx="${(180+Math.cos(theta)*rad).toFixed(1)}" cy="${(167+Math.sin(theta)*rad).toFixed(1)}" r="9.4" fill="${i<p?'#e6a36c':'#a5c7d7'}" stroke="rgba(255,255,255,.28)"/>`;
 }).join('');
 return `<svg viewBox="0 0 360 330" role="img" aria-label="تمثيل مبسط لنواة العنصر ${x.name} وسحابة إلكترونية احتمالية"><defs><radialGradient id="ar-nuc" cx="30%" cy="25%"><stop stop-color="#e6d6a4"/><stop offset="1" stop-color="#bd9540"/></radialGradient></defs>${cloud}${orbit}<g class="cam-shell-dots">${dots}</g><g class="cam-nucleus"><circle cx="180" cy="167" r="37" fill="url(#ar-nuc)" opacity=".66"/>${balls}<text x="180" y="173" fill="#051f27" font-size="16" font-weight="700" text-anchor="middle">${x.symbol}</text></g><text x="180" y="308" fill="#fff" font-size="14" text-anchor="middle">${x.symbol} · Z ${x.z} · A ${x.a} · شحنة ${x.sign}</text><text x="180" y="326" fill="#c9f4ec" font-size="9.5" text-anchor="middle">النقاط الإلكترونية رمز للسحابة الاحتمالية وليست مسارات فعلية</text></svg>`;
}
/* عارض ثلاثي الأبعاد شفاف فوق فيديو الكاميرا للأجهزة غير الداعمة لـ WebXR. */
function cameraBuild3D(kind,modelKey){return (canvas,getView)=>{
 const sys=kind==='atom'?atomMakeGL(canvas):chemCreateGL(canvas),gl=sys.gl;
 let raf=0,alive=true;
 function paint(t){if(!alive)return;const r=canvas.getBoundingClientRect(),d=Math.min(1.6,devicePixelRatio||1),w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const v=getView(),turnY=v.ry*Math.PI/180,turnX=v.rx*Math.PI/180;
  if(kind==='atom'){
   const model=atomMM(atomRY(turnY),atomMM(atomRX(turnX),atomSc(.82*v.scale,.82*v.scale,.82*v.scale)));
   atomDrawScene(sys,atomPerspective(Math.PI/3,w/h,.01,60),atomTr(0,0,-5.0),model,t);
  }else{
   const key=modelKey(t),m=CHEM_MODELS[key]||CHEM_MODELS.H2O,wide=m.atoms.length>8||key.endsWith('Before')||key.endsWith('After');
   const size=(wide?.85:1)*v.scale,model=chemMm(chemRy(turnY),chemMm(chemRx(turnX),chemSc(size,size,size)));
   chemDrawMolecule(sys,chemPerspective(Math.PI/3,w/h,.01,100),chemTr(0,0,wide?-10:-5.2),model,key);
  }
  raf=requestAnimationFrame(paint);
 }
 raf=requestAnimationFrame(paint);
 return ()=>{alive=false;cancelAnimationFrame(raf);try{gl.getExtension('WEBGL_lose_context')?.loseContext()}catch{}};
}}
/* بديل بمنظور ثلاثي الأبعاد متغيّر عند غياب WebGL، بدلاً من إمالة رسمة SVG مسطحة. */
function cameraChemPerspectiveFallback(modelKey){return (canvas,getView)=>{
 const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return null;let active=true,raf=0,lastTime=0;
 function draw(t){if(!active)return;raf=requestAnimationFrame(draw);if(t-lastTime<30)return;lastTime=t;
  const box=canvas.getBoundingClientRect(),d=Math.min(1.5,devicePixelRatio||1),w=Math.max(1,Math.round(box.width*d)),h=Math.max(1,Math.round(box.height*d));if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}ctx.clearRect(0,0,w,h);
  const key=modelKey(t),m=CHEM_MODELS[key]||CHEM_MODELS.H2O,wide=m.atoms.length>8||key.endsWith('Before')||key.endsWith('After'),v=getView();
  const ay=v.ry*Math.PI/180,ax=v.rx*Math.PI/180,cy=Math.cos(ay),sy=Math.sin(ay),cx=Math.cos(ax),sx=Math.sin(ax),base=Math.min(w/(wide?7.2:4.6),h/(wide?6.1:4.5))*v.scale;
  const projected=m.atoms.map(([el,x,y,z])=>{const px=x*cy+z*sy,pz=-x*sy+z*cy,py=y*cx-pz*sx,depth=y*sx+pz*cx,persp=(wide?9:5)/((wide?9:5)-depth);return {el,x:w/2+px*base*persp,y:h/2-py*base*persp,z:depth,r:({H:.27,C:.43,N:.44,O:.43,Na:.3,Cl:.45}[el]||.42)*base*persp}});
  ctx.lineCap='round';for(const [i,j,count] of m.bonds){const a=projected[i],b=projected[j];if(!a||!b)continue;const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;for(let k=0;k<count;k++){const off=(k-(count-1)/2)*Math.max(4,base*.13),nx=-dy/len*off,ny=dx/len*off;ctx.beginPath();ctx.lineWidth=Math.max(3,base*.09);ctx.strokeStyle='#4a5d69';ctx.moveTo(a.x+nx,a.y+ny);ctx.lineTo(b.x+nx,b.y+ny);ctx.stroke();ctx.beginPath();ctx.lineWidth=Math.max(2,base*.055);ctx.strokeStyle='#dce7ee';ctx.moveTo(a.x+nx-1,a.y+ny-1);ctx.lineTo(b.x+nx-1,b.y+ny-1);ctx.stroke()}}
  projected.slice().sort((a,b)=>a.z-b.z).forEach(p=>{const rgb=(CHEM_COLORS[p.el]||[.6,.78,.7]).map(x=>Math.round(x*255)),r=Math.max(2,p.r);const bright=rgb.map(x=>Math.round(x+(255-x)*.60)),dark=rgb.map(x=>Math.round(x*.38));const grad=ctx.createRadialGradient(p.x-r*.34,p.y-r*.37,Math.max(1,r*.02),p.x,p.y,r);grad.addColorStop(0,`rgb(${bright.join(',')})`);grad.addColorStop(.31,`rgb(${rgb.join(',')})`);grad.addColorStop(1,`rgb(${dark.join(',')})`);ctx.fillStyle=grad;ctx.beginPath();ctx.arc(p.x,p.y,r,0,2*Math.PI);ctx.fill();ctx.lineWidth=Math.max(.5,d*.7);ctx.strokeStyle='rgba(255,255,255,.16)';ctx.stroke()});
 }
 raf=requestAnimationFrame(draw);return ()=>{active=false;cancelAnimationFrame(raf)};
}}
function camOptionsAtom(){return {
 title:'بناء الذرة', subtitle:'النيوترونات والبروتونات بالنواة · الإلكترونات سحابة احتمالية',
 render:atomCamSVG,
 mount3D:cameraBuild3D('atom'),
 info:()=>{const x=atomIdentity();return `${x.name} (${x.symbol}) · Z=${x.z} · A=${x.a} · شحنة ${x.sign}`},
 units:[{key:'protons',label:'بروتون'},{key:'neutrons',label:'نيوترون'},{key:'electrons',label:'إلكترون'}],
 getValue:key=>state[key],
 change:(key,step)=>{state[key]=Math.max(key==='protons'?1:0,Math.min(key==='protons'?20:key==='electrons'?20:30,state[key]+step));syncAtomUI();soundParticle(key,step>0?'plus':'minus')},
 nativeXR:()=>nativeAtomAR(),
 nativePossible:()=>!!(atomGL && window.navigator.xr && window.isSecureContext)
 }}
function camOptionsChem(){
 const isReaction=!!document.getElementById('reactionSelect');
 const isIonic=!isReaction&&!!document.getElementById('transferBtn');
 const isCovalent=!isReaction&&!isIonic;
 const modelKey=()=>isReaction?rxSpec().models[(state.rxStage||0)===0?0:1]:isIonic?(state.ionicDone?'NaCl':'saltBefore'):(state.covalentModel||'H2');
 const modelAtTime=t=>isReaction&&state.rxStage===1?rxSpec().models[Math.floor(t/2400)%2]:modelKey();
 const cameraSVG=k=>chemSVGMarkup(k).replace(/<rect width="600" height="\d+" fill="url\(#chemBg\)"\/>/,'');
 const stageInfo=()=>isReaction?['المتفاعلات · نموذج لمعادلة موزونة','تغيّر الروابط · تصور تعليمي لا تصوير فعلي','النواتج · الذرات محفوظة'][state.rxStage||0]:isIonic?(state.ionicDone?'أيونات متجاذبة داخل شبكة بلورية':'انتقال إلكترون تكافؤ من Na إلى Cl'):'الإلكترونات المشتركة تتركز بين النوى، ولا تدور على قضبان';
 return {
 title:document.getElementById('panelTitle')?.textContent||'الروابط الكيميائية',
 subtitle:'تجربة توضيحية تفاعلية فوق صورة الكاميرا',
 render:()=>{
  if(isReaction&&state.rxStage===1){const [before,after]=rxSpec().models;return `<div class="cam-reaction-transition"><div class="cam-reaction-before">${cameraSVG(before)}</div><div class="cam-reaction-after">${cameraSVG(after)}</div></div>`;}
  return cameraSVG(modelKey());
 },
 mount3D:cameraBuild3D('chem',modelAtTime),
 mount2D:cameraChemPerspectiveFallback(modelAtTime),
 info:()=>stageInfo(),
 caption:()=>isReaction?['المتفاعلات','تُكسر روابط وتُنشأ روابط جديدة · تبسيط بصري','النواتج'][state.rxStage||0]:isIonic?(state.ionicDone?'شبكة بلورية من أيونات Na⁺ وCl⁻':'انتقال إلكترون مستوى الطاقة الخارجي من الصوديوم إلى الكلور'):(CHEM_MODELS[modelKey()]?.formula||''),
 actions:()=>isReaction?[['0','المتفاعلات'],['1','تغيّر الروابط'],['2','النواتج']].map(([key,label])=>({key,label,selected:String(state.rxStage||0)===key})):
 isIonic?[{key:'transfer',label:state.ionicDone?'إعادة انتقال الإلكترون':'نقل إلكترون مستوى الطاقة الخارجي',selected:!!state.ionicDone}]:
 ['H2','O2','N2','H2O','CH4','CO2'].map(key=>({key,label:CHEM_MODELS[key].name,selected:(state.covalentModel||'H2')===key})),
 selectAction:key=>{if(isReaction){state.rxStage=Math.max(0,Math.min(2,Number(key)));openPanel('reaction')}
 else if(isIonic){state.ionicDone=!state.ionicDone;openPanel('ionic')}
 else if(CHEM_MODELS[key]){state.covalentModel=key;openPanel('covalent')}},
 nativeXR:()=>nativeChemAR(),
 nativePossible:()=>!!(chemGPU&&!chemGPU.fallback&&window.navigator.xr&&window.isSecureContext)
 };
}
function openCameraPresentation(kind){
 try{const mode=window.ChemCamera; if(!mode?.open)throw Error('وحدة الكاميرا غير جاهزة');
 return mode.open(kind==='atom'?camOptionsAtom():camOptionsChem())}
 catch(err){showToast('الكاميرا',err?.message||'تعذر فتح العرض',4500)}
}
function openARDirect(kind){
 const isAppleMobile=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(/Macintosh/i.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
 const ready=kind==='atom'?!!atomGL:!!(chemGPU&&!chemGPU.fallback);
 if(!isAppleMobile&&ready&&window.isSecureContext&&navigator.xr?.requestSession){
  // الطلب الأصلي يبدأ مباشرة من ضغطة الطالب دون نافذة خيارات وسيطة.
  const native=kind==='atom'?nativeAtomAR:nativeChemAR;
  try{return Promise.resolve(native(true)).then(started=>started?true:openCameraPresentation(kind)).catch(()=>openCameraPresentation(kind))}
  catch{return openCameraPresentation(kind)}
 }
 return openCameraPresentation(kind);
}
startAtomAR=function(){return openARDirect('atom')};
chemStartAR=function(){return openARDirect('chem')};

/* يجعل نافذة كل نشاط بمحاذاة شريط الأقسام السفلي، مهما اختلف عرض الجهاز وارتفاعه. */
function syncBottomDockGeometry(){
 const dock=document.querySelector('.bottom-nav');
 if(!dock)return;
 const box=dock.getBoundingClientRect(),width=document.documentElement.clientWidth||innerWidth;
 const gap=Math.max(8,Math.min(14,innerHeight*.015));
 const reserved=Math.ceil(Math.max(0,innerHeight-box.top)+gap);
 const root=document.documentElement.style;
 root.setProperty('--dock-reserved',reserved+'px');
 root.setProperty('--dock-left',Math.max(0,Math.round(box.left))+'px');
 root.setProperty('--dock-right',Math.max(0,Math.round(width-box.right))+'px');
}
let dockMeasureFrame=0;
function scheduleBottomDockMeasure(){if(dockMeasureFrame)return;dockMeasureFrame=requestAnimationFrame(()=>{dockMeasureFrame=0;syncBottomDockGeometry()})}
scheduleBottomDockMeasure();
window.addEventListener('resize',scheduleBottomDockMeasure,{passive:true});
window.visualViewport?.addEventListener('resize',scheduleBottomDockMeasure,{passive:true});
if(document.fonts?.ready)document.fonts.ready.then(scheduleBottomDockMeasure);
if(typeof ResizeObserver!=='undefined')new ResizeObserver(scheduleBottomDockMeasure).observe(document.querySelector('.bottom-nav'));
