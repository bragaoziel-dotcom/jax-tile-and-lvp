const GA4_MEASUREMENT_ID='G-MQ4DLFWW0F';
// TODO(Oziel): booking page for the free measure (Calendly or Zoho Bookings), e.g. 'https://calendly.com/<you>/free-lvp-measure'.
// While empty, every .js-booking button opens a pre-filled text message to (904) 520-1994.
const BOOKING_URL='';
// TODO(Oziel): Instagram profile URL, e.g. 'https://www.instagram.com/<handle>/'. While empty, every Instagram link/card stays hidden.
const INSTAGRAM_URL='';

const ctaLocation=(el)=>el?.closest?.('header')?'header':el?.closest?.('footer')?'footer':el?.closest?.('.mobile-bar')?'mobile_bar':el?.closest?.('[data-cta-location]')?.getAttribute('data-cta-location')||'body';
// Map site events to Meta Pixel standard events (only when /assets/meta-pixel.js has an ID). No personal data is sent.
const META_EVENTS={generate_lead:'Lead',phone_click:'Contact',sms_click:'Contact',booking_click:'Schedule'};
const dataLayerPush=(event,params={})=>{
  const safe={site_brand:'jax_tile_lvp',page_path:location.pathname,language:document.documentElement.lang||'en-US',...params};
  window.dataLayer=window.dataLayer||[];
  window.dataLayer.push({event,...safe});
  if(typeof window.gtag==='function')window.gtag('event',event,{...safe,send_to:GA4_MEASUREMENT_ID});
  if(typeof window.fbq==='function'){if(META_EVENTS[event])window.fbq('track',META_EVENTS[event],{content_name:event,cta_location:safe.cta_location||''});else if(event==='calculator_estimate')window.fbq('trackCustom','CalculatorEstimate',{sqft_bucket:safe.sqft_bucket||''});}
};
const copy={sending:'Sending…',success:'Thank you! We got your request. Braga will text you shortly.',error:'We could not send the request. Please call or text (904) 520-1994.',phone:'Please enter a valid 10-digit US phone number.',zip:'Please enter a 5-digit ZIP code.',name:'Please enter your name.'};

// Keep the Jax mark readable on phones.
const brandFix=document.createElement('style');
brandFix.textContent='@media(max-width:850px){.site-header{height:86px}.brand img{width:236px;height:68px}}@media(max-width:620px){.brand img{width:220px;height:64px}}';
document.head.appendChild(brandFix);

// Attribution is retained only for the lead backend/email. Do not send click IDs,
// contact details or free-text project information to GA4, GTM, Google Ads or Meta.
const params=new URLSearchParams(window.location.search);
// First-touch acquisition record (localStorage, 90 days): UTM set, click IDs,
// external referrer and landing page. A new UTM set or click ID replaces the
// record as one unit; internal navigation never overwrites it. Sent to
// /api/lead.php as hidden fields so each lead email shows its "Lead source".
const ATTR_KEYS=['utm_source','utm_medium','utm_campaign','utm_term','utm_content','gclid','gbraid','wbraid','fbclid'];
const attribution=(()=>{
  const KEY='jax_attr_v1',MAX_AGE=90*864e5;
  const cut=(v,n)=>String(v||'').trim().slice(0,n);
  let ref=cut(document.referrer,300),internal=false;
  try{if(ref&&new URL(ref).hostname.replace(/^www\./,'')===location.hostname.replace(/^www\./,''))internal=true}catch{}
  const readKey=st=>{try{const r=JSON.parse(st.getItem(KEY)||'null');return r&&Date.now()-Date.parse(r.first_seen||0)<=MAX_AGE?r:null}catch{return null}};
  let stored=readKey(window.localStorage)||readKey(window.sessionStorage);
  const current={};ATTR_KEYS.forEach(k=>{const v=cut(params.get(k),180);if(v)current[k]=v});
  const hasCampaign=Object.keys(current).length>0;
  let record=stored;
  if(hasCampaign||(!stored&&!internal)){
    record=Object.assign(current,{landing_page:cut(location.pathname+location.search,300),first_referrer:internal?'':ref,first_seen:new Date().toISOString()});
    try{localStorage.setItem(KEY,JSON.stringify(record))}catch{}try{sessionStorage.setItem(KEY,JSON.stringify(record))}catch{}
  }
  const out={};if(record)Object.keys(record).forEach(k=>{if(record[k])out[k]=String(record[k])});
  try{ATTR_KEYS.forEach(k=>{if(out[k])sessionStorage.setItem('jax_'+k,out[k])})}catch{}
  return out;
})();
window.jaxAttribution=attribution;

