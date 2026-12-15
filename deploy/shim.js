/* 단독 실행용 저장소와 예시 AI 응답.
   - 매물과 요청은 이 브라우저 안(localStorage)에 저장되고, 같은 브라우저의 다른 탭과 실시간으로 이어집니다.
   - AI 응답은 미리 준비한 예시입니다. 실제 AI 서버에 연결되어 있지 않습니다. */
(function(){
  var KEY='dg_store_v1', mem={}, subs=[], bc=null;
  try{mem=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){mem={}}
  try{bc=new BroadcastChannel('dg_sync')}catch(e){}
  function persist(){try{localStorage.setItem(KEY,JSON.stringify(mem))}catch(e){/* 용량이 넘치면 이 탭 안에서만 유지 */}}
  function snap(col){return {docs:Object.keys(mem).filter(function(p){return p.indexOf(col+'/')===0}).map(function(p){return {id:p.split('/')[1],data:function(){return JSON.parse(JSON.stringify(mem[p]))}}})}}
  function fire(col){subs.forEach(function(s){if(s[0]===col)s[1](snap(col))})}
  if(bc)bc.onmessage=function(ev){var d=ev.data||{};if(d.path){mem[d.path]=d.data;fire(d.path.split('/')[0])}};
  var db={
    doc:function(path){return {
      set:async function(d){mem[path]=JSON.parse(JSON.stringify(d));persist();if(bc)try{bc.postMessage({path:path,data:mem[path]})}catch(e){}fire(path.split('/')[0])},
      get:async function(){return {exists:path in mem,data:function(){return mem[path]?JSON.parse(JSON.stringify(mem[path])):undefined}}}
    }},
    collection:function(c){return {onSnapshot:function(cb){subs.push([c,cb]);setTimeout(function(){cb(snap(c))},20)}}}
  };
  var me=localStorage.getItem('dg_me');if(!me){me='u'+Math.random().toString(36).slice(2,8);try{localStorage.setItem('dg_me',me)}catch(e){}}
  var user={id:async function(){return me},profiles:async function(ids){var o={};ids.forEach(function(i){o[i]={name:i===me?'나':'이웃'}});return o}};

  function keysIn(p){var out=[],re=/key (\w+)/g,m;while((m=re.exec(p)))out.push(m[1]);return out}
  function canned(p){
    if(p.indexOf('우리 집 숨은 돈 찾기')>-1){
      return {items:[
        {name:'원목 책상',low:10,high:14,sellable:true,box:[5,49,80,34]},
        {name:'모니터',low:6,high:10,sellable:true,box:[54,34,30,15]},
        {name:'노트북',low:30,high:40,sellable:true,box:[22,49,19,4]},
        {name:'블루투스 스피커',low:3,high:5,sellable:true,box:[44,43,6,8]},
        {name:'스탠드 선풍기',low:2,high:4,sellable:true,box:[85,42,15,38]},
        {name:'원목 책장',low:4,high:6,sellable:true,box:[1,44,7,22]}]};
    }
    if(p.indexOf('시세 도우미')>-1){
      return {family:'macbook_air_m3',size:13,ram:16,ssd:512,model:'맥북 에어 M3 13인치',specs:'13인치',low:105,high:125,
        trend:[{when:'지금',price:118},{when:'신제품 출시 뒤',price:108},{when:'3달 뒤',price:104}],
        trend_note:'신제품이 나오면 보통 내려가는 경향이 있어요. 예측이 아니라 경향이에요.',
        condition:['상판에 눈에 띄는 큰 흠집은 보이지 않아요','모서리는 사진 한 장만으로는 판단하기 어려워요'],
        missing:['배터리 최대 용량','저장 공간','구매 시기'],
        title:'맥북 에어 M3 13인치, 깨끗하게 썼어요',
        description:'집에서 가끔 쓰던 맥북이에요. 사진에 보이는 것처럼 상판과 바닥이 깨끗해요. 충전기 함께 드려요.'};
    }
    if(p.indexOf('구매자를 돕는')>-1){
      var hasBat=p.indexOf('배터리(판매자 설정 화면 캡처에서 읽은 값): 없음')<0;
      var hasSpec=p.indexOf('판매자가 고른 사양: 없음')<0;
      return {summary:'찍힘 1곳과 확인이 필요한 곳이 있어요',model:'맥북 에어 M3 13인치',items:[
        {key:'dent',label:'모서리 찍힘',status:'warn',tag:'흔적 의심',reason:'사진 1번 왼쪽 위 모서리가 살짝 눌려 보여요',confidence:'중간',ask:'모서리에 찍힘이 있나요?',answer_type:'yesno',yes:'네, 있어요',no:'아니에요',yes_is_problem:true,photo:false},
        {key:'screen',label:'화면 상태',status:'info',tag:'확인 불가',reason:'바탕화면이 켜져 있어 흰 화면을 볼 수 없어요',confidence:'중간',ask:'흰 화면 사진 한 장 부탁드려요',answer_type:'photo',photo:true,photo_hint:'흰 화면을 띄우고 정면에서'},
        {key:'battery',label:'배터리 성능',status:hasBat?'ok':'info',tag:hasBat?'확인됨':'주장만 있음',reason:hasBat?'판매자 설정 화면 캡처에서 읽은 값이 있어요':"'괜찮아요'라는 말뿐이에요",confidence:'중간',ask:'배터리 최대 용량이 몇 %인가요?',answer_type:'text'},
        {key:'spec',label:'저장 공간·메모리',status:hasSpec?'ok':'info',tag:hasSpec?'확인됨':'정보 없음',reason:hasSpec?'판매자가 고른 사양이 있어요':'본문에도 사진에도 없어요',confidence:'중간',ask:'용량이 어떻게 되나요?',answer_type:'choice',choices:['8GB · 256GB','16GB · 512GB','16GB · 1TB']},
        {key:'keyboard',label:'키보드',status:'info',tag:'확인 불가',reason:'키보드 사진이 한 장뿐이에요',confidence:'낮음',ask:'눌리지 않는 키가 있나요?',answer_type:'yesno',yes:'네, 있어요',no:'아니에요',yes_is_problem:true,photo:false},
        {key:'charger',label:'충전기',status:'ok',tag:'확인됨',reason:'본문에 충전기 포함이라고 적혀 있어요'},
        {key:'repair',label:'수리 이력',status:'info',tag:'정보 없음',reason:'수리나 교체 이력이 적혀 있지 않아요',ask:'수리나 교체한 적이 있나요?',answer_type:'yesno',yes:'네, 있어요',no:'아니에요',yes_is_problem:true,photo:false},
        {key:'lock',label:'활성화 잠금',status:'info',tag:'확인 불가',reason:'잠금 해제 여부를 알 수 없어요',ask:'기기에서 내 계정을 지웠나요?',answer_type:'yesno',yes:'네, 지웠어요',no:'아직이에요',yes_is_problem:false,photo:false}]};
    }
    if(p.indexOf('답하도록 돕는')>-1){
      var ans={},bank={dent:['네, 왼쪽 위 모서리에 작은 찍힘이 있어요','사진 1번 왼쪽 위'],spec:['16GB · 512GB','판매글에 적은 사양'],battery:['최대 용량 91%예요','설정 화면 기준'],keyboard:['아니에요, 다 잘 눌려요',''],repair:['아니에요, 수리한 적 없어요',''],lock:['네, 지웠어요','']};
      keysIn(p).forEach(function(k){if(bank[k])ans[k]={text:bank[k][0],why:bank[k][1]};else ans[k]={text:null}});
      return {answers:ans};
    }
    if(p.indexOf('답했습니다')>-1){
      var prob={},re=/key (\w+) \/ 항목 [^\n]*? \/ 답 ([^\n]*)/g,m;
      while((m=re.exec(p)))prob[m[1]]=/찍힘|파손|금이|얼룩|교체했|긁|눌려요/.test(m[2])&&!/아니에요|없어요|91%/.test(m[2]);
      return {problem:prob};
    }
    return {message:'안녕하세요! 올려 주신 맥북 보고 연락드려요. 약속 잡기 전에 몇 가지만 확인 부탁드려도 될까요? 바쁘시면 편할 때 답 주세요. 감사합니다!'};
  }
  var sample=async function(prompt){
    await new Promise(function(r){setTimeout(r,900+Math.random()*500)});
    return {text:JSON.stringify(canned(String(prompt)))};
  };
  sample.limits=async function(){return {images:true}};
  window.dgRuntime={use:async function(n){return ({db:db,sample:sample,user:user})[n]||null}};
})();
window.claude=window.dgRuntime;
