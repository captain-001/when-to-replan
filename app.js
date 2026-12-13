'use strict';
const $ = sel => document.querySelector(sel);
const icon = name => window.replayIcons[name];
document.querySelectorAll('[data-icon]').forEach(el => el.outerHTML = icon(el.dataset.icon));
if (window.project.authors.length) {
  $('#authors').textContent = project.authors.join('   ·   ');
  $('#authors').hidden = false;
}
for (const id of ['code','report']) {
  if (project[id] && !/^(javascript|data):/i.test(project[id])) {
    const a = $('#'+id);
    a.href = project[id];
    a.hidden = false;
  }
}
const cases = [
  ['s44_native_vs_refresh11','A rescued placement','Native','Refresh at 11',false,true,
   'Both runs lift the bowl. With a refresh at step 11, the robot places it on the plate by step 79. The native run times out.'],
  ['s30_native_vs_refresh11','A missed grasp','Native','Refresh at 11',true,false,
   'The same early refresh disrupts the grasp in S30. The bowl rises just 0.6 cm, compared with 10.3 cm in the successful native run.'],
  ['s30_native_vs_refresh17','A late recovery','Native','Refresh at 17',true,true,
   'Waiting six more steps before refreshing restores the grasp in S30. The robot finishes at step 279 of 280. The native run finishes at step 112.'],
  ['s44_refresh11_vs_fixed13','Vision vs. the clock','RGB at 11','Fixed13',true,false,
   'In S44 the visual trigger refreshes one step after the shift and succeeds. The clock refreshes just two steps later and misses the placement.']
];
const choices = $('#choices'), v = $('video'), player = $('#player'), seek = $('#seek'), overlay = $('.overlay');
let selected=0, auto=false, speed=1;
const local = path => window.embeddedFiles?.[path] || path;
// Local file links can open directly in a tab instead of triggering a download.
if (location.protocol==='file:' && !window.embeddedFiles) {
  $('#original').lastChild.textContent=' Open annotated replay';
  document.querySelectorAll('a[download]').forEach(a=>{
    a.removeAttribute('download');
    a.target='_blank'; a.rel='noopener';
  });
}
const time = sec => '0:' + Math.floor(sec).toString().padStart(2,'0');
function showTime() {
  const duration = v.duration || 14, t = v.currentTime || 0;
  seek.max=duration;
  seek.value=t;
  seek.style.setProperty('--p',100*t/duration+'%');
  $('#stamp').textContent=time(t)+' / '+time(Math.round(duration));
  seek.setAttribute('aria-valuetext',t.toFixed(2)+' seconds of '+duration+' seconds');
}
function sync() {
  const playing = !v.paused && !v.ended;
  player.classList.toggle('playing',playing);
  const label=playing?'Pause':v.ended?'Replay':'Play';
  $('#toggle').innerHTML=icon(playing?'Pause':v.ended?'RotateCcw':'Play');
  $('#toggle').setAttribute('aria-label',label);
  overlay.setAttribute('aria-label',label);
  overlay.firstElementChild.innerHTML=icon(v.ended?'RotateCcw':'Play');
  $('#all').innerHTML=icon(auto?'Square':'ListVideo')+(auto?' Stop all':' Play all');
  [...choices.children].forEach((el,i)=>{
    el.setAttribute('aria-pressed',i===selected);
    el.lastElementChild.innerHTML=icon(i===selected && playing?'AudioLines':i===selected?'CirclePlay':'Play');
  });
}
function play(){
  v.playbackRate=speed;
  v.play().catch(err=>{if(err.name!=='AbortError'){auto=false;sync();if(err.name!=='NotAllowedError')$('#problem').hidden=false}});
}
function loadCase(index,start=false) {
  selected=index;
  const [slug,title,a,b,passA,passB,info]=cases[index];
  const file='mech_'+slug;
  v.pause();
  $('#problem').hidden=true;
  v.poster=local('assets/'+file+'.png');
  v.src=local('videos/'+file+'.mp4');
  v.setAttribute('aria-label',title+'. Left, '+a+'. Right, '+b+'.');
  $('#leftName').textContent=a;
  $('#rightName').textContent=b;
  $('#explain').textContent=info;
  $('#outcome').innerHTML=[[a,passA],[b,passB]].map(([name,pass])=>
    '<span class="'+(pass?'ok':'miss')+'">'+icon(pass?'Check':'X')+name+' · '+(pass?'Success':'Failure')+'</span>').join('');
  $('#original').href=$('#fallback').href=v.src;
  if($('#original').hasAttribute('download'))$('#original').download=file+'.mp4';
  showTime();
  sync();
  if(start)play();
}
function toggle(){if(v.paused || v.ended)play();else v.pause()}
cases.forEach(([slug,title,a,b],i)=>{
  const btn=document.createElement('button');
  btn.className='choice';
  btn.innerHTML='<span class="n">0'+(i+1)+'</span><span><strong>'+title+'</strong><small>'+slug.slice(0,3).toUpperCase()+' &nbsp;·&nbsp; '+a+' vs. '+b+'</small></span><span class="status"></span>';
  btn.onclick=()=>{
    auto=false;
    if(i===selected){toggle();sync()}else loadCase(i,true);
    if(matchMedia('(max-width:800px)').matches && player.getBoundingClientRect().top<0)player.scrollIntoView({block:'start'});
  };
  choices.append(btn);
});
$('#all').onclick=()=>{
  if(auto){auto=false;v.pause();sync();return}
  auto=true;loadCase(0,true);
  if(player.getBoundingClientRect().top<0)player.scrollIntoView({block:'start'});
};
v.addEventListener('ended',()=>{
  if(auto && selected<cases.length-1)loadCase(selected+1,true);
  else {auto=false;sync();showTime()}
});
v.addEventListener('error',()=>{$('#problem').hidden=false;auto=false;sync()});
['pause','play','playing'].forEach(type=>v.addEventListener(type,sync));
['timeupdate','loadedmetadata','seeked'].forEach(type=>v.addEventListener(type,showTime));
$('#toggle').onclick=overlay.onclick=toggle;
$('#annotations').onclick=()=>{
  const show=player.classList.toggle('annotated');
  $('#annotations').setAttribute('aria-pressed',show);
  $('#annotations').title=(show?'Hide':'Show')+' original step labels';
  $('#annotations').setAttribute('aria-label',$('#annotations').title);
};
seek.oninput=()=>{v.currentTime=Number(seek.value);showTime()};
$('#speed').onclick=()=>{
  const rates=[1,1.5,2,0.5,0.75];
  speed=rates[(rates.indexOf(speed)+1)%rates.length];
  v.playbackRate=speed;$('#speed').textContent=speed+'×';
};
$('#expand').onclick=async()=>{
  if(document.fullscreenElement){await document.exitFullscreen();return}
  if(!player.classList.contains('max') && player.requestFullscreen){
    try{await player.requestFullscreen();return}catch{}
  }
  player.classList.toggle('max');
  document.body.style.overflow=player.classList.contains('max')?'hidden':'';
  resizeIcon();
};
function resizeIcon(){
  const full=!!document.fullscreenElement || player.classList.contains('max');
  $('#expand').innerHTML=icon(full?'Minimize':'Maximize');
  $('#expand').title=full?'Exit full screen':'Full screen';
  $('#expand').setAttribute('aria-label',$('#expand').title);
}
document.addEventListener('fullscreenchange',resizeIcon);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && player.classList.contains('max'))$('#expand').click();
  if(e.target!==document.body && e.target!==overlay)return;
  if(player.getBoundingClientRect().bottom<60)return;
  if(e.code==='Space' && e.target===document.body){e.preventDefault();toggle()}
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();v.currentTime+=e.key==='ArrowLeft'?-1:1}
});
loadCase(0);
const matrix=$('#matrix');
matrix.innerHTML='<span></span>'+Array.from({length:10},(_,i)=>'<span>S'+(i+5)+'</span>').join('');
for(const [key,label] of [['early','Early'],['late','Late'],['zero','No shift']]){
  const heading=document.createElement('span');
  heading.textContent=label;
  heading.className='rowname';
  matrix.append(heading);
  for(let s=5;s<=14;s++){
    const [rgb,clock]=window.trialPairs[key][s-5];
    const btn=document.createElement('button');
    const result=(r)=> r[0]?'succeeded at step '+r[0]:'failed';
    const summary='S'+s+' · '+label+' — RGB '+(rgb[1]?'refreshed at step '+rgb[1]:'kept the plan')+' and '+result(rgb)+'. Fixed13 refreshed at step 13 and '+result(clock)+'.';
    btn.className=rgb[0]?(clock[0]?'both':'rgb'):(clock[0]?'fixed':'neither');
    btn.textContent=({both:'✓',rgb:'R',fixed:'F',neither:'×'})[btn.className];
    btn.title=summary;
    btn.setAttribute('aria-label',summary);
    btn.setAttribute('aria-pressed','false');
    btn.onclick=()=>{
      matrix.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
      btn.setAttribute('aria-pressed','true');
      $('#detail').textContent=summary;
    };
    matrix.append(btn);
  }
}