document.querySelectorAll('a[href^="tel:"]').forEach(link=>link.addEventListener('click',()=>dataLayerPush('phone_click',{cta_location:ctaLocation(link)})));
document.querySelectorAll('a[href^="sms:"]:not(.js-booking)').forEach(link=>link.addEventListener('click',()=>dataLayerPush('sms_click',{cta_location:ctaLocation(link)})));
document.querySelectorAll('a[href^="mailto:"]').forEach(link=>link.addEventListener('click',()=>dataLayerPush('email_click',{cta_location:ctaLocation(link)})));
document.querySelectorAll('.track-estimate').forEach(link=>link.addEventListener('click',()=>dataLayerPush('cta_click',{cta_name:'get_price',cta_location:ctaLocation(link)})));

// Free-measure booking (placeholder until BOOKING_URL is set).
document.querySelectorAll('.js-booking').forEach(link=>{if(BOOKING_URL){link.href=BOOKING_URL;link.target='_blank';link.rel='noopener';}link.addEventListener('click',()=>dataLayerPush('booking_click',{cta_location:ctaLocation(link),booking_type:BOOKING_URL?'calendar':'sms_placeholder'}));});
if(INSTAGRAM_URL){document.querySelectorAll('.js-instagram').forEach(link=>{link.href=INSTAGRAM_URL;link.hidden=false;});document.querySelectorAll('.js-instagram-card').forEach(el=>el.hidden=false);}
document.querySelectorAll('.js-instagram').forEach(link=>link.addEventListener('click',()=>dataLayerPush('social_click',{social_network:'instagram',cta_location:ctaLocation(link)})));

