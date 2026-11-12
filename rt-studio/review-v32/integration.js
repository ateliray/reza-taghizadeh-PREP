(function(){
 'use strict';
 const header=document.querySelector('header');
 if(!header)return;
 const nav=document.createElement('nav');
 nav.className='studio-integration-nav';
 nav.setAttribute('aria-label','رفت‌وآمد بین سایت و RT Studio');
 const back=document.createElement('a');
 back.href='../../#heroScroll';
 back.textContent='بازگشت به سایت';
 back.setAttribute('aria-label','بازگشت به سایت رضا تقی‌زاده');
 nav.append(back);
 const profile=document.getElementById('profile');
 if(profile){
  const logout=document.createElement('a');
  logout.href='rt-studio-v32-auth.html';
  logout.textContent='خروج از پیش‌نمایش';
  nav.append(logout);
  header.insertBefore(nav,profile);
 }else{
  const dashboards=header.querySelector('a.back');
  if(dashboards)nav.append(dashboards);
  header.append(nav);
 }
})();
