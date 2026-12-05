/* ---------- v13 C: our own course only ----------
   The Desk is sold as its own course, so it doesn't send learners to another creator's channel or
   follow their playlist. The personal study page goes, and the 17-topic track keeps our lessons,
   explanations and drills with no outside episode links. Neutral further reading stays in Library. */
(function(){
  /* menu: no personal study page; the track carries our own name */
  try{NAV.forEach(g=>{const L=g[1];const i=L.findIndex(x=>x[0]==="jeafx");if(i>=0)L.splice(i,1);L.forEach(x=>{if(x[0]==="bootcamp")x[1]="Price action track";});});}catch(e){}
  try{const i=PAGES.indexOf("jeafx");if(i>=0)PAGES.splice(i,1);}catch(e){}
  try{if(typeof NAV_SHORT!=="undefined")NAV_SHORT.bootcamp="Price action track";}catch(e){}
  /* old bookmarks to the study page open the track */
  const fix=()=>{if(/^#jeafx\b/.test(location.hash))location.replace("#bootcamp");};
  fix();window.addEventListener("hashchange",fix,true);
  if(typeof VIEWS!=="undefined"){VIEWS.jeafx=()=>VIEWS.bootcamp();
    const _b=VIEWS.bootcamp;if(_b)VIEWS.bootcamp=function(){let h=_b.apply(this,arguments);
      h=h.replace("Technical Bootcamp","Price action track")
       .replace(/This track follows the topics of JeaFx[^"<]*?our own, not a copy of his videos\./,
         "Seventeen price action topics in a set order, from what a candle says to reading the story of a whole session. Each topic has an animated lesson and a drill to practise straight after.")
       .replace("<th>His episode</th>","")
       .replace(/<td><a href="https:\/\/www\.youtube\.com\/[^"]*"[^>]*>[\s\S]*?<\/a><\/td>/g,"")
       .replace(/<p class="tiny muted"[^>]*>Episode links open the playlist[\s\S]*?<\/p>/,"");
      return h;};}
  /* lesson titles in the track */
  try{LESSONS.forEach(l=>{if(/^Bootcamp \d+: /.test(l.t))l.t=l.t.replace(/^Bootcamp (\d+): /,"Price action $1: ");});}catch(e){}
})();

/* ---------- v13 C2: the in-app Privacy and Terms describe the website as it really runs ----------
   (sign-in by Clerk, membership by Stripe, data fetched by the Desk's own server, recorded narration) */
(function(){
  if(typeof VIEWS==="undefined"||!window.TDL)return;
  const R=[
    ["No ads, no analytics, no trackers, no cookies.","No ads, no analytics, no trackers. The only cookies are the ones sign-in and payments need."],
    [/From your Sign-in:[\s\S]*?<\/p>/i,"From your sign-in: your name, email address and an account ID from our sign-in provider (Clerk). The account ID links you to your private storage and your membership.</p>"],
    [/Synced data is stored in your private per-user area of the Desk's storage on Anthropic's artifact platform\.[\s\S]*?<\/p>/,"Synced data is stored in your private area of the Desk's database with our hosting provider, linked to your account. Other members can't read it. Device data stays in your browser's local storage on that device.</p>"],
    [/<p>The Desk also has shared notes[\s\S]*?<\/p>/,""],
    [/<p>Anthropic operates the platform[\s\S]*?<\/p>/,"<p>Membership is billed by Stripe. Your card details go straight to Stripe and never reach the Desk; it keeps only your Stripe customer ID and whether your membership is active. Questions you ask the AI coach are sent to our AI provider to produce the answer.</p>"],
    [/fetched through your own Zapier connection, from third-party sources including Yahoo Finance,/,"fetched by the Desk's server from third-party sources including Yahoo Finance, CNBC,"],
    ["Zapier and each source have their own privacy policies.","Each source has its own privacy policy."],
    [/Lesson narration uses your device's built-in speech voices\. On some browsers a voice may be provided by an online service\. Fonts load from Google Fonts and the chart library loads from a public code library \(unpkg\)\./,"Lesson narration is recorded audio served by the Desk. Fonts load from Google Fonts. Sign-in is provided by Clerk and payments by Stripe."],
    ["No advertising, no analytics, no tracking pixels and no cookies.","No advertising, no analytics and no tracking pixels. The only cookies are the ones sign-in and payments need."],
    ["and never contacts you.","and never contacts you except about your account or membership."],
    [/<li>Synced data sits in your private per-user area, which other viewers can't read\.<\/li>/,"<li>Synced data sits in your private area, which other members can't read, and every request is checked against your sign-in.</li>"],
    ["come from third parties through your Zapier connection, and are often","come from third parties, and are often"],
    [/<li>Follow Anthropic's and Zapier's terms[^<]*<\/li>/,""],
    [/<li>Don't put anything unlawful, abusive or someone else's private information in shared notes\.<\/li>/,""]];
  const wrap=name=>{const v=VIEWS[name];if(!v)return;VIEWS[name]=function(){let h=v.apply(this,arguments);for(const [a,b] of R)h=h.replace(a,b);return h;};};
  wrap("privacy");wrap("terms");
})();

/* ---------- v13 C3: US markets only (USD rule): no Australian exchange in clocks or cards ---------- */
(function(){
  try{for(let i=EXCH.length-1;i>=0;i--)if(EXCH[i].n==="ASX")EXCH.splice(i,1);}catch(e){}
  try{if(typeof LIB!=="undefined")LIB.forEach(g=>{const L=g[1];for(let i=L.length-1;i>=0;i--)if(/jeafx/i.test(L[i].join(" ")))L.splice(i,1);});}catch(e){}
  if(typeof VIEWS!=="undefined"&&VIEWS.markets){const _m=VIEWS.markets;VIEWS.markets=function(){let h=_m.apply(this,arguments);
    return h.replace(/<span class="eyebrow">ASX today<\/span><h3>[^<]*<\/h3><p class="small muted">[^<]*<\/p>/,
      '<span class="eyebrow">CME futures today</span><h3>Sunday to Friday, nearly 24 hours</h3><p class="small muted">NQ, ES and GC trade from about 8–10am Sydney time on Monday to Saturday morning, with a one-hour break each day. The US cash open (9:30am New York) is between 11:30pm and 1:30am Sydney time, depending on daylight saving in both cities.</p>');};}
})();