// ---------- 60-second price quiz ----------
const PRICING={std:4.99,minSqft:0,shoeLF:2.99,lfPerSqftLow:.30,lfPerSqftHigh:.45,roomSqft:170,measureSlack:.10,smallTiers:[],removal:{carpet:[.50,.50],tile:[2.00,2.00],glued:[2.00,2.00],floating:[.75,.75],concrete:[0,0]},dumpster:400,stairs:{'0':[0,0],few:[1,5],one:[12,14],two:[24,28]},stairLow:85,stairHigh:110};
const money=n=>'$'+Math.round(n).toLocaleString('en-US');
const smallTier=()=>null; // owner rule 2026-11-16: $4.99/sq ft material + installation, any size (no minimum)
const quiz=document.querySelector('#lvp-quiz');
let calcSummary='';
if(quiz){
  const T={size:'~{s} sq ft',min:'',from:'from ',base:'Floor + installation',rem:'Removal of current floor',stairs:'Stairs',shoe:'Shoe molding',shoeUnsure:'Shoe molding, if wanted'};
  const steps=[...quiz.querySelectorAll('.q-step')],result=quiz.querySelector('.q-result'),next=quiz.querySelector('.q-next'),back=quiz.querySelector('.q-back'),nav=quiz.querySelector('.q-nav'),bar=quiz.querySelector('.quiz-progress span'),now=quiz.querySelector('.q-now'),top=quiz.querySelector('.quiz-top');
  let step=1,started=false;
  const val=name=>quiz.querySelector(`input[name="${name}"]:checked`)?.value||'';
  const sqftOf=()=>{const typed=parseFloat(quiz.querySelector('#q-sqft')?.value);if(Number.isFinite(typed)&&typed>0)return typed;const r=parseFloat(val('q_rooms'));return r?r*PRICING.roomSqft:0;};
  const answered=n=>n===1?sqftOf()>0:n===2?!!val('q_floor'):n===3?!!val('q_stairs'):n===4?!!val('q_shoe'):true;
  const show=n=>{step=n;steps.forEach(s=>s.hidden=Number(s.dataset.step)!==n);const done=n>steps.length;result.hidden=!done;nav.hidden=done;top.hidden=done;back.hidden=n===1;if(!done){now.textContent=n;bar.style.width=(n/steps.length*100)+'%';next.disabled=!answered(n);}if(done)compute();quiz.dataset.step=String(n);};
  const go=n=>{show(n);dataLayerPush(n>steps.length?'quiz_complete':'quiz_step',n>steps.length?{cta_location:'quiz',sqft_bucket:bucket(sqftOf()),current_floor:val('q_floor'),stairs:val('q_stairs'),shoe_molding:val('q_shoe')}:{cta_location:'quiz',quiz_step:n});if(n>steps.length)dataLayerPush('calculator_estimate',{cta_location:'quiz',sqft_bucket:bucket(sqftOf()),quote_type:smallTier(sqftOf())?'under_min':'package'});quiz.scrollIntoView({behavior:'smooth',block:'start'});};
  const bucket=s=>s<500?'<500':s<1000?'500-999':s<1500?'1000-1499':s<2500?'1500-2499':'2500+';
  function compute(){
    const sqft=sqftOf(),hi=sqft*(1+PRICING.measureSlack),bL=sqft,bH=hi;
    const floor=val('q_floor'),[rL,rH]=PRICING.removal[floor]||[0,0],remL=sqft*rL,remH=hi*rH;const dump=(rH>0||rL>0)?PRICING.dumpster:0;
    const [sL,sH]=PRICING.stairs[val('q_stairs')]||[0,0],stL=sL*PRICING.stairLow,stH=sH*PRICING.stairHigh;
    const shoe=val('q_shoe'),lfL=Math.round(sqft*PRICING.lfPerSqftLow),lfH=Math.round(hi*PRICING.lfPerSqftHigh);
    const shL=shoe==='yes'?lfL*PRICING.shoeLF:0,shH=shoe==='no'?0:lfH*PRICING.shoeLF;
    const range=(a,b)=>Math.round(a)===Math.round(b)?money(a):`${money(a)}–${money(b)}`;
    const promo=[bL*PRICING.std+remL+stL+shL+dump,bH*PRICING.std+remH+stH+shH+dump];
    quiz.querySelector('.q-size').textContent=T.size.replace('{s}',Math.round(sqft).toLocaleString('en-US'))+(smallTier(sqft)?T.min:'');
    const tier=smallTier(sqft),small=!!tier;
    quiz.dataset.quote=small?'under_min':'package';
    quiz.querySelector('.q-small')?.toggleAttribute('hidden',!small);
    quiz.querySelector('.q-packages')?.toggleAttribute('hidden',small);
    const formHead=document.querySelector('#calc-lead-form .form-heading'),formBtn=document.querySelector('#calc-lead-form button[type=submit]');
    if(formHead){formHead.dataset.def=formHead.dataset.def||formHead.textContent;formHead.textContent=formHead.dataset.def;}
    if(formBtn){formBtn.dataset.def=formBtn.dataset.def||formBtn.textContent;formBtn.textContent=small?'Text Me About My Project':formBtn.dataset.def;}
    quiz.querySelector('.q-promo').textContent=range(...promo);
    const list=quiz.querySelector('#calc-breakdown');list.replaceChildren();
    const lines=[[T.base+' ($4.99/sq ft)',bL*PRICING.std,bH*PRICING.std]];
    if(remH)lines.push([T.rem,remL,remH]);if(dump)lines.push(['Dumpster (haul-away)',dump,dump]);if(stH)lines.push([T.stairs+` (${sL}–${sH})`,stL,stH]);if(shH)lines.push([(shoe==='yes'?T.shoe:T.shoeUnsure)+` (~${lfL}–${lfH} LF)`,shL,shH]);
    lines.forEach(([label,a,b])=>{const li=document.createElement('li');const s=document.createElement('span');s.textContent=label;const v=document.createElement('b');v.textContent=range(a,b);li.append(s,v);list.appendChild(li);});
    calcSummary=`Quiz: ~${Math.round(sqft)} sq ft; floor ${val('q_floor')}; stairs ${val('q_stairs')}; shoe ${shoe}; estimate ${range(...promo)} at $4.99/sq ft`;
    const form=document.querySelector('#calc-lead-form');
    if(form){const s=form.querySelector('[name="sqft"]');if(s)s.value=Math.round(sqft);const map={carpet:'Carpet',tile:'Tile',glued:'Wood / laminate',floating:'Wood / laminate',concrete:'Bare concrete slab'};const cf=form.querySelector('[name="current_floor"]');if(cf&&map[val('q_floor')])cf.value=map[val('q_floor')];}
  }
  quiz.addEventListener('change',e=>{
    if(!started){started=true;dataLayerPush('calculator_start',{cta_location:'quiz'});}
    if(e.target.closest('.q-step')){next.disabled=!answered(step);if(e.target.type==='radio'){if(e.target.name==='q_rooms'){const t=quiz.querySelector('#q-sqft');if(t)t.value='';}setTimeout(()=>go(step+1),220);}}
  });
  quiz.querySelector('#q-sqft')?.addEventListener('input',e=>{if(!started){started=true;dataLayerPush('calculator_start',{cta_location:'quiz'});}if(e.target.value)quiz.querySelectorAll('input[name="q_rooms"]').forEach(r=>r.checked=false);next.disabled=!answered(1);});
  quiz.querySelector('#q-sqft')?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(answered(1))go(2);}});
  next.addEventListener('click',()=>{if(answered(step))go(step+1);});
  back.addEventListener('click',()=>show(Math.max(1,step-1)));
  quiz.querySelector('.q-restart')?.addEventListener('click',()=>{quiz.querySelectorAll('input[type=radio]').forEach(r=>r.checked=false);const t=quiz.querySelector('#q-sqft');if(t)t.value='';show(1);});
  show(1);
}

