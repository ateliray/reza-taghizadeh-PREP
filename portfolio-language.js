(() => {
  'use strict';
  const translations = {
    'loading':'در حال بارگذاری', 'Reza Taghizadeh':'رضا تقی‌زاده', 'About':'درباره من', 'Projects':'پروژه‌ها', 'Services':'خدمات', 'Contact':'تماس',
    'Concept':'ایده', 'Design':'طراحی', 'Execution':'اجرا', 'Architect':'معمار', 'Designer':'طراح', 'Builder':'سازنده',
    'Visualization &':'تصویرسازی و', 'Presentation Specialist':'متخصص ارائه پروژه', '20+ Years in Luxury Market':'بیش از ۲۰ سال در بازار پروژه‌های لوکس',
    '137+ Luxury Projects Delivered':'بیش از ۱۳۷ پروژه لوکس تحویل‌شده', 'Reza':'رضا', 'Taghizadeh':'تقی‌زاده', 'scroll':'پایین بروید',
    'Design first,':'ابتدا طراحی،', 'presentation follows.':'سپس ارائه.', 'Design first, presentation follows.':'ابتدا طراحی، سپس ارائه.',
    'My work is built around a complete understanding of luxury projects — from the first design decision to the final way a project is seen, understood and presented.':'کار من بر شناختی جامع از پروژه‌های لوکس استوار است؛ از نخستین تصمیم در طراحی تا شیوه نهایی دیده‌شدن، درک و ارائه پروژه.',
    'Design remains at the center of everything I do. Visualization and presentation follow it as a system that helps clients, contractors and final buyers experience the project before it is built.':'طراحی در مرکز تمام فعالیت‌های من قرار دارد. تصویرسازی و ارائه، در ادامه طراحی، سیستمی می‌سازند که به کارفرمایان، پیمانکاران و خریداران نهایی امکان می‌دهد پروژه را پیش از ساخته‌شدن تجربه کنند.',
    '20+':'۲۰+', '137+':'۱۳۷+', 'Years in luxury market':'سال تجربه در بازار پروژه‌های لوکس', 'Luxury projects delivered':'پروژه لوکس تحویل‌شده',
    'Design & Architecture':'طراحی و معماری', 'Interior, exterior, facade and selected architectural commissions for luxury projects.':'طراحی داخلی، فضاهای بیرونی، نما و پروژه‌های منتخب معماری در حوزه ساختمان‌های لوکس.',
    'Execution Reality':'شناخت واقعیت اجرا', 'Design decisions are shaped by construction knowledge, detail control and site experience.':'تصمیم‌های طراحی بر پایه دانش ساخت، کنترل جزئیات و تجربه حضور در کارگاه شکل می‌گیرند.',
    'Visualization':'تصویرسازی', 'Render farm, AI-assisted workflow, photography, video and cinematic project communication.':'رندر فارم، فرایندهای مبتنی بر هوش مصنوعی، عکاسی، ویدئو و روایت سینمایی پروژه.',
    'Presentation System':'سیستم ارائه پروژه', 'Virtual tour web app, printed album, maquette and sales-ready project packaging.':'وب‌اپ تور مجازی، آلبوم چاپی، ماکت و مجموعه ارائه پروژه برای معرفی و فروش.',
    'Selected interior image for the About section':'تصویر منتخب طراحی داخلی برای بخش درباره من', 'Selected Projects':'پروژه‌های منتخب', 'Different scales,':'مقیاس‌های متفاوت،', 'one complete practice.':'یک رویکرد یکپارچه.',
    'From facades and lobbies to villas, interiors and commercial spaces, these projects show the range of work I have handled across different scales, combining design vision, construction awareness and the ability to turn complex ideas into buildable results.':'از نما و لابی تا ویلا، طراحی داخلی و فضاهای تجاری، این پروژه‌ها گستره فعالیت من را در مقیاس‌های گوناگون نشان می‌دهند؛ ترکیبی از نگاه طراحی، شناخت ساخت و توانایی تبدیل ایده‌های پیچیده به نتایج قابل اجرا.',
    '01 / Facade':'۰۱ / نما', 'Lotus Hotel':'هتل لوتوس', 'Neoclassical high-rise facade':'نمای نئوکلاسیک ساختمان بلندمرتبه',
    'Layered stone cladding, arched glazing and vertical lighting give the facade a strong urban presence. Interior spaces continue the same formal language through lobby, restaurant and banquet areas.':'پوشش سنگی لایه‌لایه، پنجره‌های قوسی و نورپردازی عمودی، حضوری شاخص در شهر به این نما می‌بخشند. همین زبان فرمی در لابی، رستوران و تالارهای پذیرایی ادامه پیدا می‌کند.',
    'View Project':'مشاهده پروژه', '02 / Lobby':'۰۲ / لابی', 'Zafaraniyeh':'زعفرانیه', 'Luxury residential lobby':'لابی مسکونی لوکس',
    'A polished lobby design shaped by dark stone, vertical lighting and controlled material contrast. The space works as a refined threshold between the city and the private residential interior.':'طراحی لابی با سنگ تیره، نورپردازی عمودی و تضاد سنجیده مصالح شکل گرفته است. این فضا آستانه‌ای ظریف میان شهر و فضای خصوصی سکونت ایجاد می‌کند.',
    '03 / Signature Villa':'۰۳ / ویلای شاخص', 'Oak Villa':'اوک ویلا', 'Singular, down to the detail':'منحصربه‌فرد، تا کوچک‌ترین جزئیات',
    'A signature private villa where architecture, interior, execution and presentation were handled as one complete work. Glass, light and custom-built details turn the house into a fully designed living experience.':'ویلایی خصوصی و شاخص که معماری، طراحی داخلی، اجرا و ارائه آن به‌عنوان اثری یکپارچه انجام شده است. شیشه، نور و جزئیات اختصاصی، خانه را به تجربه‌ای کامل از زندگی در فضایی طراحی‌شده تبدیل می‌کنند.',
    '04 / Interior':'۰۴ / طراحی داخلی', 'Classical Luxury Villa':'ویلای لوکس کلاسیک', 'Ornamental residential interior':'فضای داخلی مسکونی با تزئینات کلاسیک',
    'A classical luxury interior built around symmetry, carved details and layered lighting. From salon to staircase and private rooms, every space continues one coherent ornamental language.':'فضای داخلی لوکس کلاسیک بر پایه تقارن، جزئیات حجاری‌شده و نورپردازی لایه‌ای شکل گرفته است. از سالن تا راه‌پله و اتاق‌های خصوصی، همه فضاها یک زبان تزئینی منسجم را ادامه می‌دهند.',
    '05 / Mall':'۰۵ / مرکز خرید', 'Zand Shiraz':'زند شیراز', 'Multi-level retail atrium':'آتریوم چندطبقه تجاری',
    'A commercial atrium organized around vertical circulation, long sightlines and bright public movement. The design uses layered floors, glass edges and central palms to make the retail environment open and readable.':'آتریومی تجاری که بر پایه ارتباط عمودی، دیدهای طولانی و مسیرهای عمومی روشن سازمان یافته است. طبقات لایه‌لایه، لبه‌های شیشه‌ای و نخل‌های مرکزی، محیط تجاری را باز و خوانا می‌کنند.',
    'Click outside to return to the portfolio.':'برای بازگشت به پورتفولیو، بیرون این پنجره کلیک کنید.', 'A complete':'یک سیستم کامل', 'presentation system.':'برای ارائه پروژه.',
    'Architecture and design remain the core. Around them, the presentation package brings visualization, printed albums, maquettes and a dedicated':'معماری و طراحی همچنان محور اصلی هستند. در کنار آن‌ها، مجموعه ارائه پروژه، تصویرسازی، آلبوم‌های چاپی، ماکت‌ها و یک',
    'Web App':'وب‌اپ اختصاصی',
    'into one high-level system. Built in-house for my own projects, the Web App goes beyond conventional virtual tours: users can move through the project on their phone, open spaces, review plans and access every design layer in one controlled digital environment.':'را در یک سیستم حرفه‌ای گرد هم می‌آورد. این وب‌اپ که برای پروژه‌های خودم توسعه یافته، فراتر از تورهای مجازی معمول است: کاربران می‌توانند با تلفن همراه در پروژه حرکت کنند، فضاها را ببینند، پلان‌ها را بررسی کنند و در یک محیط دیجیتال یکپارچه به لایه‌های مختلف طراحی دسترسی داشته باشند.',
    'Architecture, interior and detail under one hand.':'معماری، طراحی داخلی و جزئیات؛ با یک نگاه واحد.',
    'From concept and spatial language to material logic, custom details and execution-aware decisions, the core work is design — shaped for luxury residential, villa, facade, lobby and commercial projects.':'از ایده و زبان فضایی تا منطق مصالح، جزئیات اختصاصی و تصمیم‌های آگاهانه در اجرا، هسته اصلی کار طراحی است؛ برای پروژه‌های مسکونی لوکس، ویلا، نما، لابی و فضاهای تجاری.',
    'HomeNeshan':'هوم‌نشان', 'HomeNeshan / Presentation Platform':'هوم‌نشان / پلتفرم ارائه پروژه', 'Visit HomeNeshan':'مشاهده هوم‌نشان', 'One platform. The most complete way to present buildings.':'یک پلتفرم، کامل‌ترین روش پرزنتیشن ساختمان‌ها', 'Founded by Reza Taghizadeh':'بنیان‌گذاری‌شده توسط رضا تقی‌زاده',
    'HomeNeshan is an interactive architectural presentation platform—an invitation to experience a space, wherever you are. It brings cinematic imagery together with the freedom to explore.':'هوم‌نشان یک پلتفرم تعاملی برای ارائه معماری است؛ دعوتی برای تجربه یک فضا، هر کجا که باشید. این پلتفرم تصاویر سینمایی را با آزادی گشت‌وگذار پیوند می‌دهد.',
    'From your first approach to the building to the spaces within, each scene reveals another part of its architecture. You choose where to go, what to see, and where to linger. Think of yourself as the director of your own experience, with a story unfolding through your choices.':'از نخستین مواجهه با ساختمان تا فضاهای درون آن، هر صحنه بخش دیگری از معماری را آشکار می‌کند. شما انتخاب می‌کنید کجا بروید، چه ببینید و کجا مکث کنید. خود را کارگردان تجربه‌تان تصور کنید؛ روایتی که با انتخاب‌های شما شکل می‌گیرد.',
    'Along the way, details and connections between spaces bring the project into clearer view. So before you arrive, you are already closer to knowing how it feels to be there.':'در طول مسیر، جزئیات و ارتباط میان فضاها تصویر روشن‌تری از پروژه به شما می‌دهند. به این ترتیب، پیش از آن‌که به مقصد برسید، به درک حس حضور در آن نزدیک‌تر شده‌اید.',
    'Paradise':'پارادایز', 'Start tour':'شروع بازدید',
    'A project in design development.':'پروژه در حال طراحی', 'Built project.':'پروژه ساخته‌شده',
    'Share the direct project link on your website or social media, or view the project directly on HomeNeshan.':'لینک مستقیم پروژه را در وب‌سایت یا شبکه‌های اجتماعی خود به اشتراک بگذارید، یا پروژه را مستقیماً در هوم‌نشان مشاهده کنید.',
    'Suitable for:':'مناسب برای:', 'Property developers':'سازندگان', 'Architecture studios':'دفاتر معماری', 'Real estate agencies':'مشاوران املاک', 'Hotels':'هتل‌ها', 'Public spaces':'فضاهای عمومی', 'Leisure spaces':'فضاهای تفریحی',
    'Presentation / 02':'ارائه پروژه / ۰۲', 'Presentation / 03':'ارائه پروژه / ۰۳', 'Luxury Album':'آلبوم لوکس', 'Maquette & Details':'ماکت و جزئیات',
    'A boxed printed portfolio for luxury projects, giving the final presentation the same weight and permanence as the architecture.':'پورتفولیوی چاپی جعبه‌دار برای پروژه‌های لوکس؛ با همان اعتبار و ماندگاری معماری در ارائه نهایی.',
    'Physical models and true-scale detail samples for clients, contractors and sales offices before construction begins.':'ماکت‌های فیزیکی و نمونه جزئیات در مقیاس واقعی، برای کارفرمایان، پیمانکاران و دفاتر فروش، پیش از آغاز ساخت.',
    'Let’s discuss':'درباره پروژه شما', 'your project.':'گفت‌وگو کنیم.', 'For luxury residential, villa, commercial and presentation-based projects in Iran, Istanbul and Dubai.':'برای پروژه‌های مسکونی لوکس، ویلا، تجاری و خدمات ارائه پروژه در ایران، استانبول و دبی.',
    'Phone':'تلفن', 'Instagram':'اینستاگرام', 'Email':'ایمیل', 'LinkedIn':'لینکدین',
    'Language':'زبان', 'Explore Paradise':'تجربه پارادایز', 'Explore Oak Villa':'تجربه اوک ویلا', 'Luxury Album slideshow':'نمایش تصاویر آلبوم لوکس', 'Maquette and details slideshow':'نمایش تصاویر ماکت و جزئیات',
    'Original Paradise project photograph':'عکس اصلی پروژه پارادایز', 'Original Oak Villa project photograph':'عکس اصلی پروژه اوک ویلا', 'Original Paradise Web App phone mockup':'موکاپ اصلی وب‌اپ پارادایز', 'Original Oak Villa Web App phone mockup':'موکاپ اصلی وب‌اپ اوک ویلا',
    'Luxury printed album presentation service':'خدمات ارائه آلبوم چاپی لوکس', 'Maquette and physical model presentation service':'خدمات ارائه ماکت و مدل فیزیکی',
    'Close':'بستن', 'Close project':'بستن پروژه', 'Back to top':'بازگشت به بالا', 'Project details':'جزئیات پروژه', 'Main navigation':'منوی اصلی'
  };
  const normalize = s => s.replace(/\s+/g,' ').trim();
  const textRecords = new WeakMap();
  const attrRecords = new WeakMap();
  const originalTitle = document.title;
  let language = 'en';
  const digit = s => String(s).replace(/\d/g, x => '۰۱۲۳۴۵۶۷۸۹'[x]);
  function translate(s) {
    const key = normalize(s);
    if (translations[key]) return translations[key];
    let m = key.match(/^View image (\d+)$/); if (m) return 'مشاهده تصویر '+digit(m[1]);
    m = key.match(/^Open (.+) project$/); if (m) return 'مشاهده پروژه '+(translations[m[1]] || m[1]);
    m = key.match(/^(.+) image (\d+)$/); if (m) return (translations[m[1]] || m[1])+' — تصویر '+digit(m[2]);
    return null;
  }
  function applyText(node) {
    if (!node.parentElement || node.parentElement.closest('script,style,noscript,[data-language]')) return;
    let record = textRecords.get(node);
    if (!record || (node.nodeValue !== record.en && node.nodeValue !== record.fa)) {
      const value = translate(node.nodeValue); if (!value) return;
      const leading = node.nodeValue.match(/^\s*/)[0], trailing = node.nodeValue.match(/\s*$/)[0];
      record = {en:node.nodeValue, fa:leading+value+trailing}; textRecords.set(node,record);
    }
    const next = record[language]; if (node.nodeValue !== next) node.nodeValue = next;
  }
  function applyElement(el) {
    if (!el.getAttribute || el.matches('script,style,[data-language]')) return;
    let records = attrRecords.get(el); if (!records) { records={}; attrRecords.set(el,records); }
    for (const attr of ['alt','title','aria-label','placeholder']) {
      const current=el.getAttribute(attr); if (!current) continue;
      let r=records[attr];
      if (!r || (current!==r.en && current!==r.fa)) { const value=translate(current); if (!value) continue; r=records[attr]={en:current,fa:value}; }
      if (current!==r[language]) el.setAttribute(attr,r[language]);
    }
  }
  function scan(root) {
    if (root.nodeType===3) { applyText(root); return; }
    applyElement(root);
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
    while(walker.nextNode()) { const n=walker.currentNode; n.nodeType===3?applyText(n):applyElement(n); }
  }
  function setLanguage(next) {
    language=next==='fa'?'fa':'en';
    document.documentElement.lang=language;
    document.title=language==='fa'?'رضا تقی‌زاده | معماری، طراحی و ارائه پروژه':originalTitle;
    scan(document.body);
    document.querySelectorAll('[data-language]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.language===language)));
    try { localStorage.setItem('portfolio-language',language); } catch {}
  }
  document.querySelectorAll('[data-language]').forEach(b=>b.addEventListener('click',()=>setLanguage(b.dataset.language)));
  let saved='en'; try { saved=localStorage.getItem('portfolio-language')||'en'; } catch {}
  setLanguage(saved);
  new MutationObserver(changes=>{
    for(const change of changes) {
      if(change.type==='characterData') applyText(change.target);
      else if(change.type==='attributes') applyElement(change.target);
      else change.addedNodes.forEach(scan);
    }
  }).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['alt','title','aria-label','placeholder']});
})();
