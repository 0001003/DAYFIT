'use strict';
const $=id=>document.getElementById(id);
const cityInfo={'서울':['seoul','01','전통과 현대가 만나는 도시'],'부산':['busan','02','바다와 함께 쉬어가는 하루'],'대전':['daejeon','03','과학과 여유가 공존하는 곳']};
const money=n=>Number(n).toLocaleString('ko-KR')+'원';
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
const tags=['자연','바다','산책','전시','문화','맛집','카페','체험','쇼핑','휴식'];
let result=null,submitted=null,active=0,busy=false,requestId=0;
const preview=location.protocol==='file:'||document.documentElement.dataset.preview==='true';
for(let n=5;n<=14;n++){$('hours').append(new Option(n+'시간',n));}$('hours').value='10';
for(const t of tags){let b=el('button','tag',t);b.type='button';b.setAttribute('aria-pressed','false');b.onclick=()=>{b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');markStale();};$('tags').append(b);}
function assetFor(f){return 'assets/'+f+'.webp';}
function changeCity(city){$('city').value=city;let [f,i,d]=cityInfo[city];$('hero-photo').style.backgroundImage=`url('${assetFor(f)}')`;$('hero-city').textContent=i+' / '+city;$('hero-desc').textContent=d;document.querySelectorAll('.city-card').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.city===city)));}
$('city').addEventListener('change',()=>changeCity($('city').value));document.querySelectorAll('.city-card').forEach(b=>b.onclick=()=>{changeCity(b.dataset.city);markStale();$('planner').scrollIntoView({behavior:'smooth'});$('city').focus({preventScroll:true});});changeCity('서울');
function toggleTheme(){let dark=document.body.classList.toggle('dark');$('theme').setAttribute('aria-pressed',String(dark));$('result-theme').setAttribute('aria-pressed',String(dark));} $('theme').onclick=toggleTheme;$('result-theme').onclick=toggleTheme;
function status(msg,error=false){$('status').textContent=msg;$('status').classList.toggle('error',error);}
if(preview)status('체험용 미리보기 · 실제 AI 추천이 아닙니다.');else status('교육용 가상 데이터로 실행합니다. 외부 AI는 선택 및 서버 설정 시 사용합니다.');
function markStale(){if(result&&!busy)status('조건이 변경되었습니다. 아래 결과는 이전에 생성한 여행입니다. 다시 생성하면 새 조건이 반영됩니다.');}
$('form').addEventListener('input',markStale);
function resultStatus(msg,error=false){$('result-status').textContent=msg;$('result-status').classList.toggle('error',error);$('result-status').hidden=!msg;}
function showResults(p){
 for(const id of ['home','planner','cities','about'])$(id).hidden=true;
 $('results').hidden=false; $('result-city').textContent=p.city+' · 나만의 여행';
 $('result-hero').style.backgroundImage=`linear-gradient(90deg,rgba(12,28,24,.78),rgba(12,24,23,.14)),url('${assetFor(cityInfo[p.city][0])}')`;
 const summary=`${p.city} · ${money(p.budget)} · ${p.count}곳 · 최대 ${p.max_hours}시간`;
 $('result-meta').textContent=summary;$('result-context').textContent=summary;
 $('plans').replaceChildren();$('detail').hidden=true;$('warning').textContent='';$('logs').replaceChildren();$('log-panel').hidden=true;
 window.scrollTo({top:0,behavior:'instant'});$('result-status').focus({preventScroll:true});
}
function backHome(e){if(e)e.preventDefault();requestId++;busy=false;$('submit').disabled=false;for(const id of ['home','planner','cities','about'])$(id).hidden=false;$('results').hidden=true;status(preview?'체험용 미리보기 · 실제 AI 추천이 아닙니다.':'조건을 다시 설정해 주세요.');$('planner').scrollIntoView({behavior:'instant'});$('city').focus({preventScroll:true});}
$('back').onclick=backHome;$('result-home').onclick=backHome;
document.querySelector('footer a[href="#home"]').onclick=e=>{if(!$('results').hidden)backHome(e);};
document.querySelector('footer a:last-child').onclick=e=>{if(!$('results').hidden){e.preventDefault();window.scrollTo({top:0,behavior:'smooth'});}};
// Standalone preview only: explicitly illustrative values, not a real recommendation or agent run.
function sampleResult(p){
 const templates=[['예시 점심 식사','맛집','점심 식사'],['예시 문화 공간','전시','관광지'],['예시 실내 체험','체험','놀거리·체험'],['예시 카페','카페','카페·휴식'],['예시 전시 공간','전시','추가 관광'],['예시 저녁 식사','맛집','저녁 식사']];
 const rows=[...templates.slice(0,p.count-1),templates[5]];
 const mins=Math.min(60,Math.floor((p.max_hours*60-30*(p.count-1))/p.count));
 const time=n=>String(Math.floor(n/60)%24).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
 const plans=[['1안 · 평점 우선',p.allow_over?1.03:1,4.7],['2안 · 균형형',.95,4.4],['3안 · 절약형',.72,4.1]].map(([alternative,ratio,rating],i)=>{
  let total=Math.round(p.budget*ratio),base=Math.floor(total/p.count);let cursor=720;
  let spots=rows.map(([name,category],j)=>({name:p.city+' '+name+' '+(i+1),category,tags:'예시',cost:j===p.count-1?total-base*(p.count-1):base}));
  let schedule=spots.map((spot,j)=>{let start=cursor;cursor+=mins+30;return {'순서':j+1,'일정':rows[j][2],'시간':time(start)+'–'+time(start+mins),'장소':spot.name,'권역':p.city,'예상비용':spot.cost,'데이터':'체험용 가상 예시'};});
  return {alternative,rating,total_cost:total,total_hours:Math.round((mins*p.count+30*(p.count-1))/6)/10,spots,schedule,evidence:[]};
 });
 return {plans,docs:[],log:[],agent_mode:'AI 미실행 · 화면 체험용',data_warning:'체험용 예시 데이터입니다. 실제 AI 추천 또는 RAG 검색 결과가 아닙니다. 도시·예산·시간·방문 장소 수만 예시 화면에 반영되며 취향과 세부 조건은 실제로 분석하지 않습니다.'};
}
$('form').addEventListener('submit',async e=>{e.preventDefault();if(busy)return;
const p={city:$('city').value,budget:Number($('budget').value),count:Number($('count').value),max_hours:Number($('hours').value),preferences:[...document.querySelectorAll('.tag[aria-pressed=true]')].map(n=>n.textContent).concat($('preferences').value).filter(Boolean).join(' '),exclude:$('exclude').value,indoor_only:$('indoor').checked,allow_over:$('over').checked,use_llm:$('llm').checked};
const id=++requestId;busy=true;$('submit').disabled=true;result=null;submitted=p;active=0;showResults(p);resultStatus(preview?'체험용 예시 일정을 준비합니다.':'조건을 분석하고 여행 조합을 비교하고 있어요…');
try{let data;if(preview){data=sampleResult(p);}else{let r=await fetch('/api/plan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)});data=await r.json();if(!r.ok)throw Error(data.error||'추천을 생성하지 못했습니다.');}if(id!==requestId)return;result=data;render();resultStatus(preview?'체험용 결과 · 실제 AI 추천이 아닙니다.':(data.complete===false?'추천이 완료되지 않았습니다. 실행 기록을 확인해 주세요.':'추천 생성이 완료되었습니다.'));}catch(err){if(id!==requestId)return;resultStatus('일정을 생성하지 못했습니다. '+err.message+' 조건 다시 설정 버튼으로 돌아갈 수 있습니다.',true);}finally{if(id===requestId){busy=false;$('submit').disabled=false;}}});
function render(){const {plans,docs,log,agent_mode,data_warning}=result;$('results').hidden=false;$('log-panel').hidden=preview;$('result-context').textContent=`${submitted.city} · ${money(submitted.budget)} · ${submitted.count}곳 · 최대 ${submitted.max_hours}시간`;$('warning').textContent=[data_warning,plans.length===0?'조건에 맞는 일정이 없습니다. 예산, 시간, 실내 조건 또는 제외 키워드를 조정해 주세요.':plans.length<3?`조건에 맞는 ${plans.length}개 대안만 찾았습니다.`:'','가격·평점·장소는 예시 또는 가상 데이터입니다.'].filter(Boolean).join('\n');$('plans').replaceChildren();let max=Math.max(submitted.budget,...plans.map(p=>p.total_cost),1);
plans.forEach((p,i)=>{let b=el('button','plan');b.type='button';b.setAttribute('aria-pressed',String(i===active));b.append(el('span','',p.alternative),el('strong','',money(p.total_cost)),el('small','',`평균 평점 ${p.rating} · ${p.total_hours}시간 · ${p.spots.length}곳`));let bar=el('div','meter'),fill=el('i'),marker=el('b');fill.style.width=p.total_cost/max*100+'%';marker.style.left=submitted.budget/max*100+'%';bar.append(fill,marker);b.append(bar,el('small','',p.total_cost>submitted.budget?`예산 ${money(p.total_cost-submitted.budget)} 초과`:`예산 ${money(submitted.budget-p.total_cost)} 절약`));b.onclick=()=>{active=i;render();};$('plans').append(b);});$('detail').hidden=!plans.length;if(plans.length)renderDetail(plans[active],docs);
$('logs').replaceChildren(el('p','',agent_mode||'실행 모드 정보 없음'));for(const l of log){let row=el('div','log-row');row.append(el('strong','',`${l['단계']}단계 · ${l['도구']}`),el('div','',l['판단']),el('small','caption',l['관찰']));$('logs').append(row);}if(!log.length)$('logs').append(el('p','caption','실행 기록 없음'));}
function renderDetail(p,docs){let route=$('route'),timeline=$('timeline');route.replaceChildren(el('h3','','추천 방문 순서'),el('p','caption','개념적 동선 · 실제 지도 또는 이동 거리 아님'));timeline.replaceChildren();let line=el('div','route-line');route.append(line);
for(const row of p.schedule){let b=el('button','route-stop');b.type='button';b.append(el('b','',String(row['순서']).padStart(2,'0')),el('span','',row['장소']),el('div','caption',row['시간']));b.onclick=()=>{let target=document.getElementById('stop-'+row['순서']);target.scrollIntoView({behavior:'smooth',block:'center'});target.focus({preventScroll:true});};line.append(b);let item=el('div','timeline-item');item.id='stop-'+row['순서'];item.tabIndex=-1;let left=el('div');left.append(el('small','',row['시간']+' · '+row['일정']),el('p','',row['장소']),el('small','',`${row['권역']} · ${row['데이터']}`));item.append(left,el('strong','',money(row['예상비용'])));timeline.append(item);}
let cost=p.total_cost,diff=submitted.budget-cost;$('budget-summary').replaceChildren(el('p','caption','목표 예산 '+money(submitted.budget)),el('h3','',money(cost)),el('p','',`${diff>=0?'잔여 예산':'초과 금액'} ${money(Math.abs(diff))} · 예산 사용률 ${Math.round(cost/submitted.budget*100)}%`));
const amounts={};for(const s of p.spots){let cat=s.category==='맛집'?'식사':s.category==='카페'?'카페·휴식':s.category==='놀거리'||s.category==='체험'||(['관광','전시'].includes(s.category)&&['체험','놀거리','산책','공원','놀이','자연'].some(k=>String(s.tags).includes(k)))?'놀거리·체험':'관광·전시';amounts[cat]=(amounts[cat]||0)+Number(s.cost);}
let colors=['#476c5d','#99ad94','#c6a77a','#6d8eb5'];let sum=Object.values(amounts).reduce((a,b)=>a+b,0),pos=0,segments=[];$('legend').replaceChildren();Object.entries(amounts).forEach(([cat,n],i)=>{let end=pos+(sum?100*n/sum:0);segments.push(`${colors[i%4]} ${pos}% ${end}%`);pos=end;let row=el('div','legend-row'),dot=el('span','swatch');dot.style.background=colors[i%4];row.append(dot,el('span','',cat),el('b','',money(n)+` · ${sum?Math.round(n/sum*100):0}%`));$('legend').append(row);});$('donut').style.background=sum>0?`conic-gradient(${segments.join(',')})`:'var(--line)';$('donut').replaceChildren(el('div','',money(cost)));$('donut').setAttribute('aria-label','항목별 예상 지출은 아래 목록 참조');
const checks=$('checks');checks.replaceChildren();if(p.checks){for(const [key,value] of Object.entries(p.checks))checks.append(el('p','', (value?'충족 · ':'미충족 · ')+key));}else checks.append(el('p','caption','미리보기에서는 실제 검증을 하지 않습니다.'));
const evidence=$('evidence');evidence.replaceChildren(el('p','caption','선택한 일정의 장소명과 문서 내용이 직접 일치한 근거'));if(p.evidence?.length){for(const d of p.evidence)evidence.append(el('div','log-row',`${d.place} · ${d.source} · ${d.page}\n${d.text}\n${d.application||''}`));}else evidence.append(el('p','','직접 일치 근거 없음'));evidence.append(el('p','caption','검색된 지역 참고 문서'));for(const d of docs)evidence.append(el('div','log-row',`${d.source} · ${d.page}\n${d.text}`));if(!docs.length)evidence.append(el('p','','검색 결과 없음'));
}