// ---------- Lead forms (hero, calculator, inner pages) ----------
const loadedAt=Date.now();
const digits=s=>(s||'').replace(/\D/g,'');
const usPhone=s=>{let d=digits(s);if(d.length===11&&d[0]==='1')d=d.slice(1);return /^[2-9]\d{2}[2-9]\d{6}$/.test(d)?d:'';};
document.querySelectorAll('form.lead-form:not(.est-form)').forEach(form=>{
  const status=form.querySelector('.form-status');
  const formName=form.dataset.formName||form.id||'lead_form';
  Object.entries(attribution).forEach(([name,value])=>{let input=form.querySelector(`[name="${name}"]`);if(!input){input=document.createElement('input');input.type='hidden';input.name=name;form.appendChild(input)}input.value=value});
  let pageInput=form.querySelector('[name="page"]');if(!pageInput){pageInput=document.createElement('input');pageInput.type='hidden';pageInput.name='page';form.appendChild(pageInput)}if(!pageInput.value)pageInput.value=document.title;
  const setStatus=(text,cls)=>{if(status){status.textContent=text;status.className='form-status'+(cls?' '+cls:'');}};
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(form.dataset.sending==='1')return;
    const phone=form.elements.phone?.value||'',zip=(form.elements.zip?.value||'').trim();
    if(!(form.elements.name?.value||'').trim()){setStatus(copy.name,'error');form.elements.name?.focus();return;}
    if(!usPhone(phone)){setStatus(copy.phone,'error');form.elements.phone?.focus();return;}
    if(!/^\d{5}$/.test(zip)){setStatus(copy.zip,'error');form.elements.zip?.focus();return;}
    const elapsed=form.querySelector('[name="elapsed_ms"]');if(elapsed)elapsed.value=String(Date.now()-loadedAt);
    let quote=form.querySelector('[name="quote_summary"]');
    if(form.id==='calc-lead-form'&&calcSummary){if(!quote){quote=document.createElement('input');quote.type='hidden';quote.name='quote_summary';form.appendChild(quote);}quote.value=calcSummary;}
    form.dataset.sending='1';setStatus(copy.sending,'');
    dataLayerPush('lead_form_submit',{service:'LVP Installed',form_name:formName});
    try{
      const response=await fetch(form.action,{method:'POST',body:new FormData(form),headers:{Accept:'application/json'}});
      const result=await response.json();
      if(!response.ok||!result.ok){const err=new Error(result.message||'Unable to send');err.field=result.field;throw err;}
      setStatus(copy.success,'success');
      if(result.trackConversion&&typeof window.jaxTrackLeadConversion==='function')window.jaxTrackLeadConversion();
      if(result.trackConversion&&result.qualified){if(typeof window.jaxTrackQualifiedLead==='function')window.jaxTrackQualifiedLead(result.leadId);dataLayerPush('qualified_lead',{service:'LVP Installed',form_name:formName});}
      if(result.trackConversion)dataLayerPush('generate_lead',{service:'LVP Installed',form_name:formName,source_page:document.title,lead_source:form.id==='calc-lead-form'?'price_quiz':'website_form'});
      form.reset();
    }catch(err){
      setStatus(err.field&&copy[err.field]?copy[err.field]:copy.error,'error');
      dataLayerPush('lead_form_error',{form_name:formName,error_field:err.field||'server'});
    }finally{form.dataset.sending='0';}
  });
});

// ---------- LVP color selector (homepage, LVP page, estimator) ----------
const setLvpColor=(name,user)=>{
  if(!name)return;try{sessionStorage.setItem('jax_color',name)}catch{}
  document.querySelectorAll('.lvp-swatch').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color===name)));
  document.querySelectorAll('.color-picked').forEach(p=>p.textContent='Selected color: '+name+' — added to your quote request.');
  document.querySelectorAll('form.lead-form').forEach(f=>{let i=f.querySelector('input[name="color"]');if(!i){i=document.createElement('input');i.type='hidden';i.name='color';f.appendChild(i);}i.value=name;});
  document.querySelectorAll('select[name="color_pick"]').forEach(s=>s.value=name);
  if(user)dataLayerPush('color_select',{lvp_color:name});
};
document.querySelectorAll('.lvp-swatch').forEach(b=>b.addEventListener('click',()=>setLvpColor(b.dataset.color,true)));
document.querySelectorAll('select[name="color_pick"]').forEach(s=>s.addEventListener('change',()=>setLvpColor(s.value,true)));
try{const c=sessionStorage.getItem('jax_color');if(c)setLvpColor(c,false);}catch{}
window.setLvpColor=setLvpColor;

// ---------- Live Google reviews (Braga Remodeling GBP) ----------
const GOOGLE_REVIEWS_URL='https://search.google.com/local/reviews?placeid=ChIJ-bI5F1N2jYcRepVs4CTp9dc';
const GOOGLE_REVIEWS_FEEDS=['/api/google-reviews.php','https://bragaremodeling.com/api/google-reviews'];
const GOOGLE_REVIEWS_INSERT_RE=/^\/($|vinyl-flooring-|tile-installation-|waterproof-lvp-flooring|lvp-installation-|tile-to-lvp|carpet-to-lvp|shower-tile-installation|backsplash-installation)/;

function starsHtml(rating){
  const filled=Math.max(0,Math.min(5,Math.round(Number(rating)||0)));
  let html='<span class="review-stars" aria-label="'+filled+' star review">';
  for(let i=0;i<5;i++) html+=i<filled?'★':'☆';
  return html+'</span>';
}

function escapeHtml(value){
  return String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}

function reviewsSectionTemplate(){
  return '<section id="reviews" class="section reviews-section" data-google-reviews data-cta-location="reviews"><span class="eyebrow">Google reviews</span><h2 data-google-reviews-heading>What homeowners say about Braga Remodeling</h2><p class="section-intro">Jax Tile &amp; LVP is operated by Braga Remodeling. Customer reviews are posted on the Braga Remodeling Google Business Profile.</p><p class="review-summary" data-google-reviews-summary hidden></p><div class="review-grid" data-google-reviews-grid></div><p class="google-attr">Reviews from Google</p><p><a class="text-link" data-google-reviews-link href="'+GOOGLE_REVIEWS_URL+'" target="_blank" rel="noopener noreferrer">See all reviews on Google →</a></p></section>';
}

function renderGoogleReviews(section,data){
  const live=data&&(data.rating!=null||data.count!=null||(Array.isArray(data.reviews)&&data.reviews.length));
  const heading=section.querySelector('[data-google-reviews-heading], h2');
  const summary=section.querySelector('[data-google-reviews-summary]');
  const grid=section.querySelector('[data-google-reviews-grid], .review-grid');
  const link=section.querySelector('[data-google-reviews-link], a[href*="placeid="], a[href*="place_id="]');
  if(link&&data&&data.reviewsUrl) link.href=data.reviewsUrl;
  if(live&&heading&&data.rating!=null) heading.textContent='Rated '+Number(data.rating).toFixed(1)+' by Jacksonville homeowners';
  if(summary){
    if(live&&(data.rating!=null||data.count!=null)){
      const bits=[];
      if(data.rating!=null) bits.push(Number(data.rating).toFixed(1)+' average on Google');
      if(data.count!=null) bits.push(data.count+' Google review'+(data.count===1?'':'s'));
      summary.innerHTML=(data.rating!=null?starsHtml(data.rating)+' ':'')+escapeHtml(bits.join(' · '));
      summary.hidden=false;
    }
  }
  if(live&&grid&&Array.isArray(data.reviews)&&data.reviews.length){
    grid.innerHTML=data.reviews.map(review=>{
      const author=escapeHtml(review.author||'Google user');
      const text=escapeHtml(review.text||'');
      const time=review.relativeTime?'<span class="review-when">'+escapeHtml(review.relativeTime)+'</span>':'';
      const star=review.rating!=null?starsHtml(review.rating):'';
      return '<blockquote class="card review-card">'+star+'<p>&ldquo;'+text+'&rdquo;</p><footer>'+author+(time?' · '+time:'')+' · Google review</footer></blockquote>';
    }).join('');
  }
}

async function loadGoogleReviews(){
  let section=document.getElementById('reviews')||document.querySelector('[data-google-reviews]');
  if(!section&&GOOGLE_REVIEWS_INSERT_RE.test(location.pathname)){
    const hook=document.getElementById('faq')||document.querySelector('footer')||document.querySelector('.site-footer');
    if(!hook) return;
    hook.insertAdjacentHTML('beforebegin',reviewsSectionTemplate());
    section=document.getElementById('reviews');
  }
  if(!section) return;
  for(const url of GOOGLE_REVIEWS_FEEDS){
    try{
      const response=await fetch(url,{headers:{Accept:'application/json'}});
      if(!response.ok) continue;
      const data=await response.json();
      if(data&&(data.rating!=null||data.count!=null||(Array.isArray(data.reviews)&&data.reviews.length))){
        renderGoogleReviews(section,data);
        return;
      }
    }catch(err){}
  }
}

loadGoogleReviews();

/* Optional "Who referred you?" field (10 Dec 2026). Hidden until the visitor picks
   "Friend or family referral" or arrives via ?ref=NAME (remembered for the visit).
   Always optional server-side. */
(function(){
  var KEY='jax_ref';
  function norm(v){return String(v||'').replace(/[\u0000-\u001f\u007f]/g,'').replace(/\s+/g,' ').slice(0,80);}
  var fromUrl='';
  try{
    fromUrl=norm(new URLSearchParams(location.search).get('ref')||'').trim();
    if(fromUrl){sessionStorage.setItem(KEY,fromUrl);}else{fromUrl=norm(sessionStorage.getItem(KEY)||'').trim();}
  }catch(e){}
  function sync(form){
    var input=form.querySelector('input[name="referred_by"]');
    if(!input)return;
    var label=input.closest('label')||input.parentElement;
    var sel=form.querySelector('select[name="hear_about_us"]');
    if(fromUrl&&!input.value)input.value=fromUrl;
    var show=(sel&&sel.value==='Friend or family referral')||!!fromUrl||!!input.value.trim();
    if(show){label.hidden=false;label.classList.remove('referred-hidden');}
    else{label.hidden=true;}
  }
  function init(){
    document.querySelectorAll('input[name="referred_by"]').forEach(function(input){
      var form=input.form;if(!form)return;
      sync(form);
      form.addEventListener('change',function(){sync(form);});
      input.addEventListener('input',function(){sync(form);});
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
